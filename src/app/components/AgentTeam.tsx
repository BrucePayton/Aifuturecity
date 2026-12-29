import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import {
  NESTED_SUBAGENT_MAX_DEPTH,
  spawnSubAgent,
  submitTaskReviewVerdict,
  requestDispatchToolApproval,
  type OrchestrationTask,
  type WorkerDispatch,
  type CapabilityLayerSource,
  type ReviewVerdictValue,
} from '../api/orchestration';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from './ui/dialog';

const field =
  'w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100';
const action =
  'rounded-lg bg-cyan-400/15 text-cyan-200 px-3 py-2 hover:bg-cyan-400/25 disabled:opacity-50';
const layers: Record<CapabilityLayerSource, [string, string]> = {
  platform_baseline: ['平台基线', 'bg-sky-400/15 text-sky-300'],
  project_space: ['项目空间', 'bg-emerald-400/15 text-emerald-300'],
  expert_bot: ['专家 Bot', 'bg-violet-400/15 text-violet-300'],
  task_override: ['单任务追加', 'bg-amber-400/15 text-amber-300'],
};

// Preserve sibling order even when the snapshot arrives child-first.
export function taskTree(tasks: OrchestrationTask[]) {
  const children = new Map<string, OrchestrationTask[]>();
  const seen = new Set<string>();
  const rows: OrchestrationTask[] = [];
  for (const task of tasks) {
    if (!task.parentTaskId) continue;
    const group = children.get(task.parentTaskId) ?? [];
    group.push(task);
    children.set(task.parentTaskId, group);
  }
  function visit(task: OrchestrationTask) {
    if (seen.has(task.taskId)) return;
    seen.add(task.taskId);
    rows.push(task);
    children.get(task.taskId)?.forEach(visit);
  }
  tasks.filter((t) => !t.parentTaskId).forEach(visit);
  tasks.forEach(visit);
  return rows;
}

type Refresh = { refresh: () => Promise<void> };
export function CrossReview({
  task,
  refresh,
}: Refresh & { task: OrchestrationTask }) {
  const [summary, setSummary] = useState('');
  const [issues, setIssues] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = task.reviewStatus === 'pending_review';
  if (!task.reviewStatus || task.reviewStatus === 'not_required') return null;
  async function review(verdict: ReviewVerdictValue) {
    const blockingIssues = issues
      .split('\n')
      .map((x) => x.trim())
      .filter(Boolean);
    setBusy(true);
    try {
      const result = await submitTaskReviewVerdict(task.taskId, {
        reviewerBotId: task.reviewerBotId,
        reviewerDispatchId: task.reviewerDispatchId,
        verdict,
        summary:
          summary.trim() ||
          (verdict === 'approved' ? '评审通过' : '请修复阻塞问题'),
        blockingIssues:
          verdict === 'changes_requested' ? blockingIssues : undefined,
      });
      toast.success(
        verdict === 'approved'
          ? '已放行，可继续结项或提 PR'
          : result.reworkTriggered
            ? '已打回并触发返修'
            : '已打回，未触发自动返修，请查看 Needs You',
      );
      setSummary('');
      setIssues('');
      await refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '评审失败');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className={
        task.reviewStatus === 'approved'
          ? 'text-emerald-300'
          : 'rounded-lg bg-amber-400/10 p-2 text-amber-200'
      }
    >
      <strong>
        {pending
          ? '待 QA 专家交叉评审'
          : task.reviewStatus === 'approved'
            ? 'Approved · 已放行'
            : 'Changes Requested · 已打回'}
      </strong>
      {task.reviewerBotAddress &&
        ' @' + task.reviewerBotAddress.replace(/^@/, '')}
      {task.reviewFeedback && (
        <p className="whitespace-pre-wrap break-words">{task.reviewFeedback}</p>
      )}
      {pending &&
        !task.reviewerBotId &&
        !task.reviewerBotAddress &&
        !task.reviewerDispatchId && (
          <p>暂无合格的异构 QA 专家，请人工处理。工作树已保留。</p>
        )}
      {pending && (
        <fieldset disabled={busy} className="mt-2 flex flex-wrap gap-2">
          <input
            className={field}
            aria-label="评审摘要"
            placeholder="评审摘要（可选）"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
          <textarea
            className={field}
            rows={2}
            aria-label="阻塞问题"
            placeholder="打回时必填，每行一个阻塞问题"
            value={issues}
            onChange={(e) => setIssues(e.target.value)}
          />
          <button
            className={action}
            disabled={!!issues.trim()}
            onClick={() => review('approved')}
          >
            Approved · 放行
          </button>
          <button
            className="rounded-lg bg-amber-400/15 px-3 py-2 disabled:opacity-50"
            disabled={!issues.trim()}
            onClick={() => review('changes_requested')}
          >
            Changes Requested · 打回返修
          </button>
        </fieldset>
      )}
    </section>
  );
}

export function DispatchTeam({
  dispatch: d,
  task,
  refresh,
}: Refresh & { dispatch: WorkerDispatch; task?: OrchestrationTask }) {
  const [dialog, setDialog] = useState<'spawn' | 'approval'>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const max =
    (d.nestedDepth ?? task?.nestedDepth ?? 0) >= NESTED_SUBAGENT_MAX_DEPTH;
  const working = d.status === 'working';
  const active =
    (working || d.status === 'waiting_reply') &&
    d.liveness !== 'confirmed_exited' &&
    task?.reviewStatus !== 'pending_review' &&
    (!task?.activeDispatchId || task.activeDispatchId === d.dispatchId);
  const spawn = dialog === 'spawn';
  const available = active && (spawn ? !max : working);
  const items = d.capabilityManifest?.items;
  function open(mode: 'spawn' | 'approval') {
    setError('');
    setDialog(mode);
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const value = (name: string) => String(data.get(name) ?? '').trim();
    setBusy(true);
    setError('');
    try {
      if (spawn) {
        const result = await spawnSubAgent({
          parentDispatchId: d.dispatchId,
          runId: d.runId,
          title: value('title'),
          target: value('target') || undefined,
          assignedBotAddress: value('bot').replace(/^@/, '') || undefined,
          autoDispatch: data.has('autoDispatch'),
        });
        toast.success(
          result.dispatch ? '子任务已派发' : '子任务已创建，尚未派发',
        );
      } else {
        const result = await requestDispatchToolApproval(d.dispatchId, {
          toolName: value('toolName'),
          argumentsSummary: value('argumentsSummary') || undefined,
          reason: value('reason'),
        });
        const status = {
          pending: '等待审批，请查看 Needs You',
          approved: '已批准本次调用',
          rejected: '审批已拒绝',
        };
        toast.info(status[result.status] + ' · ' + result.itemId);
      }
      setDialog(undefined);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : '请求失败');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {d.holdMailId && d.status === 'waiting_reply' && (
        <p className="text-amber-300">
          等待原信回复 · {d.holdMailId}{' '}
          {d.holdExpiresAt &&
            ' · 截止 ' + new Date(d.holdExpiresAt).toLocaleString()}
        </p>
      )}
      <div className="space-y-2">
        <p className="text-slate-400">
          装备溯源 · {items ? items.length + ' 项' : '无装配快照'}
        </p>
        {items?.map((item) => {
          const [label, color] = layers[item.layer];
          return (
            <div
              className="flex flex-wrap gap-2 items-center break-all"
              key={item.kind + ':' + item.id}
            >
              <span className={'rounded px-2 py-1 ' + color}>{label}</span>
              <span className="text-slate-200" title={item.id}>
                {item.kind.toUpperCase()} · {item.name} v{item.version}
              </span>
              {item.requiresApproval && (
                <span className="text-amber-300">高风险 · 调用前须审批</span>
              )}
            </div>
          );
        })}
      </div>
      {active && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            className={action}
            disabled={max}
            onClick={() => open('spawn')}
          >
            孵化子任务 (Spawn Sub-Agent)
          </button>
          {max && <span className="text-amber-300">已达最大深度 L2</span>}
          {working && (
            <button className={action} onClick={() => open('approval')}>
              申请工具审批
            </button>
          )}
        </div>
      )}
      <Dialog
        open={!!dialog}
        onOpenChange={(v) => {
          if (!v && !busy) setDialog(undefined);
        }}
      >
        <DialogContent className="bg-slate-900 border-slate-700 text-slate-100 text-sm max-h-[90vh] overflow-auto">
          <DialogTitle>{spawn ? '孵化子任务' : '申请工具审批'}</DialogTitle>
          <DialogDescription className="text-slate-400">
            {task?.title} · {d.dispatchId}
          </DialogDescription>
          <form onSubmit={submit}>
            <fieldset className="grid gap-3" disabled={busy || !available}>
              {spawn ? (
                <>
                  <label>
                    子任务标题
                    <input
                      className={field}
                      name="title"
                      required
                      pattern=".*\S.*"
                    />
                  </label>
                  <label>
                    任务目标（可选）
                    <textarea className={field} name="target" />
                  </label>
                  <label>
                    指定专家（可选）
                    <input
                      className={field}
                      name="bot"
                      placeholder="@bot:slug"
                    />
                  </label>
                  <label>
                    <input type="checkbox" name="autoDispatch" /> 立即派发
                  </label>
                </>
              ) : (
                <>
                  <p className="text-amber-300">
                    仅填写脱敏参数。等待审批期间禁止执行工具。
                  </p>
                  <label>
                    工具名
                    <input
                      className={field}
                      name="toolName"
                      required
                      pattern=".*\S.*"
                    />
                  </label>
                  <label>
                    脱敏参数摘要
                    <input className={field} name="argumentsSummary" />
                  </label>
                  <label>
                    申请理由
                    <input
                      className={field}
                      name="reason"
                      required
                      pattern=".*\S.*"
                    />
                  </label>
                </>
              )}
              <button className={action}>
                {busy ? '提交中…' : spawn ? '创建子任务' : '提交审批'}
              </button>
            </fieldset>
            {!available && <p>当前派单状态不允许此操作</p>}
            {error && (
              <p role="alert" className="text-red-300">
                {error}
              </p>
            )}
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

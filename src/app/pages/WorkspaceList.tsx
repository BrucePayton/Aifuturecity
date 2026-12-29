import { useEffect, useRef, useState, useCallback } from 'react';
import { useProjectSpaces } from '../hooks/useProjectSpaces';
import { useNavigate, useSearchParams } from 'react-router';
import {
  Terminal,
  GitBranch,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Plus,
  RefreshCw,
  Bell,
  Layers,
  ShieldAlert,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  createOrchestrationRun,
  fetchOrchestrationRuns,
  subscribeOrchestrationEvents,
  type OrchestrationRunSnapshot,
} from '../api/orchestration';

const statusBadge: Record<
  OrchestrationRunSnapshot['run']['status'],
  { label: string; color: string; bg: string; border: string }
> = {
  active: {
    label: '执行中 (DAG Active)',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/20',
  },
  needs_you: {
    label: 'Needs You (待人工决策)',
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/25',
  },
  completed: {
    label: '全部结项 (Settled)',
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10',
    border: 'border-cyan-500/20',
  },
  failed: {
    label: '门禁拦截 (Gate Failed)',
    color: 'text-red-400',
    bg: 'bg-red-500/10',
    border: 'border-red-500/20',
  },
};

export function WorkspaceList() {
  const navigate = useNavigate();
  const [runs, setRuns] = useState<OrchestrationRunSnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newGoal, setNewGoal] = useState('');
  const [params, setParams] = useSearchParams();
  const projectId = params.get('projectId') || '';
  const showCreate = params.get('create') === '1';
  const { projects, error: projectError, reload } = useProjectSpaces();
  const project = projects.find(item => item.projectId === projectId);
  const [publishBranch, setPublishBranch] = useState(false);
  const latest = useRef(0);

  function selectProject(id: string, create = showCreate) {
    setPublishBranch(false);
    setParams({ ...(id && { projectId: id }), ...(create && { create: '1' }) });
  }

  const loadRuns = useCallback(async () => {
    const request = ++latest.current;
    try {
      setError(null);
      const data = await fetchOrchestrationRuns(undefined, projectId);
      if (request !== latest.current) return;
      setRuns(data);
    } catch (err) {
      if (request !== latest.current) return;
      setError(
        err instanceof Error ? err.message : '无法连接网关 /api/orchestration/runs',
      );
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    setRuns([]);
    setLoading(true);
    void loadRuns();
    const unsub = subscribeOrchestrationEvents(() => {
      void loadRuns();
    });
    return unsub;
  }, [loadRuns]);

  const handleCreate = async () => {
    if (!newTitle.trim() || (projectId && project?.status !== 'active')) return;
    setCreating(true);
    try {
      const created = await createOrchestrationRun({
        title: newTitle.trim(),
        ...(project && {
          projectId: project.projectId,
          publishBranch,
          autoMerge: false,
          autoSchedule: true,
        }),
        goal: newGoal.trim() || newTitle.trim(),
      });

      setNewTitle('');
      setNewGoal('');
      navigate(`/workspace/${created.run.runId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建编排批次失败');
    } finally {
      setCreating(false);
    }
  };

  const openNeedsYouCount = runs.reduce(
    (acc, r) => acc + r.needsYou.filter((n) => n.status === 'open').length,
    0,
  );
  const activeLeasesCount = runs.reduce(
    (acc, r) =>
      acc +
      r.dispatches.filter((d) => d.worktreeLease.status === 'active').length,
    0,
  );

  return (
    <div className="p-6 space-y-6 min-h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-white flex items-center gap-3">
            多智能体编排工作台 (Worktree DAG &amp; Reactive Mailbox)
            {openNeedsYouCount > 0 && (
              <span className="flex items-center gap-1.5 text-xs px-2.5 py-1 bg-amber-500/15 text-amber-300 border border-amber-500/30 rounded-full">
                <Bell size={12} /> {openNeedsYouCount} 项 Needs You 待决策
              </span>
            )}
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            有状态 Run → Task DAG → 隔离 Worktree 租约与零轮询唤醒信箱（实时连接网关 :3001）
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => { reload(); void loadRuns(); }}
            className="text-xs px-3 py-2 bg-slate-800/60 text-slate-300 hover:text-white border border-slate-700/40 rounded-xl flex items-center gap-1.5"
          >
            <RefreshCw size={13} /> 刷新状态
          </button>
          <button
            disabled={creating}
            onClick={() => selectProject(projectId, !showCreate)}
            className="text-xs px-3.5 py-2 bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 border border-cyan-500/30 rounded-xl flex items-center gap-1.5"
          >
            <Plus size={14} /> 新建 DAG 编排批次
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 items-center text-sm text-slate-300">
        <label>项目空间
          <select className="ml-3 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2"
            value={projectId} disabled={creating} onChange={e => selectProject(e.target.value)}>
            <option value="">{showCreate ? '不绑定项目（本地仓库）' : '全部项目'}</option>
            {projectId && !project && <option value={projectId}>项目不可用或正在加载</option>}
            {projects.map(item => (
              <option key={item.projectId} value={item.projectId} disabled={showCreate && item.status === 'archived'}>
                {item.name}{item.status === 'archived' && '（已归档）'}
              </option>
            ))}
          </select>
        </label>
        {projectError && <button className="text-red-300" onClick={reload}>{projectError} · 重试</button>}
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 flex items-center justify-between text-sm text-red-300">
          <div className="flex items-center gap-2.5">
            <ShieldAlert size={18} className="text-red-400 flex-shrink-0" />
            <span>
              网关编排接口异常：{error}（未启用静默 Mock 兜底，请确认 backend/gateway 在 :3001 运行）
            </span>
          </div>
          <button
            onClick={() => void loadRuns()}
            className="px-3 py-1 text-xs bg-red-500/20 hover:bg-red-500/30 rounded-lg"
          >
            重试
          </button>
        </div>
      )}

      {showCreate && (
        <div className="bg-slate-900/80 border border-cyan-500/25 rounded-2xl p-5 space-y-3">
          <div className="text-sm text-white font-medium">
            发起新的隔离 Worktree 编排批次 (Orchestration Run)
          </div>
          {project && (
            <div className="space-y-2 text-xs text-slate-300 break-all">
              <p>{project.repoUrl} · {project.defaultBranch}</p>
              <p>默认门禁　{project.defaultGateCommand || '平台默认'}</p>
              <p>MCP　{project.defaultMcpIds.join('、') || '无'}　 Skills　{project.defaultSkillIds.join('、') || '无'}</p>
              {project.status === 'archived' ? <p className="text-amber-300">已归档项目不能新建 Run</p> : (
                <label className="flex items-center gap-2 text-cyan-300">
                  <input type="checkbox" checked={publishBranch} onChange={e => setPublishBranch(e.target.checked)} />
                  门禁通过后自动推送特性分支（{project.publishPrBranchPrefix}…）并生成 PR 草稿
                </label>
              )}
            </div>
          )}
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="批次标题，如：多宿主会话恢复与工具鉴权加固"
            className="w-full bg-slate-950/70 border border-slate-700/50 rounded-xl px-3.5 py-2 text-sm text-white outline-none focus:border-cyan-500/50"
          />
          <textarea
            value={newGoal}
            onChange={(e) => setNewGoal(e.target.value)}
            placeholder="契约目标与准出要求（自动生成契约锁定 → 子工作树实现 → 后台无头自证三级 DAG）"
            rows={2}
            className="w-full bg-slate-950/70 border border-slate-700/50 rounded-xl px-3.5 py-2 text-sm text-slate-200 outline-none focus:border-cyan-500/50"
          />
          <div className="flex justify-end gap-2">
            <button
              disabled={creating}
              onClick={() => selectProject(projectId, false)}
              className="text-xs px-3 py-1.5 text-slate-400 hover:text-slate-200"
            >
              取消
            </button>
            <button
              disabled={creating || !newTitle.trim() || (!!projectId && project?.status !== 'active')}
              onClick={() => void handleCreate()}
              className="text-xs px-4 py-1.5 bg-cyan-500 text-slate-950 font-medium rounded-xl disabled:opacity-50"
            >
              {creating ? '创建中...' : '创建并进入编排台'}
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-4 gap-3">
        {[
          {
            label: '编排批次 (Runs)',
            value: runs.length,
            color: 'text-white',
            icon: Terminal,
          },
          {
            label: 'Needs You 决策门禁',
            value: openNeedsYouCount,
            color: 'text-amber-400',
            icon: AlertTriangle,
          },
          {
            label: '活跃 Worktree 沙箱租约',
            value: activeLeasesCount,
            color: 'text-cyan-400',
            icon: GitBranch,
          },
          {
            label: '已结项并清零分支任务',
            value: runs.reduce(
              (s, r) =>
                s + r.tasks.filter((t) => t.status === 'settled').length,
              0,
            ),
            color: 'text-emerald-400',
            icon: CheckCircle2,
          },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-slate-800/25 border border-slate-700/30 rounded-2xl p-4 flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-xl bg-slate-800/70 flex items-center justify-center border border-slate-700/30">
              <item.icon size={17} className={item.color} />
            </div>
            <div>
              <div className={`text-lg ${item.color} tabular-nums`}>
                {item.value}
              </div>
              <div className="text-[11px] text-slate-500">{item.label}</div>
            </div>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-500 text-sm">
          正在从网关读取编排状态机快照...
        </div>
      ) : (
        <div className="space-y-3">
          {!runs.length && !error && (
            <p className="py-10 text-center text-sm text-slate-400">
              {projectId ? '此项目空间暂无协作 Run' : '暂无协作 Run'}
            </p>
          )}
          {runs.map((snap, idx) => {
            const badge = statusBadge[snap.run.status];
            const settledCount = snap.tasks.filter(
              (t) => t.status === 'settled',
            ).length;
            const dialects = Array.from(
              new Set(snap.dispatches.map((d) => d.agentDialect)),
            );

            return (
              <motion.div
                key={snap.run.runId}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                onClick={() => navigate(`/workspace/${snap.run.runId}`)}
                className="glass glass-border rounded-2xl p-5 hover:border-cyan-500/30 cursor-pointer transition-all group"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-white font-medium group-hover:text-cyan-300 transition-colors">
                        {snap.run.title}
                      </span>
                      <span
                        className={`text-[11px] px-2.5 py-0.5 rounded-full border ${badge.bg} ${badge.color} ${badge.border}`}
                      >
                        {badge.label}
                      </span>
                      <span className="text-xs font-mono text-slate-500">
                        {snap.run.projectName || snap.run.projectId} {snap.run.runId} · {snap.run.repoUrl || snap.run.repository} ({snap.run.baseBranch})
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 truncate">
                      {snap.run.goal}
                    </p>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-1">
                      <span className="flex items-center gap-1">
                        <Layers size={12} className="text-cyan-400" />
                        DAG 进度: {settledCount}/{snap.tasks.length} Settled
                      </span>
                      <span>·</span>
                      <span className="flex items-center gap-1">
                        <GitBranch size={12} className="text-violet-400" />
                        派发实例: {snap.dispatches.length} 个 (
                        {dialects.join(', ') || '待派发'})
                      </span>
                      {snap.run.status === 'failed' && (
                        <span className="flex items-center gap-1 text-red-400">
                          <XCircle size={12} /> 含未通过门禁阻塞项
                        </span>
                      )}
                    </div>
                  </div>
                  <ArrowRight
                    size={17}
                    className="text-slate-600 group-hover:text-cyan-400 flex-shrink-0"
                  />
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}

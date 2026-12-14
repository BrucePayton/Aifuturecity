import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router';
import {
  Terminal,
  GitBranch,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Send,
  Play,
  RefreshCw,
  ShieldAlert,
  BookOpen,
  Mail,
  Lock,
  Cpu,
  ArrowLeft,
  RotateCcw,
  Radio,
} from 'lucide-react';
import {
  completeWorkerDispatch,
  escalateWorkerDispatch,
  fetchMemoryLedger,
  fetchOrchestrationRun,
  fetchOrchestrationRuns,
  replyToOrchestrationMail,
  retryWorkerDispatch,
  sendOrchestrationMail,
  startWorkerDispatch,
  subscribeOrchestrationEvents,
  type AgentDialectId,
  type HostPlacementTarget,
  type MemoryLedgerPayload,
  type OrchestrationMailType,
  type OrchestrationRunSnapshot,
  type WorktreeIsolationMode,
} from '../api/orchestration';

const DIALECT_OPTIONS: AgentDialectId[] = [
  'claude-code',
  'codex',
  'gemini',
  'deepseek-harness',
  'openclaw',
];

const WORKTREE_MODES: WorktreeIsolationMode[] = [
  'new-child',
  'new-top-level',
  'current',
];

const HOST_TARGETS: HostPlacementTarget[] = [
  'local',
  'paired-server',
  'ephemeral-vm',
];

export function Workspace() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const navigate = useNavigate();

  const [snapshot, setSnapshot] = useState<OrchestrationRunSnapshot | null>(null);
  const [memoryLedger, setMemoryLedger] = useState<MemoryLedgerPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const [selectedDialect, setSelectedDialect] =
    useState<AgentDialectId>('claude-code');
  const [selectedWorktreeMode, setSelectedWorktreeMode] =
    useState<WorktreeIsolationMode>('new-child');
  const [selectedHost, setSelectedHost] =
    useState<HostPlacementTarget>('local');

  const [replyTexts, setReplyTexts] = useState<Record<string, string>>({});
  const [mailBody, setMailBody] = useState('');
  const [mailType, setMailType] = useState<OrchestrationMailType>('handoff');
  const [targetDispatchId, setTargetDispatchId] = useState<string>('');
  const [rightTab, setRightTab] = useState<'worktrees' | 'memory'>('worktrees');

  const [receiptSha, setReceiptSha] = useState('f4a9c21');
  const [receiptSummary, setReceiptSummary] = useState(
    '完成隔离 Worktree 编码并通过类型与构建门禁自测',
  );
  const [receiptRule, setReceiptRule] = useState(
    '跨仓写操作须绑定独立 wt/* 租约，结项自动清零分支并蒸馏 MEMORY.md',
  );
  const [receiptGatePass, setReceiptGatePass] = useState(true);

  const loadWorkspace = useCallback(async () => {
    try {
      setError(null);
      let snap: OrchestrationRunSnapshot | undefined;
      if (workspaceId && workspaceId.startsWith('run-')) {
        snap = await fetchOrchestrationRun(workspaceId);
      } else {
        const list = await fetchOrchestrationRuns();
        snap = list[0];
      }
      if (snap) {
        setSnapshot(snap);
        if (!targetDispatchId && snap.dispatches.length > 0) {
          setTargetDispatchId(
            snap.dispatches[snap.dispatches.length - 1].dispatchId,
          );
        }
      }
      const mem = await fetchMemoryLedger('local-openclaw-001');
      setMemoryLedger(mem);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : '无法加载网关编排运行时数据 (/api/orchestration)',
      );
    } finally {
      setLoading(false);
    }
  }, [workspaceId, targetDispatchId]);

  useEffect(() => {
    void loadWorkspace();
    const unsub = subscribeOrchestrationEvents((eventName) => {
      setActionNotice(`收到网关实时事件: ${eventName}`);
      void loadWorkspace();
    });
    return unsub;
  }, [loadWorkspace]);

  const handleStartTask = async (taskId: string) => {
    if (!snapshot) return;
    try {
      setError(null);
      const res = await startWorkerDispatch(snapshot.run.runId, {
        taskId,
        agentDialect: selectedDialect,
        worktreeMode: selectedWorktreeMode,
        hostPlacement: selectedHost,
      });
      setSnapshot(res.snapshot);
      setTargetDispatchId(res.dispatch.dispatchId);
      setActionNotice(
        `已分配 ${res.dispatch.worktreeLease.mode} 沙箱 (${res.dispatch.worktreeLease.branchName}) 并拉起 ${res.dispatch.agentDialect}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : '启动 Worker 失败');
    }
  };

  const handleReplyDecision = async (mailId: string, preset?: string) => {
    const body = (preset ?? replyTexts[mailId] ?? '').trim();
    if (!body) return;
    try {
      setError(null);
      const res = await replyToOrchestrationMail(mailId, body);
      setSnapshot(res.snapshot);
      setReplyTexts((prev) => ({ ...prev, [mailId]: '' }));
      setActionNotice('已释放 24h Mail Hold 锁并原址唤醒挂起的 Worker');
    } catch (err) {
      setError(err instanceof Error ? err.message : '回复决策门禁失败');
    }
  };

  const handleSendMail = async () => {
    if (!snapshot || !mailBody.trim()) return;
    try {
      setError(null);
      const res = await sendOrchestrationMail({
        runId: snapshot.run.runId,
        dispatchId: targetDispatchId || undefined,
        to: targetDispatchId ? `dispatch:${targetDispatchId}` : 'coordinator',
        type: mailType,
        subject:
          mailType === 'status'
            ? '进度轨迹记录 (不触发唤醒)'
            : '调度指令 / Follow-up 唤醒',
        body: mailBody.trim(),
      });
      setSnapshot(res.snapshot);
      setMailBody('');
      setActionNotice(
        res.mail.wakesRecipient
          ? `已发送唤醒帧 (${res.mail.type}) → ${res.mail.to}`
          : '已写入静默 status 轨迹帧（不打断接收方）',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : '发送信箱消息被拦截');
    }
  };

  const handleCompleteDispatch = async (dispatchId: string) => {
    try {
      setError(null);
      const next = await completeWorkerDispatch(dispatchId, {
        commitSha: receiptSha.trim() || 'HEAD',
        gateCommand: 'pnpm typecheck && pnpm build',
        gatePassed: receiptGatePass,
        summary: receiptSummary.trim(),
        memoryRuleExtracted: receiptRule.trim() || undefined,
        changedFiles: [
          'packages/protocol/src/orchestration.ts',
          'backend/gateway/src/collaboration/orchestrator.ts',
        ],
      });
      setSnapshot(next);
      const mem = await fetchMemoryLedger('local-openclaw-001');
      setMemoryLedger(mem);
      setActionNotice(
        receiptGatePass
          ? '门禁自证通过：Worktree 已合入清零，下游 DAG 已解锁，经验已蒸馏写入 MEMORY.md'
          : '门禁未通过：已严禁标记 settled 并自动升级至 Needs You 阻塞队列',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : '提交结项回执失败');
    }
  };

  const handleSimulateLostOrExited = async (
    dispatchId: string,
    stopReason: 'lost' | 'exited',
  ) => {
    try {
      setError(null);
      const next = await escalateWorkerDispatch(dispatchId, {
        stopReason,
        detail:
          stopReason === 'lost'
            ? '远程宿主 SSH 心跳超时 60s，进程存活态未知 (liveness=unverifiable)'
            : 'CLI 子进程返回非零退出码 1 (confirmed_exited)',
      });
      setSnapshot(next);
      setActionNotice(
        stopReason === 'lost'
          ? '已触发失联保护：liveness=unverifiable，系统已锁定禁止自动重放写操作'
          : '已捕获进程退出 (confirmed_exited)：允许安全清理租约并重派 Worker',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : '触发异常升级失败');
    }
  };

  const handleRetryDispatch = async (
    dispatchId: string,
    forceAfterHumanConfirm = false,
  ) => {
    try {
      setError(null);
      const res = await retryWorkerDispatch(dispatchId, forceAfterHumanConfirm);
      setSnapshot(res.snapshot);
      setTargetDispatchId(res.dispatch.dispatchId);
      setActionNotice(`已清理旧租约并重派新实例 ${res.dispatch.dispatchId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '自动重试被安全策略拒绝');
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-slate-400 text-sm">
        正在连接网关加载编排状态机...
      </div>
    );
  }

  if (!snapshot) {
    return (
      <div className="p-8 space-y-4">
        <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-5 text-red-300 text-sm">
          无法获取编排批次快照：{error || '网关未返回可用 Run'}
        </div>
        <button
          onClick={() => void loadWorkspace()}
          className="px-4 py-2 text-xs bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 rounded-xl"
        >
          重试连接网关
        </button>
      </div>
    );
  }

  const openNeedsYou = snapshot.needsYou.filter((n) => n.status === 'open');
  const settledTasks = snapshot.tasks.filter(
    (t) => t.status === 'settled',
  ).length;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Top Runtime Control Header */}
      <div className="px-6 py-4 border-b border-slate-800/60 bg-[#060b18]/90 backdrop-blur-md flex-shrink-0 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => navigate('/workspace')}
              className="p-2 rounded-xl bg-slate-800/50 text-slate-400 hover:text-white border border-slate-700/40"
              title="返回编排批次列表"
            >
              <ArrowLeft size={15} />
            </button>
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/25 flex items-center justify-center flex-shrink-0">
              <Terminal size={17} className="text-cyan-400" />
            </div>
            <div className="min-w-0">
              <h3 className="text-white font-medium flex items-center gap-2.5 flex-wrap">
                <span className="truncate">{snapshot.run.title}</span>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/25 font-mono">
                  {snapshot.run.runId}
                </span>
                {openNeedsYou.length > 0 && (
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                    <AlertTriangle size={11} /> {openNeedsYou.length} Needs You
                  </span>
                )}
              </h3>
              <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5 flex-wrap">
                <span>仓库: {snapshot.run.repository}</span>
                <span>·</span>
                <span className="font-mono text-slate-500">
                  基线: {snapshot.run.baseBranch}
                </span>
                <span>·</span>
                <span className="text-emerald-400 flex items-center gap-1">
                  <Radio size={11} /> Reactive Wakeup 已启用（零轮询）
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <select
              value={selectedDialect}
              onChange={(e) =>
                setSelectedDialect(e.target.value as AgentDialectId)
              }
              className="bg-slate-900 border border-slate-700/50 rounded-xl px-2.5 py-1.5 text-xs text-slate-200"
              title="异构 CLI Agent 方言"
            >
              {DIALECT_OPTIONS.map((d) => (
                <option key={d} value={d}>
                  方言: {d}
                </option>
              ))}
            </select>
            <select
              value={selectedWorktreeMode}
              onChange={(e) =>
                setSelectedWorktreeMode(e.target.value as WorktreeIsolationMode)
              }
              className="bg-slate-900 border border-slate-700/50 rounded-xl px-2.5 py-1.5 text-xs text-slate-200"
              title="物理 Worktree 沙箱隔离策略"
            >
              {WORKTREE_MODES.map((m) => (
                <option key={m} value={m}>
                  沙箱: {m}
                </option>
              ))}
            </select>
            <select
              value={selectedHost}
              onChange={(e) =>
                setSelectedHost(e.target.value as HostPlacementTarget)
              }
              className="bg-slate-900 border border-slate-700/50 rounded-xl px-2.5 py-1.5 text-xs text-slate-200"
              title="执行宿主放置位置"
            >
              {HOST_TARGETS.map((h) => (
                <option key={h} value={h}>
                  宿主: {h}
                </option>
              ))}
            </select>
            <button
              onClick={() => void loadWorkspace()}
              className="p-2 rounded-xl bg-slate-800/60 text-slate-300 hover:text-white border border-slate-700/40"
              title="同步最新状态"
            >
              <RefreshCw size={14} />
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/15 border border-red-500/35 rounded-xl px-3.5 py-2 text-xs text-red-200 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <ShieldAlert size={14} className="text-red-400" />
              {error}
            </span>
            <button
              onClick={() => setError(null)}
              className="text-red-300 hover:text-white"
            >
              关闭
            </button>
          </div>
        )}

        {actionNotice && !error && (
          <div className="bg-cyan-500/10 border border-cyan-500/25 rounded-xl px-3.5 py-1.5 text-xs text-cyan-200 flex items-center justify-between">
            <span>{actionNotice}</span>
            <button
              onClick={() => setActionNotice(null)}
              className="text-cyan-400 hover:text-white"
            >
              知道了
            </button>
          </div>
        )}

        {/* Task DAG Chain */}
        <div className="grid grid-cols-3 gap-2.5">
          {snapshot.tasks.map((task, idx) => {
            const canSpawn = task.status === 'ready' || task.status === 'failed';
            return (
              <div
                key={task.taskId}
                className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                  task.status === 'settled'
                    ? 'bg-emerald-500/5 border-emerald-500/25'
                    : task.status === 'needs_you'
                      ? 'bg-amber-500/10 border-amber-500/30'
                      : task.status === 'failed'
                        ? 'bg-red-500/10 border-red-500/30'
                        : task.status === 'dispatched'
                          ? 'bg-cyan-500/10 border-cyan-500/30'
                          : 'bg-slate-900/60 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-slate-400">
                    DAG #{idx + 1} · {task.taskId}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-950/60 text-slate-200 border border-slate-700/40">
                    {task.status.toUpperCase()}
                  </span>
                </div>
                <div className="text-white font-medium truncate" title={task.title}>
                  {task.title}
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  门禁: {task.spec.requiredEvidence.join(' · ')}
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] text-slate-500">
                    依赖: {task.dependsOn.length ? task.dependsOn.join(', ') : '无 (入口)'}
                  </span>
                  {canSpawn && (
                    <button
                      onClick={() => void handleStartTask(task.taskId)}
                      className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 flex items-center gap-1 text-[11px]"
                    >
                      <Play size={10} /> 派发沙箱 Worker
                    </button>
                  )}
                  {task.receipt?.commitSha && (
                    <span className="font-mono text-[10px] text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 size={11} /> SHA {task.receipt.commitSha}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div className="text-[11px] text-slate-500 flex items-center justify-between">
          <span>
            DAG 结算进度：{settledTasks}/{snapshot.tasks.length} 个契约节点已通过门禁自证
          </span>
          <span>
            不变量保护：门禁失败禁止标记 settled · 24h Mail Hold 拒绝 status 噪音 · 失联 lost 禁止盲目重放
          </span>
        </div>
      </div>

      {/* Main Two-Column Body: Left Needs-You + Reactive Mailbox | Right Worktree Leases + MEMORY.md */}
      <div className="flex-1 grid grid-cols-12 overflow-hidden">
        {/* Left 7 cols: Needs You Gate + Reactive Wakeup Mailbox */}
        <div className="col-span-7 flex flex-col border-r border-slate-800/50 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {/* Needs You Queue */}
            {openNeedsYou.length > 0 && (
              <div className="space-y-3">
                {openNeedsYou.map((ny) => (
                  <div
                    key={ny.itemId}
                    className="rounded-2xl bg-amber-500/10 border border-amber-500/35 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-amber-300 flex items-center gap-1.5">
                        <Lock size={13} /> Needs You 决策门禁 ({ny.reason}) · 24h Mail Hold 锁定中
                      </span>
                      <span className="text-[11px] font-mono text-amber-400/80">
                        {ny.dispatchId}
                      </span>
                    </div>
                    <div className="text-sm text-white font-medium">{ny.title}</div>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {ny.question}
                    </p>

                    {ny.options && ny.options.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {ny.options.map((opt) => (
                          <button
                            key={opt}
                            onClick={() => void handleReplyDecision(ny.mailId, opt)}
                            className="text-left text-xs px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 border border-amber-500/35 transition-colors"
                          >
                            一键批复：{opt}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <input
                        value={replyTexts[ny.mailId] ?? ''}
                        onChange={(e) =>
                          setReplyTexts((p) => ({
                            ...p,
                            [ny.mailId]: e.target.value,
                          }))
                        }
                        placeholder="输入自定义架构裁决并释放 Mail Hold 唤醒 Worker..."
                        className="flex-1 bg-slate-950/70 border border-amber-500/30 rounded-xl px-3 py-1.5 text-xs text-white outline-none"
                      />
                      <button
                        onClick={() => void handleReplyDecision(ny.mailId)}
                        className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-medium text-xs"
                      >
                        发送 Reply 唤醒
                      </button>
                      {ny.reason === 'liveness_unverifiable' && (
                        <button
                          onClick={() =>
                            void handleRetryDispatch(ny.dispatchId, true)
                          }
                          className="px-3 py-1.5 rounded-xl bg-red-500/20 text-red-200 border border-red-500/35 text-xs"
                        >
                          人工确认旧进程已停并强制重派
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Reactive Mailbox Stream */}
            <div className="flex items-center justify-between">
              <div className="text-xs text-slate-400 flex items-center gap-1.5">
                <Mail size={13} className="text-cyan-400" />
                Typed Reactive Wakeup Mailbox ({snapshot.mailbox.length} 帧)
              </div>
            </div>

            <div className="space-y-2.5">
              {snapshot.mailbox.map((m) => (
                <div
                  key={m.mailId}
                  className={`rounded-xl border p-3.5 text-xs space-y-1.5 ${
                    m.type === 'question' || m.type === 'escalation'
                      ? 'bg-amber-500/5 border-amber-500/25'
                      : m.type === 'worker_done'
                        ? 'bg-emerald-500/5 border-emerald-500/25'
                        : m.type === 'reply'
                          ? 'bg-cyan-500/5 border-cyan-500/25'
                          : 'bg-slate-900/50 border-slate-800/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-200 font-mono text-[10px]">
                        {m.type.toUpperCase()}
                      </span>
                      <span className="text-slate-400 font-mono text-[11px]">
                        {m.from} → {m.to}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full ${
                          m.wakesRecipient
                            ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/25'
                            : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        {m.wakesRecipient ? '⚡ Reactive Wakeup' : '静默落账 (不唤醒)'}
                      </span>
                      <span className="text-[10px] text-slate-600 flex items-center gap-1">
                        <Clock size={10} />
                        {new Date(m.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                  <div className="text-slate-100 font-medium">{m.subject}</div>
                  <pre className="text-slate-300 whitespace-pre-wrap font-sans leading-relaxed">
                    {m.body}
                  </pre>
                </div>
              ))}
            </div>
          </div>

          {/* Mailbox Composer (supports Follow-up Reopen & Mail-Hold status test) */}
          <div className="p-4 border-t border-slate-800/60 bg-slate-950/60 space-y-2">
            <div className="flex items-center gap-2 text-xs">
              <select
                value={targetDispatchId}
                onChange={(e) => setTargetDispatchId(e.target.value)}
                className="bg-slate-900 border border-slate-700/50 rounded-lg px-2.5 py-1 text-xs text-slate-200"
              >
                <option value="">目标: Coordinator 总控</option>
                {snapshot.dispatches.map((d) => (
                  <option key={d.dispatchId} value={d.dispatchId}>
                    dispatch:{d.dispatchId} ({d.agentDialect} · {d.status})
                  </option>
                ))}
              </select>
              <select
                value={mailType}
                onChange={(e) =>
                  setMailType(e.target.value as OrchestrationMailType)
                }
                className="bg-slate-900 border border-slate-700/50 rounded-lg px-2.5 py-1 text-xs text-slate-200"
              >
                <option value="handoff">handoff (唤醒 / 原址复活已关闭 Worker)</option>
                <option value="status">status (静默轨迹 / 测试 Mail Hold 锁拦截)</option>
                <option value="question">question (发起提问锁)</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input
                value={mailBody}
                onChange={(e) => setMailBody(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleSendMail();
                }}
                placeholder="发送信箱指令（向 closed 状态的 Worker 发送 handoff 将原址复活其上下文执行 Follow-up 任务）..."
                className="flex-1 bg-slate-900/90 border border-slate-700/50 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-cyan-500/40"
              />
              <button
                onClick={() => void handleSendMail()}
                className="px-4 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 text-xs flex items-center gap-1.5"
              >
                <Send size={13} /> 发送信箱帧
              </button>
            </div>
          </div>
        </div>

        {/* Right 5 cols: Worktree Sandbox Leases + Verification Receipt + MEMORY.md Ledger */}
        <div className="col-span-5 flex flex-col overflow-hidden bg-slate-950/30">
          <div className="flex border-b border-slate-800/60 px-4 pt-3 gap-2">
            <button
              onClick={() => setRightTab('worktrees')}
              className={`px-3 py-2 text-xs rounded-t-xl border-b-2 transition-colors flex items-center gap-1.5 ${
                rightTab === 'worktrees'
                  ? 'border-cyan-400 text-cyan-300 bg-cyan-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <GitBranch size={13} /> Worktree 沙箱租约与门禁回执 (
              {snapshot.dispatches.length})
            </button>
            <button
              onClick={() => setRightTab('memory')}
              className={`px-3 py-2 text-xs rounded-t-xl border-b-2 transition-colors flex items-center gap-1.5 ${
                rightTab === 'memory'
                  ? 'border-violet-400 text-violet-300 bg-violet-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <BookOpen size={13} /> MEMORY.md 蒸馏账本 (
              {memoryLedger?.entries.length ?? 0})
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {rightTab === 'worktrees' ? (
              <>
                {snapshot.dispatches.map((d) => (
                  <div
                    key={d.dispatchId}
                    className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 space-y-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-white font-medium flex items-center gap-1.5">
                        <Cpu size={13} className="text-cyan-400" />
                        {d.dispatchId} · {d.agentDialect}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] ${
                          d.status === 'working'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : d.status === 'waiting_reply'
                              ? 'bg-amber-500/15 text-amber-300'
                              : d.status === 'lost'
                                ? 'bg-red-500/20 text-red-300'
                                : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {d.status} · {d.liveness}
                      </span>
                    </div>

                    <div className="bg-slate-950/70 rounded-xl p-2.5 space-y-1 font-mono text-[11px] text-slate-300 border border-slate-800/80">
                      <div>
                        分支: <span className="text-cyan-300">{d.worktreeLease.branchName}</span>
                      </div>
                      <div>路径: {d.worktreeLease.worktreePath}</div>
                      <div>
                        宿主: {d.worktreeLease.hostLabel} ({d.worktreeLease.mode})
                      </div>
                      <div>
                        租约状态:{' '}
                        <span
                          className={
                            d.worktreeLease.status === 'merged_cleaned'
                              ? 'text-emerald-400'
                              : 'text-amber-300'
                          }
                        >
                          {d.worktreeLease.status}
                        </span>
                        {d.followUpCount > 0 &&
                          ` · 原址复活 #${d.followUpCount}`}
                      </div>
                    </div>

                    {d.lastOutputSnippet && (
                      <div className="text-slate-400 text-[11px]">
                        最新轨迹: {d.lastOutputSnippet}
                      </div>
                    )}

                    {/* Operator Simulation & Settlement Controls */}
                    {d.status === 'working' && (
                      <div className="pt-2 border-t border-slate-800/80 space-y-2">
                        <div className="text-[11px] text-slate-300 font-medium">
                          提交 VerificationReceipt 自证回执 (worker_done)
                        </div>
                        <div className="flex gap-2">
                          <input
                            value={receiptSha}
                            onChange={(e) => setReceiptSha(e.target.value)}
                            placeholder="Commit SHA"
                            className="w-24 bg-slate-950 border border-slate-700/60 rounded-lg px-2 py-1 text-xs text-white font-mono"
                          />
                          <input
                            value={receiptSummary}
                            onChange={(e) => setReceiptSummary(e.target.value)}
                            placeholder="结项摘要"
                            className="flex-1 bg-slate-950 border border-slate-700/60 rounded-lg px-2 py-1 text-xs text-white"
                          />
                        </div>
                        <input
                          value={receiptRule}
                          onChange={(e) => setReceiptRule(e.target.value)}
                          placeholder="蒸馏写入 ~/.aifuturecity/MEMORY.md 的工程防呆规则"
                          className="w-full bg-slate-950 border border-slate-700/60 rounded-lg px-2 py-1 text-xs text-violet-200"
                        />
                        <div className="flex items-center justify-between gap-2">
                          <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={receiptGatePass}
                              onChange={(e) =>
                                setReceiptGatePass(e.target.checked)
                              }
                            />
                            门禁通过 (取消勾选可测试“门禁失败严禁结项”)
                          </label>
                          <button
                            onClick={() =>
                              void handleCompleteDispatch(d.dispatchId)
                            }
                            className="px-3 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-xs"
                          >
                            提交回执结项
                          </button>
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            onClick={() =>
                              void handleSimulateLostOrExited(
                                d.dispatchId,
                                'lost',
                              )
                            }
                            className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/25 text-[11px]"
                          >
                            模拟心跳失联 (lost)
                          </button>
                          <button
                            onClick={() =>
                              void handleSimulateLostOrExited(
                                d.dispatchId,
                                'exited',
                              )
                            }
                            className="px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/25 text-[11px]"
                          >
                            模拟进程异常退出 (exited)
                          </button>
                        </div>
                      </div>
                    )}

                    {(d.status === 'exited' || d.status === 'lost') && (
                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                        <span className="text-[11px] text-slate-400">
                          {d.liveness === 'unverifiable'
                            ? '存活态未知：点击普通重派将被网关拒绝以防双写'
                            : '进程已确认退出：可安全回收旧沙箱并重派'}
                        </span>
                        <button
                          onClick={() =>
                            void handleRetryDispatch(d.dispatchId, false)
                          }
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] flex items-center gap-1"
                        >
                          <RotateCcw size={11} /> 尝试重派 Worker
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </>
            ) : (
              <div className="space-y-3">
                <div className="text-xs text-slate-400">
                  由网关实时蒸馏并通过 <code className="text-violet-300">aifc-sync</code>{' '}
                  原子同步至平行目录 <code className="text-violet-300">~/.aifuturecity/MEMORY.md</code>
                  （零侵入 <code className="text-slate-300">~/.openclaw</code>）：
                </div>
                <pre className="bg-slate-950/90 border border-violet-500/25 rounded-2xl p-4 text-xs text-slate-200 font-mono whitespace-pre-wrap leading-relaxed">
                  {memoryLedger?.markdown || '(暂无 MEMORY.md 账本记录)'}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

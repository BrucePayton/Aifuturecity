import { HostedWorkspacePanel } from '../components/HostedWorkspacePanel';
import { CrossReview, DispatchTeam, taskTree } from '../components/AgentTeam';
import { botRoles } from '../api/bots';
import type { BotAssignment } from '../api/orchestration';
import { useProjectRoster } from '../hooks/useProjectRoster';
import { getProjectSpace, type ProjectSpace } from '../api/projects';
import type { VerificationReceipt } from '../api/orchestration';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router';
import { toast } from 'sonner';
import {
  Terminal,
  GitBranch,
  GitMerge,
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
  Trash2,
  Server,
  SlidersHorizontal,
  Sparkles,
  Puzzle,
  Zap,
  X,
  Flame,
  ExternalLink,
} from 'lucide-react';
import {
  cleanupWorkerDispatch,
  completeWorkerDispatch,
  escalateWorkerDispatch,
  fetchExecutionNodes,
  fetchMemoryLedger,
  fetchOrchestrationRun,
  fetchOrchestrationRuns,
  planOrchestrationRun,
  replyToOrchestrationMail,
  retryWorkerDispatch,
  sendOrchestrationMail,
  startWorkerDispatch,
  subscribeDispatchLogs,
  subscribeNodeUpdates,
  subscribeOrchestrationEvents,
  subscribeOrchestrationPreempted,
  subscribeOrchestrationRework,
  triggerSchedulerTick,
  type AgentDialectId,
  type DispatchLogEventData,
  type DispatchPriority,
  type HostPlacementTarget,
  type MemoryLedgerPayload,
  type MountedAssetIds,
  type NodeSummary,
  type OrchestrationMailType,
  type OrchestrationRunSnapshot,
  type WorktreeIsolationMode,
  type WorktreeLeaseStatus,
} from '../api/orchestration';
import {
  listMcpAssets,
  listSkillAssets,
  type McpAsset,
  type SkillAsset,
} from '../api/assets';
import {
  getExperience,
  listExperiences,
  subscribeExperienceDistilled,
  type ExperienceEntry,
} from '../api/experiences';
import { wsHub } from '../api/ws-hub';
import { useAuth } from '../context/AuthContext';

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

const PRIORITY_OPTIONS: Array<{ value: DispatchPriority; label: string }> = [
  { value: 'idle', label: '优先级: idle (闲时让出)' },
  { value: 'normal', label: '优先级: normal (常规)' },
  { value: 'urgent', label: '优先级: urgent (紧急)' },
];

const MAX_LOG_CHUNKS_PER_DISPATCH = 500;

const WORKTREE_LEASE_BADGES: Record<
  WorktreeLeaseStatus,
  { label: string; className: string }
> = {
  active: {
    label: '工作树活跃',
    className: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  },
  merged_cleaned: {
    label: '已合入并清理',
    className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  cleaned_unmerged: {
    label: '已验证清理（未自动合入）',
    className: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40',
  },
  abandoned_cleaned: {
    label: '已放弃并清理',
    className: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
};

function AssignmentBadge({ assignment, address }: { assignment: BotAssignment; address?: string }) {
  const target = assignment.assignedBotAddress || address;
  return (
    <>
      {(target || assignment.assignedBotId) && (
        <span className="inline-block rounded bg-indigo-400/15 px-2 py-1 text-xs text-indigo-200">
          {target ? '@' + target : assignment.assignedBotId}
        </span>
      )}
      {assignment.routedViaFailover && <span className="text-xs text-amber-300">备用节点漂移</span>}
    </>
  );
}

function PublishedBranch({ receipt }: { receipt?: VerificationReceipt }) {
  if (!receipt?.prState && !receipt?.publishedBranch && !receipt?.prTitle && !receipt?.prBody) return null;
  return (
    <div className="text-xs space-y-1 break-words rounded-lg bg-cyan-500/10 p-3">
      {receipt.prState === 'opened' && (
        receipt.prUrl && /^https?:\/\/[^/\s]+/i.test(receipt.prUrl) ? (
          <a className="inline-block rounded-md bg-emerald-400/15 px-2 py-1 text-emerald-200 underline"
            href={receipt.prUrl} target="_blank" rel="noopener noreferrer" title={receipt.prProvider}>
            MR/PR {receipt.prNumber != null && '#' + receipt.prNumber} 已创建 ↗
          </a>
        ) : <p>MR/PR 已创建，链接不可用</p>
      )}
      {receipt.prState === 'draft_only' && <p className="text-amber-300">MR/PR 仅草稿 · {receipt.prError || '分支已发布，未创建远端请求'}</p>}
      {receipt.prState === 'failed' && <p className="text-red-300">MR/PR 创建失败 · {receipt.prError || '网关未返回原因'}</p>}
      {receipt.publishedBranch && <p className="text-cyan-300">已发布特性分支　<code>{receipt.publishedBranch}</code></p>}
      {receipt.prTitle && <p className="text-slate-100">MR/PR 标题　{receipt.prTitle}</p>}
      {receipt.prBody && <p className="text-slate-300 whitespace-pre-wrap">PR 摘要　{receipt.prBody}</p>}
    </div>
  );
}

export function Workspace() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const navigate = useNavigate();
  const { tenantId } = useAuth();

  const [snapshot, setSnapshot] = useState<OrchestrationRunSnapshot | null>(null);
  const [nodes, setNodes] = useState<NodeSummary[]>([]);
  const [activeMcpAssets, setActiveMcpAssets] = useState<McpAsset[]>([]);
  const [activeSkillAssets, setActiveSkillAssets] = useState<SkillAsset[]>([]);
  const [assetsError, setAssetsError] = useState<string | null>(null);
  const [experiencesById, setExperiencesById] = useState<
    Record<string, ExperienceEntry>
  >({});
  const [inspectModal, setInspectModal] = useState<{
    heading: string;
    ids: string[];
  } | null>(null);
  const [memoryLedger, setMemoryLedger] = useState<MemoryLedgerPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nodesError, setNodesError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState<boolean>(() => wsHub.isConnected());

  // Dispatch execution options
  const [selectedNodeId, setSelectedNodeId] = useState<string>('');
  const [selectedDialect, setSelectedDialect] =
    useState<AgentDialectId>('claude-code');
  const [selectedPriority, setSelectedPriority] =
    useState<DispatchPriority>('idle');
  const [selectedWorktreeMode, setSelectedWorktreeMode] =
    useState<WorktreeIsolationMode>('new-child');
  const [selectedHost, setSelectedHost] =
    useState<HostPlacementTarget>('local');
  const [selectedMcpIds, setSelectedMcpIds] = useState<string[]>([]);
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([]);
  const [showAssetSelector, setShowAssetSelector] = useState<boolean>(false);
  const [showAdvancedDispatch, setShowAdvancedDispatch] = useState<boolean>(true);
  const [dispatchCommand, setDispatchCommand] = useState<string>('');
  const [dispatchRepoRoot, setDispatchRepoRoot] = useState<string>('');
  const [dispatchGateCommand, setDispatchGateCommand] = useState<string>('');
  const [cleaningDispatchId, setCleaningDispatchId] = useState<string | null>(null);
  const [tickingScheduler, setTickingScheduler] = useState<boolean>(false);

  // Auto-Planner Modal state (`POST /api/orchestration/runs/:runId/plan`)
  const [showPlanModal, setShowPlanModal] = useState<boolean>(false);
  const [planning, setPlanning] = useState<boolean>(false);
  const [planGoal, setPlanGoal] = useState<string>('');
  const [project, setProject] = useState<ProjectSpace>();
  const [projectError, setProjectError] = useState('');
  const [publishBranch, setPublishBranch] = useState(false);
  const [planRepoRoot, setPlanRepoRoot] = useState<string>('');
  const [planBaseRef, setPlanBaseRef] = useState<string>('main');
  const [planGateCommand, setPlanGateCommand] = useState<string>(
    'pnpm typecheck && pnpm build',
  );
  const [planAutoRework, setPlanAutoRework] = useState<boolean>(true);
  const [planMaxReworkAttempts, setPlanMaxReworkAttempts] = useState<number>(2);
  const [planAutoMerge, setPlanAutoMerge] = useState<boolean>(true);
  const [planAutoSchedule, setPlanAutoSchedule] = useState<boolean>(true);

  // Mailbox & active dispatch focus
  const [replyTexts, setReplyTexts] = useState<Record<string, string>>({});
  const [mailBody, setMailBody] = useState('');
  const [senderId, setSenderId] = useState('');
  const [mailType, setMailType] = useState<OrchestrationMailType>('handoff');
  const [targetDispatchId, setTargetDispatchId] = useState<string>('');
  const [rightTab, setRightTab] = useState<'worktrees' | 'logs' | 'memory'>('worktrees');

  // Realtime `dispatch.log` streaming state (keyed by dispatchId)
  const [logsByDispatch, setLogsByDispatch] = useState<
    Record<string, DispatchLogEventData[]>
  >({});
  const logScrollRef = useRef<HTMLDivElement | null>(null);

  // Manual receipt form (NO fake pre-filled commitSha)
  const [receiptSha, setReceiptSha] = useState('');
  const [receiptSummary, setReceiptSummary] = useState('');
  const [receiptRule, setReceiptRule] = useState('');
  const [receiptGatePass, setReceiptGatePass] = useState(true);

  const loadNodes = useCallback(async () => {
    try {
      setNodesError(null);
      const list = await fetchExecutionNodes({ tenantId });
      setNodes(list);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : '无法加载在线执行节点列表 (/api/nodes)';
      setNodesError(msg);
      toast.error(`获取执行节点列表失败: ${msg}`);
    }
  }, [tenantId]);

  const loadActiveAssets = useCallback(async () => {
    try {
      setAssetsError(null);
      const [mcpRes, skillRes] = await Promise.all([
        listMcpAssets({ status: 'active' }),
        listSkillAssets({ status: 'active' }),
      ]);
      setActiveMcpAssets(mcpRes.items);
      setActiveSkillAssets(skillRes.items);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : '无法加载企业级活跃 MCP / Skills 资产列表';
      setAssetsError(msg);
    }
  }, []);

  const loadExperiencesIndex = useCallback(async () => {
    try {
      const res = await listExperiences({ limit: 100 });
      setExperiencesById((prev) => {
        const next = { ...prev };
        for (const item of res.items) {
          next[item.id] = item;
        }
        return next;
      });
    } catch {
      // Explicit errors are surfaced when user opens experience inspector
    }
  }, []);

  const openExperienceInspector = useCallback(
    async (ids: string[], heading: string) => {
      const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
      if (uniqueIds.length === 0) return;
      setInspectModal({ heading, ids: uniqueIds });
      const missingIds = uniqueIds.filter((id) => !experiencesById[id]);
      if (missingIds.length === 0) return;
      const fetched = await Promise.allSettled(
        missingIds.map((id) => getExperience(id)),
      );
      setExperiencesById((prev) => {
        const next = { ...prev };
        for (const r of fetched) {
          if (r.status === 'fulfilled' && r.value?.id) {
            next[r.value.id] = r.value;
          }
        }
        return next;
      });
    },
    [experiencesById],
  );

  /**
   * 仅依赖 `workspaceId`（严禁依赖 `targetDispatchId`），
   * 防止切换 Worker 时重建回调引起重复断连重连 WS。
   */
  const loadWorkspace = useCallback(async () => {
    try {
      setError(null);
      let snap: OrchestrationRunSnapshot | undefined;
      if (
        workspaceId &&
        (workspaceId.startsWith('run-') || workspaceId.startsWith('run_'))
      ) {
        snap = await fetchOrchestrationRun(workspaceId);
      } else {
        const list = await fetchOrchestrationRuns();
        snap = list[0];
      }
      if (snap) {
        const latestDispatchId =
          snap.dispatches.length > 0
            ? snap.dispatches[snap.dispatches.length - 1].dispatchId
            : '';
        setSnapshot(snap);
        if (latestDispatchId) {
          setTargetDispatchId((prev) => prev || latestDispatchId);
        }
      }
      const mem = await fetchMemoryLedger('local-openclaw-001');
      setMemoryLedger(mem);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : '无法加载网关编排运行时数据 (/api/orchestration)';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  useEffect(() => {
    void loadWorkspace();
    void loadNodes();
    void loadActiveAssets();
    void loadExperiencesIndex();
  }, [loadWorkspace, loadNodes, loadActiveAssets, loadExperiencesIndex]);

  // Only initialize defaults when entering a Run. WS refreshes must preserve local overrides.
  const runId = snapshot?.run.runId;
  const projectId = snapshot?.run.projectId;
  const roster = useProjectRoster(projectId);
  const [assignment, setAssignment] = useState<{ runId: string; botId: string }>();
  const botId = assignment?.runId === runId ? assignment?.botId : undefined;
  const expert = roster.items?.find(b => b.botId === botId);
  const unavailable = !!botId && (!expert?.activeTargetNodeId || expert.paused);
  const botAddress = (id?: string) => roster.items?.find(b => b.botId === id)?.address;
  const [projectRevision, setProjectRevision] = useState(0);
  useEffect(() => {
    let current = true;
    setProject(undefined);
    setProjectError('');
    if (!projectId) return;
    const mounted = snapshot?.run.mountedAssetIds;
    getProjectSpace(projectId).then(({ project }) => {
      if (!current) return;
      setProject(project);
      setDispatchGateCommand('');
      setSelectedMcpIds(mounted ? mounted.mcpIds ?? [] : project.defaultMcpIds);
      setSelectedSkillIds(mounted ? mounted.skillIds ?? [] : project.defaultSkillIds);
    }).catch(err => {
      if (current) setProjectError(err.message || '项目空间加载失败');
    });
    return () => { current = false; };
  }, [runId, projectId, projectRevision]);

  // 单例 WS Hub 订阅：编排更新、自动返修、零打扰抢占、节点遥测更新、实时流式终端日志
  useEffect(() => {
    const unsubConn = wsHub.onConnectionChange((online) => {
      setWsConnected(online);
    });

    const unsubOrch = subscribeOrchestrationEvents((eventName, payload) => {
      setActionNotice(`收到网关实时事件: ${eventName}`);
      const record =
        payload && typeof payload === 'object'
          ? (payload as {
              runId?: string;
              snapshot?: OrchestrationRunSnapshot;
            })
          : null;

      if (record?.snapshot) {
        setSnapshot((prev) => {
          if (!prev || prev.run.runId === record.snapshot!.run.runId) {
            return record.snapshot!;
          }
          return prev;
        });
        const latestId =
          record.snapshot.dispatches[record.snapshot.dispatches.length - 1]
            ?.dispatchId;
        if (latestId) {
          setTargetDispatchId((prev) => prev || latestId);
        }
      } else {
        void loadWorkspace();
      }
    });

    const unsubRework = subscribeOrchestrationRework((ev) => {
      const msg = `Auto-QA 自动返修触发: 任务 ${ev.taskId} 进入第 ${ev.reworkCount}/${ev.maxReworkAttempts} 轮返修 (${ev.reason})`;
      setActionNotice(msg);
      toast.warning(msg);
      void loadWorkspace();
    });

    const unsubPreempt = subscribeOrchestrationPreempted((ev) => {
      const msg = `节点零打扰抢占让出: ${ev.nodeId} 检测到员工回归活跃 (HID ${ev.hidIdleSec}s)，任务 ${ev.taskId} 已回退重排 (#${ev.requeueCount ?? 1})`;
      setActionNotice(msg);
      toast.info(msg);
      void loadWorkspace();
      void loadNodes();
    });

    const unsubNode = subscribeNodeUpdates((updatedNode) => {
      setNodes((prev) => {
        const idx = prev.findIndex((n) => n.nodeId === updatedNode.nodeId);
        if (idx === -1) return [updatedNode, ...prev];
        const next = [...prev];
        next[idx] = updatedNode;
        return next;
      });
    });

    const unsubLogs = subscribeDispatchLogs((logChunk) => {
      setLogsByDispatch((prev) => {
        const existing = prev[logChunk.dispatchId] ?? [];
        if (existing.some((item) => item.seq === logChunk.seq && item.ts === logChunk.ts)) {
          return prev;
        }
        const merged = [...existing, logChunk]
          .sort((a, b) => a.seq - b.seq)
          .slice(-MAX_LOG_CHUNKS_PER_DISPATCH);
        return {
          ...prev,
          [logChunk.dispatchId]: merged,
        };
      });
      setTargetDispatchId((prev) => prev || logChunk.dispatchId);
    });

    const unsubExpDistilled = subscribeExperienceDistilled((ev) => {
      const entry = ev.entry;
      const expId = entry?.id ?? ev.experienceId ?? ev.id ?? '';
      const expTitle = entry?.title ?? ev.title ?? (expId || '新防坑经验');
      const isRework = Boolean(entry?.reworkRecovered ?? ev.reworkRecovered);
      const msg = `结项自动蒸馏防坑经验入库${isRework ? ' (返修收敛高价值案例)' : ''}: ${expTitle}`;
      setActionNotice(msg);
      toast.success(msg);
      if (entry?.id) {
        setExperiencesById((prev) => ({ ...prev, [entry.id]: entry }));
      } else {
        void loadExperiencesIndex();
      }
      void loadWorkspace();
    });

    return () => {
      unsubConn();
      unsubOrch();
      unsubRework();
      unsubPreempt();
      unsubNode();
      unsubLogs();
      unsubExpDistilled();
    };
  }, [loadWorkspace, loadNodes, loadExperiencesIndex]);

  const activeLogDispatchId =
    targetDispatchId ||
    (snapshot?.dispatches.length
      ? snapshot.dispatches[snapshot.dispatches.length - 1].dispatchId
      : '');
  const activeLogs = activeLogDispatchId
    ? logsByDispatch[activeLogDispatchId] ?? []
    : [];

  useEffect(() => {
    if (logScrollRef.current) {
      logScrollRef.current.scrollTop = logScrollRef.current.scrollHeight;
    }
  }, [activeLogs.length, activeLogDispatchId]);

  const selectedNode = nodes.find((n) => n.nodeId === selectedNodeId) ?? null;

  const buildMountedAssetIds = (): MountedAssetIds | undefined => {
    if (project) return { mcpIds: selectedMcpIds, skillIds: selectedSkillIds };
    if (selectedMcpIds.length === 0 && selectedSkillIds.length === 0) {
      return undefined;
    }
    return {
      mcpIds: selectedMcpIds.length > 0 ? selectedMcpIds : undefined,
      skillIds: selectedSkillIds.length > 0 ? selectedSkillIds : undefined,
    };
  };

  const toggleMcpAsset = (id: string) => {
    setSelectedMcpIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleSkillAsset = (id: string) => {
    setSelectedSkillIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const openPlanDialog = () => {
    if (!snapshot) return;
    setPlanGoal(snapshot.run.goal || '');
    setPublishBranch(!!snapshot.run.publishBranch);
    setPlanRepoRoot(
      dispatchRepoRoot.trim() ||
        selectedNode?.repoRoots?.[0] ||
        snapshot.run.repository ||
        '',
    );
    setPlanBaseRef(snapshot.run.baseBranch || 'main');
    setPlanGateCommand(
      dispatchGateCommand.trim() || (project ? project.defaultGateCommand : 'pnpm typecheck && pnpm build'),
    );
    setPlanAutoRework((snapshot.run.maxReworkAttempts ?? 2) > 0);
    setPlanMaxReworkAttempts(snapshot.run.maxReworkAttempts ?? 2);
    setPlanAutoMerge(project ? project.allowAutoMerge && !!snapshot.run.autoMerge : snapshot.run.autoMerge ?? true);
    setPlanAutoSchedule(snapshot.run.autoSchedule ?? true);
    setShowPlanModal(true);
  };

  const handlePlanRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!snapshot) return;
    if (!planGoal.trim()) {
      toast.error('请输入自动拆单目标 (goal)');
      return;
    }
    try {
      setPlanning(true);
      setError(null);
      const res = await planOrchestrationRun(snapshot.run.runId, {
        goal: planGoal.trim(),
        ...(snapshot.run.projectId
          ? { projectId: snapshot.run.projectId, publishBranch }
          : { repoRoot: planRepoRoot.trim() || snapshot.run.repository }),
        baseRef: planBaseRef.trim() || 'main',
        defaultGateCommand: planGateCommand.trim() || undefined,
        autoRework: planAutoRework,
        maxReworkAttempts: planAutoRework ? planMaxReworkAttempts : 0,
        autoMerge: planAutoMerge,
        autoSchedule: planAutoSchedule,
        priority: selectedPriority,
        mountedAssetIds: buildMountedAssetIds(),
      });
      setSnapshot(res.snapshot);
      if (project) setDispatchGateCommand(planGateCommand.trim());
      setShowPlanModal(false);
      const msg = `一键自动拆单完成 (${res.plannerSource})：已生成 ${res.plannedTasks.length} 个多阶段 DAG 任务${planAutoSchedule ? ' 并启用闲时自动调度' : ''}`;
      setActionNotice(msg);
      toast.success(msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '自动拆单规划失败';
      setError(msg);
      toast.error(msg);
    } finally {
      setPlanning(false);
    }
  };

  const handleManualSchedulerTick = async () => {
    if (!snapshot) return;
    try {
      setTickingScheduler(true);
      setError(null);
      const res = await triggerSchedulerTick({ runId: snapshot.run.runId });
      const msg =
        res.matched.length > 0
          ? `闲时调度撮合成功：本批次已自动派发 ${res.matched.length} 个就绪任务`
          : `闲时调度已扫描：评估 ${res.evaluatedTasks} 个任务，在线节点 ${res.onlineNodes} 台，暂无新增匹配`;
      setActionNotice(msg);
      toast.success(msg);
      await loadWorkspace();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '触发闲时调度失败';
      setError(msg);
      toast.error(msg);
    } finally {
      setTickingScheduler(false);
    }
  };

  const handleStartTask = async (taskId: string) => {
    if (!snapshot) return;
    try {
      setError(null);
      const mountedAssetIds = buildMountedAssetIds();
      if (unavailable) throw new Error('所选专家当前不可用，请重新选择');
      const res = await startWorkerDispatch(snapshot.run.runId, {
        taskId,
        assignedBotId: expert?.botId,
        assignedBotAddress: expert?.address,
        nodeId: expert ? undefined : selectedNodeId || undefined,
        command: dispatchCommand.trim() || undefined,
        repoRoot: snapshot.run.projectId
          ? undefined
          : dispatchRepoRoot.trim() || selectedNode?.repoRoots?.[0] || undefined,
        gateCommand: dispatchGateCommand.trim() || undefined,
        agentDialect: expert?.dialect ?? selectedDialect,
        priority: selectedPriority,
        mountedAssetIds,
        worktreeMode: selectedWorktreeMode,
        hostPlacement: selectedHost,
      });
      setSnapshot(res.snapshot);
      setTargetDispatchId(res.dispatch.dispatchId);
      const nodeDesc = res.dispatch.nodeId
        ? `节点 ${res.dispatch.nodeId}`
        : res.dispatch.worktreeLease.hostLabel;
      const mountedCount =
        (mountedAssetIds?.mcpIds?.length ?? 0) +
        (mountedAssetIds?.skillIds?.length ?? 0);
      const assetNote =
        mountedCount > 0 ? ` · 零残留挂载 ${mountedCount} 项企业资产` : '';
      const msg = `已分配 ${res.dispatch.worktreeLease.mode} 沙箱 (${res.dispatch.worktreeLease.branchName}) → ${nodeDesc} [${selectedPriority}] 并拉起 ${res.dispatch.agentDialect}${assetNote}`;
      setActionNotice(msg);
      toast.success(msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '启动 Worker 失败';
      setError(msg);
      toast.error(msg);
    }
  };

  const handleCleanupWorktree = async (dispatchId: string) => {
    try {
      setError(null);
      setCleaningDispatchId(dispatchId);
      const res = await cleanupWorkerDispatch(dispatchId, true);
      setSnapshot(res.snapshot);
      const msg = res.cleaned
        ? `已物理清理 Dispatch ${dispatchId} 的 Worktree 与 .aifc-runtime 临时挂载目录`
        : `Dispatch ${dispatchId} 租约已标记回收（执行节点离线或无需清理）`;
      setActionNotice(msg);
      toast.success(msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '清理 Worktree 失败';
      setError(msg);
      toast.error(msg);
    } finally {
      setCleaningDispatchId(null);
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
      setActionNotice('已回复原信，请查看派单最新状态');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '回复决策门禁失败';
      setError(msg);
      toast.error(msg);
    }
  };

  const handleSendMail = async () => {
    if (!snapshot || !mailBody.trim()) return;
    try {
      setError(null);
      const res = await sendOrchestrationMail({
        runId: snapshot.run.runId,
        dispatchId: senderId || undefined,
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
      const msg = err instanceof Error ? err.message : '发送信箱消息被拦截';
      setError(msg);
      toast.error(msg);
    }
  };

  const handleCompleteDispatch = async (dispatchId: string) => {
    const trimmedSha = receiptSha.trim();
    if (!trimmedSha) {
      const msg = '请填写实际生成的 Git Commit SHA（严禁提交伪造占位符）';
      setError(msg);
      toast.error(msg);
      return;
    }
    try {
      setError(null);
      const next = await completeWorkerDispatch(dispatchId, {
        commitSha: trimmedSha,
        gateCommand:
          dispatchGateCommand.trim() ||
          snapshot?.dispatches.find(item => item.dispatchId === dispatchId)?.gateCommand ||
          project?.defaultGateCommand || 'pnpm typecheck && pnpm build',
        gatePassed: receiptGatePass,
        summary:
          receiptSummary.trim() || '完成隔离 Worktree 执行并通过工程门禁校验',
        memoryRuleExtracted: receiptRule.trim() || undefined,
      });
      setSnapshot(next);
      setReceiptSha('');
      setReceiptSummary('');
      setReceiptRule('');
      const mem = await fetchMemoryLedger('local-openclaw-001');
      setMemoryLedger(mem);
      const taskId = next.dispatches.find(d => d.dispatchId === dispatchId)?.taskId;
      const reviewed = next.tasks.find(task => task.taskId === taskId);
      setActionNotice(
        reviewed?.reviewStatus === 'pending_review'
          ? '门禁通过，等待异构 QA 交叉评审。已保留工作树，暂不合并。'
          : reviewed?.status === 'settled'
            ? '任务已结项，请查看门禁回执与合并记录。'
            : '回执已提交，请查看最新任务状态与 Needs You 队列。',
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : '提交结项回执失败';
      setError(msg);
      toast.error(msg);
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
            ? '远程宿主心跳超时 60s，进程存活态未知 (liveness=unverifiable)'
            : 'CLI 子进程返回非零退出码 1 (confirmed_exited)',
      });
      setSnapshot(next);
      setActionNotice(
        stopReason === 'lost'
          ? '已触发失联保护：liveness=unverifiable，系统已锁定禁止自动重放写操作'
          : '已捕获进程退出 (confirmed_exited)：允许安全清理租约并重派 Worker',
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : '触发异常升级失败';
      setError(msg);
      toast.error(msg);
    }
  };

  const handleRetryDispatch = async (
    dispatchId: string,
    forceAfterHumanConfirm = false,
  ) => {
    try {
      setError(null);
      const res = await retryWorkerDispatch(
        dispatchId,
        forceAfterHumanConfirm,
        {
          nodeId: botId ? undefined : selectedNodeId || undefined,
          command: dispatchCommand.trim() || undefined,
          repoRoot: snapshot?.run.projectId ? undefined : dispatchRepoRoot.trim() || undefined,
        },
      );
      setSnapshot(res.snapshot);
      setTargetDispatchId(res.dispatch.dispatchId);
      setActionNotice(`已清理旧租约并重派新实例 ${res.dispatch.dispatchId}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '自动重试被安全策略拒绝';
      setError(msg);
      toast.error(msg);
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
  const onlineNodes = nodes.filter((n) => n.status !== 'offline');
  const taskById = new Map(snapshot.tasks.map((t) => [t.taskId, t]));
  const totalSelectedAssets = selectedMcpIds.length + selectedSkillIds.length;

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Top Runtime Control Header */}
      <div className="px-6 py-4 border-b border-slate-800/60 bg-[#060b18]/90 backdrop-blur-md flex-shrink-0 space-y-3">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => navigate(snapshot.run.projectId ? '/workspace?projectId=' + encodeURIComponent(snapshot.run.projectId) : '/workspace')}
              className="p-2 rounded-xl bg-slate-800/50 text-slate-400 hover:text-white border border-slate-700/40"
              title="返回编排批次列表"
            >
              <ArrowLeft size={15} />
            </button>
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/25 flex items-center justify-center flex-shrink-0">
              <Terminal size={17} className="text-cyan-400" />
            </div>
            <div className="min-w-0">
              <h3 className="text-white font-medium flex items-center gap-2 flex-wrap">
                <span className="truncate">{snapshot.run.title}</span>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/25 font-mono">
                  {snapshot.run.runId}
                </span>
                {snapshot.run.autoMerge && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                    <GitMerge size={10} /> Auto-Merge
                  </span>
                )}
                {snapshot.run.autoSchedule && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30 flex items-center gap-1">
                    <Zap size={10} /> Auto-Schedule
                  </span>
                )}
                {snapshot.run.runtimeMode && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-300 border border-violet-500/30 font-mono">
                    mode: {snapshot.run.runtimeMode}
                  </span>
                )}
                {openNeedsYou.length > 0 && (
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                    <AlertTriangle size={11} /> {openNeedsYou.length} Needs You
                  </span>
                )}
              </h3>
              <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5 flex-wrap">
                {snapshot.run.projectId && (
                  <span className="text-cyan-300">项目空间　{snapshot.run.projectName || project?.name || snapshot.run.projectId}
                    {snapshot.run.publishBranch ? ' · 已开启特性分支推送' : ' · 未开启推送'}
                  </span>
                )}
                {projectError && <button className="text-red-300" onClick={() => setProjectRevision(n => n + 1)}>{projectError} · 重试</button>}
                {project?.status === 'archived' && <span className="text-amber-300">项目已归档</span>}
                <span className="break-all">仓库: {snapshot.run.repoUrl || project?.repoUrl || snapshot.run.repository}</span>
                <span>·</span>
                <span className="font-mono text-slate-500">
                  基线: {snapshot.run.baseBranch}
                </span>
                <span>·</span>
                <span
                  className={`flex items-center gap-1 ${
                    wsConnected ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  <Radio size={11} />
                  {wsConnected
                    ? 'WS Hub 已就绪（流式日志 + 自动返修 + 闲时抢占实时订阅）'
                    : 'WS Hub 自动重连中...'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
            <HostedWorkspacePanel key={runId} projectId={projectId} runId={runId} />
            {/* Auto-Plan DAG Button (`POST /api/orchestration/runs/:runId/plan`) */}
            <button
              type="button"
              disabled={!!snapshot.run.projectId && project?.status !== 'active'}
              onClick={openPlanDialog}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-violet-500/20 to-cyan-500/20 hover:from-violet-500/30 hover:to-cyan-500/30 text-cyan-200 border border-cyan-500/35 text-xs font-medium flex items-center gap-1.5"
              title="一键自动拆单生成多阶段 DAG 并配置 Auto-QA 返修与 Auto-Merge"
            >
              <Sparkles size={13} className="text-violet-300" />
              一键自动拆单 (Planner)
            </button>

            {/* Trigger Idle Scheduler Tick */}
            <button
              type="button"
              disabled={tickingScheduler}
              onClick={() => void handleManualSchedulerTick()}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs flex items-center gap-1 disabled:opacity-50"
              title="立即触发闲时调度器撮合派发本批次就绪任务"
            >
              <Zap size={12} />
              {tickingScheduler ? '撮合中...' : '闲时调度'}
            </button>

            {projectId && (
              <div className="text-xs max-w-full space-y-1">
                <label>指派项目专家 Bot (@bot:&lt;slug&gt;)
                  <select className="block mt-1 bg-slate-900 border border-slate-700 rounded-lg p-2 max-w-full w-72"
                    value={botId || ''}
                    onChange={e => setAssignment({ runId: snapshot.run.runId, botId: e.target.value })}>
                    <option value="">不额外指派 · 沿用任务设置</option>
                    {botId && !expert && <option disabled value={botId}>已选专家不可用</option>}
                    {roster.items?.map(b => (
                      <option key={b.botId} value={b.botId} disabled={b.paused || !b.activeTargetNodeId}>
                        @{b.address} · {botRoles[b.teamRole]} · {b.paused ? '已暂停' : b.activeTargetNodeId || '无可用终端'} · {b.specialty}
                      </option>
                    ))}
                  </select>
                </label>
                {expert && (
                  <p className="max-w-72 break-all text-cyan-300">
                    {expert.name} · {botRoles[expert.teamRole]} · {expert.activeTargetNodeId || '无可用终端'}
                    {expert.specialty && <span className="block text-slate-400">{expert.specialty}</span>}
                  </p>
                )}
                {roster.error && <button className="text-red-300" onClick={roster.reload}>花名册加载失败 · {roster.error} · 重试</button>}
                {unavailable && <p className="text-amber-300">专家不可用，请重新选择</p>}
              </div>
            )}
            {/* Online Host Node Selector (`GET /api/nodes`) */}
            <div className="flex items-center gap-1.5 bg-slate-900 border border-cyan-500/30 rounded-xl px-2.5 py-1.5">
              <Server size={13} className="text-cyan-400 flex-shrink-0" />
              <select
                disabled={!!botId}
                value={botId ? '' : selectedNodeId}
                onChange={(e) => setSelectedNodeId(e.target.value)}
                className="bg-transparent text-xs text-slate-100 outline-none max-w-[230px]"
                title="选择 AIFutureCity 多终端执行节点 (/api/nodes)"
              >
                <option value="" className="bg-slate-900">
                  节点: 智能路由 ({onlineNodes.length} 在线)
                </option>
                {nodes.map((node) => (
                  <option
                    key={node.nodeId}
                    value={node.nodeId}
                    disabled={node.status === 'offline'}
                    className="bg-slate-900"
                  >
                    {node.nodeId} ({node.hostType} ·{' '}
                    {node.availability ?? node.status} · {node.activeSlots}/
                    {node.maxSlots})
                  </option>
                ))}
              </select>
            </div>

            {/* Dispatch Priority Selector (`idle` / `normal` / `urgent`) */}
            <select
              value={selectedPriority}
              onChange={(e) =>
                setSelectedPriority(e.target.value as DispatchPriority)
              }
              className="bg-slate-900 border border-amber-500/30 rounded-xl px-2.5 py-1.5 text-xs text-amber-200"
              title="任务调度优先级 (idle 任务在员工回归办公时自动零打扰让出重排)"
            >
              {PRIORITY_OPTIONS.map((p) => (
                <option key={p.value} value={p.value} className="bg-slate-900">
                  {p.label}
                </option>
              ))}
            </select>

            {/* Ephemeral MCP / Skills Mount Selector Toggle */}
            <button
              type="button"
              onClick={() => setShowAssetSelector((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl border text-xs flex items-center gap-1.5 ${
                showAssetSelector || totalSelectedAssets > 0
                  ? 'bg-violet-500/20 text-violet-200 border-violet-500/40'
                  : 'bg-slate-900 text-slate-300 border-slate-700/50'
              }`}
              title="按单动态挂载企业级 MCP / Skills 至 <worktree>/.aifc-runtime/"
            >
              <Puzzle size={13} className="text-violet-300" />
              挂载资产 ({totalSelectedAssets})
            </button>

            <select
              disabled={!!botId}
              value={expert?.dialect ?? selectedDialect}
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
              type="button"
              onClick={() => setShowAdvancedDispatch((v) => !v)}
              className={`p-2 rounded-xl border text-xs flex items-center gap-1 ${
                showAdvancedDispatch
                  ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                  : 'bg-slate-800/60 text-slate-300 border-slate-700/40'
              }`}
              title="配置派单参数 (repoRoot / command / gateCommand)"
            >
              <SlidersHorizontal size={14} />
            </button>
            <button
              type="button"
              onClick={() => {
                void loadWorkspace();
                void loadNodes();
                void loadActiveAssets();
              }}
              className="p-2 rounded-xl bg-slate-800/60 text-slate-300 hover:text-white border border-slate-700/40"
              title="同步最新状态"
            >
              <RefreshCw size={14} />
            </button>
          </div>
        </div>

        {/* Dynamic Per-Dispatch MCP / Skills Multi-Selector Panel */}
        {showAssetSelector && (
          <div className="rounded-xl border border-violet-500/30 bg-slate-950/90 p-3.5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-violet-200 font-medium">
                <Puzzle size={13} className="text-violet-400" />
                按单动态挂载企业级 MCP &amp; Skills（仅注入{' '}
                <code className="font-mono text-cyan-300">
                  &lt;worktreePath&gt;/.aifc-runtime/
                </code>
                ，任务结束清理 Worktree 时物理销毁零残留）
              </div>
              <div className="flex items-center gap-2">
                {totalSelectedAssets > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMcpIds([]);
                      setSelectedSkillIds([]);
                    }}
                    className="text-[11px] text-slate-400 hover:text-white"
                  >
                    清空已选 ({totalSelectedAssets})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void loadActiveAssets()}
                  className="text-[11px] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1"
                >
                  <RefreshCw size={11} /> 刷新资产
                </button>
              </div>
            </div>

            {assetsError && (
              <div className="text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-1.5 flex items-center justify-between">
                <span>加载活跃企业资产失败：{assetsError}</span>
                <button
                  type="button"
                  onClick={() => void loadActiveAssets()}
                  className="underline text-red-200"
                >
                  重试
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Active MCP Servers Multi-Select */}
              <div className="space-y-1.5">
                <div className="text-[11px] text-slate-400 flex items-center justify-between">
                  <span>
                    活跃 MCP 工具资产 (`/api/assets/mcp?status=active` ·{' '}
                    {activeMcpAssets.length})
                  </span>
                  <span className="font-mono text-violet-300">
                    已选 {selectedMcpIds.length}
                  </span>
                </div>
                {activeMcpAssets.length === 0 ? (
                  <div className="text-[11px] text-slate-500 bg-slate-900/60 rounded-lg px-3 py-2 border border-slate-800">
                    暂无活跃 MCP 资产（可前往「开放生态」资产中心发布）
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                    {activeMcpAssets.map((mcp) => {
                      const checked = selectedMcpIds.includes(mcp.id);
                      return (
                        <button
                          key={mcp.id}
                          type="button"
                          onClick={() => toggleMcpAsset(mcp.id)}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono flex items-center gap-1.5 transition-colors ${
                            checked
                              ? 'bg-violet-500/25 text-violet-100 border-violet-400/50'
                              : 'bg-slate-900/70 text-slate-300 border-slate-800 hover:border-slate-700'
                          }`}
                          title={`${mcp.description || mcp.name} (${mcp.transport})`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            readOnly
                            className="pointer-events-none"
                          />
                          <Server size={11} className="text-violet-400" />
                          {mcp.namespace}/{mcp.name}@{mcp.version}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Active Skill Assets Multi-Select */}
              <div className="space-y-1.5">
                <div className="text-[11px] text-slate-400 flex items-center justify-between">
                  <span>
                    活跃 Skills 技能资产 (`/api/assets/skills?status=active` ·{' '}
                    {activeSkillAssets.length})
                  </span>
                  <span className="font-mono text-cyan-300">
                    已选 {selectedSkillIds.length}
                  </span>
                </div>
                {activeSkillAssets.length === 0 ? (
                  <div className="text-[11px] text-slate-500 bg-slate-900/60 rounded-lg px-3 py-2 border border-slate-800">
                    暂无活跃 Skill 资产（可前往「开放生态」资产中心发布）
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                    {activeSkillAssets.map((skill) => {
                      const checked = selectedSkillIds.includes(skill.id);
                      return (
                        <button
                          key={skill.id}
                          type="button"
                          onClick={() => toggleSkillAsset(skill.id)}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono flex items-center gap-1.5 transition-colors ${
                            checked
                              ? 'bg-cyan-500/25 text-cyan-100 border-cyan-400/50'
                              : 'bg-slate-900/70 text-slate-300 border-slate-800 hover:border-slate-700'
                          }`}
                          title={skill.description || skill.name}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            readOnly
                            className="pointer-events-none"
                          />
                          <BookOpen size={11} className="text-cyan-400" />
                          {skill.namespace}/{skill.name}@{skill.version}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Optional Dispatch Execution Parameters (`repoRoot`, `command`, `gateCommand`) */}
        {showAdvancedDispatch && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-0.5">
            <input
              readOnly={!!snapshot.run.projectId}
              value={snapshot.run.projectId ? snapshot.run.repoUrl || project?.repoUrl || '' : dispatchRepoRoot}
              onChange={(e) => setDispatchRepoRoot(e.target.value)}
              placeholder={`可选 repoRoot (默认: ${
                selectedNode?.repoRoots?.[0] || snapshot.run.repository
              })`}
              className="bg-slate-900/80 border border-slate-700/50 rounded-xl px-3 py-1.5 text-xs text-slate-200 font-mono outline-none focus:border-cyan-500/40"
            />
            <input
              value={dispatchCommand}
              onChange={(e) => setDispatchCommand(e.target.value)}
              placeholder="可选执行 command (如: echo 'run task' && git status)"
              className="bg-slate-900/80 border border-slate-700/50 rounded-xl px-3 py-1.5 text-xs text-slate-200 font-mono outline-none focus:border-cyan-500/40"
            />
            <input
              value={dispatchGateCommand}
              onChange={(e) => setDispatchGateCommand(e.target.value)}
              placeholder={project?.defaultGateCommand || '可选 gateCommand (默认: pnpm typecheck && pnpm build)'}
              className="bg-slate-900/80 border border-slate-700/50 rounded-xl px-3 py-1.5 text-xs text-slate-200 font-mono outline-none focus:border-cyan-500/40"
            />
          </div>
        )}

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

        {nodesError && (
          <div className="bg-amber-500/15 border border-amber-500/35 rounded-xl px-3.5 py-2 text-xs text-amber-200 flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <AlertTriangle size={14} className="text-amber-400 flex-shrink-0" />
              在线执行节点列表 (/api/nodes) 拉取失败：{nodesError}
            </span>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => void loadNodes()}
                className="px-2.5 py-0.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 border border-amber-500/30"
              >
                重试
              </button>
              <button
                type="button"
                onClick={() => setNodesError(null)}
                className="text-amber-300 hover:text-white"
              >
                关闭
              </button>
            </div>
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

        <h4 className="text-xs font-medium text-slate-300">Agent Team · 任务层级</h4>
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {taskTree(snapshot.tasks).map((task, idx) => {
            const depth = task.nestedDepth ?? 0;
            const canSpawn =
              task.reviewStatus !== 'pending_review' &&
              (task.status === 'ready' || task.status === 'failed');
            const reworkCount = task.reworkCount ?? 0;
            const maxRework =
              task.maxReworkAttempts ?? snapshot.run.maxReworkAttempts ?? 2;
            const isAutoMerge = Boolean(
              task.autoMerge ?? snapshot.run.autoMerge,
            );
            const mountedTaskAssetCount =
              (task.mountedAssetIds?.mcpIds?.length ?? 0) +
              (task.mountedAssetIds?.skillIds?.length ?? 0);
            const taskInjectedExpIds = task.injectedExperienceIds ?? [];
            const taskDistilledExpId =
              task.distilledExperienceId ?? task.receipt?.distilledExperienceId;

            return (
              <div
                key={task.taskId}
                style={{ marginLeft: depth * 28 }}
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
                <div className="flex items-center justify-between gap-1.5 flex-wrap">
                  <span className="font-mono text-[10px] text-slate-400">
                    <span className="text-cyan-300">{['Root Task', '↳ Sub-Agent L1', '↳ Sub-Agent L2 (Max)'][depth]}</span>
                    {task.parentTaskId && ' · 父任务 ' + (taskById.get(task.parentTaskId)?.title ?? task.parentTaskId)}
                    {' · '}DAG #{idx + 1} · {task.taskId}
                  </span>
                  <div className="flex items-center gap-1 flex-wrap">
                    {/* Rework Progress Badge (`Rework X/Y`) */}
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono border ${
                        reworkCount > 0
                          ? 'bg-amber-500/20 text-amber-200 border-amber-500/40'
                          : 'bg-slate-900 text-slate-400 border-slate-700/60'
                      }`}
                      title="Auto-QA 自动质检返修进度 (reworkCount / maxReworkAttempts)"
                    >
                      Rework {reworkCount}/{maxRework}
                    </span>
                    {isAutoMerge && (
                      <span
                        className="px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-0.5"
                        title="门禁及所需 QA 评审通过后自动调用 worktree.merge 并清理工作树"
                      >
                        <GitMerge size={9} />
                        {task.receipt?.merged ? 'Merged' : 'Auto-Merge'}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-950/60 text-slate-200 border border-slate-700/40">
                      {task.status.toUpperCase()}
                    </span>
                  </div>
                </div>

                <div
                  className="text-white font-medium truncate"
                  title={task.title}
                >
                  {task.title}
                </div>

                {(task.pendingWipArtifactId || (task.requeueCount ?? 0) > 0) && (
                  <span title={task.pendingWipArtifactId} className={`inline-block rounded-full px-2 py-1 text-xs ${task.pendingWipArtifactId ? 'text-amber-200 bg-amber-400/15' : 'text-emerald-200 bg-emerald-400/15'}`}>
                    {task.pendingWipArtifactId ? 'WIP 断点续跑待接力' : '已无损接力'}
                  </span>
                )}
                <AssignmentBadge assignment={task} address={botAddress(task.assignedBotId)} />
                <CrossReview key={task.reviewerDispatchId ?? task.reviewStatus} task={task} refresh={loadWorkspace} />
                <PublishedBranch receipt={task.receipt} />
                <div className="text-[11px] text-slate-400 truncate flex items-center justify-between gap-2">
                  <span className="truncate">
                    门禁:{' '}
                    {task.spec.gateCommand ||
                      task.spec.requiredEvidence.join(' · ')}
                  </span>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {task.priority && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                        {task.priority}
                      </span>
                    )}
                    {(task.requeueCount ?? 0) > 0 && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300">
                        重排#{task.requeueCount}
                      </span>
                    )}
                    {mountedTaskAssetCount > 0 && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-300">
                        资产×{mountedTaskAssetCount}
                      </span>
                    )}
                    {taskInjectedExpIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          void openExperienceInspector(
                            taskInjectedExpIds,
                            `任务 ${task.taskId} 前置注入的历史防坑经验`,
                          )
                        }
                        className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 flex items-center gap-0.5"
                        title="点击查看派单前自动召回并注入 .aifc-runtime/EXPERIENCE.md 的防坑经验"
                      >
                        <BookOpen size={9} /> 防坑经验×{taskInjectedExpIds.length}
                      </button>
                    )}
                    {taskDistilledExpId && (
                      <button
                        type="button"
                        onClick={() =>
                          void openExperienceInspector(
                            [taskDistilledExpId],
                            `任务 ${task.taskId} 结项自动蒸馏防坑经验`,
                          )
                        }
                        className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-500/35 flex items-center gap-0.5"
                        title={`结项自动蒸馏经验 ID: ${taskDistilledExpId}（点击查看详情）`}
                      >
                        <Flame size={9} /> 已蒸馏经验
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 gap-2 flex-wrap">
                  <span className="text-[10px] text-slate-500 truncate">
                    依赖:{' '}
                    {task.dependsOn.length
                      ? task.dependsOn.join(', ')
                      : '无 (入口)'}
                  </span>
                  {canSpawn && (!snapshot.run.projectId || project?.status === 'active') && (
                    <button
                      disabled={unavailable}
                      onClick={() => void handleStartTask(task.taskId)}
                      className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 flex items-center gap-1 text-[11px] flex-shrink-0"
                    >
                      <Play size={10} /> 派发沙箱 Worker
                    </button>
                  )}
                  <div className="flex items-center gap-2 flex-wrap">
                    {task.receipt?.commitSha && (
                      <span
                        className="font-mono text-[10px] text-emerald-400 flex items-center gap-1"
                        title={`任务分支回执 Commit SHA: ${task.receipt.commitSha}`}
                      >
                        <CheckCircle2 size={11} /> SHA{' '}
                        {task.receipt.commitSha.slice(0, 10)}
                      </span>
                    )}
                    {task.receipt?.mergeCommitSha && (
                      <span
                        className="font-mono text-[10px] text-cyan-300 bg-cyan-500/10 border border-cyan-500/25 px-1.5 py-0.5 rounded flex items-center gap-1"
                        title={`自动合并至基线分支 Commit SHA: ${task.receipt.mergeCommitSha}`}
                      >
                        <GitMerge size={10} /> Merge{' '}
                        {task.receipt.mergeCommitSha.slice(0, 10)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="text-[11px] text-slate-500 flex items-center justify-between flex-wrap gap-2">
          <span>
            DAG 结算进度：{settledTasks}/{snapshot.tasks.length}{' '}
            个契约节点已通过门禁自证
          </span>
          <span>
            无人化闭环保护：Auto-QA 失败自动返修 · 通过自动 Merge 清零 · 员工回归零打扰让出重排
          </span>
        </div>
      </div>

      {/* Main Two-Column Body: Left Needs-You + Reactive Mailbox | Right Worktree Leases + Realtime Dispatch Logs + MEMORY.md */}
      <div className="flex-1 min-h-[32rem] grid grid-cols-12 overflow-hidden">
        {/* Left 6 cols: Needs You Gate + Reactive Wakeup Mailbox */}
        <div className="col-span-6 flex flex-col border-r border-slate-800/50 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {/* Needs You Queue */}
            {openNeedsYou.length > 0 && (
              <div className="space-y-3">
                {openNeedsYou.map((ny) => (
                  <div
                    key={ny.itemId}
                    className="rounded-2xl bg-amber-500/10 border border-amber-500/35 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-medium text-amber-300 flex items-center gap-1.5">
                        <Lock size={13} /> Needs You 决策门禁 ({ny.reason})
                        {ny.reason === 'rework_exhausted' &&
                          ' · Auto-QA 返修已达上限'}
                        {ny.reason === 'merge_conflict' &&
                          ' · 自动合并冲突 (保留现场 Worktree)'}
                      </span>
                      <span className="text-[11px] font-mono text-amber-400/80">
                        {ny.dispatchId}
                      </span>
                    </div>
                    <div className="text-sm text-white font-medium">
                      {ny.title}
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                      {ny.question}
                    </p>

                    {ny.options && ny.options.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {ny.options.map((opt) => (
                          <button
                            key={opt}
                            onClick={() =>
                              void handleReplyDecision(ny.mailId, opt)
                            }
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
                        {m.wakesRecipient
                          ? ['question', 'handoff', 'review_request'].includes(m.type)
                            ? '唤醒 · 发信派单 24h Hold'
                            : '唤醒 · 不挂起'
                          : '静默落账 (不唤醒)'}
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
                  {['question', 'handoff', 'review_request'].includes(m.type) && (
                    <form className="flex gap-2" onSubmit={e => {
                      e.preventDefault();
                      void handleReplyDecision(m.mailId);
                    }}>
                      <input
                        className="min-w-0 flex-1 rounded-lg bg-slate-950 p-2"
                        value={replyTexts[m.mailId] ?? ''}
                        onChange={e => setReplyTexts({...replyTexts, [m.mailId]: e.target.value})}
                        placeholder={m.type === 'review_request' ? '回复原信不会改变评审结果' : '回复原信以解除对应挂起'}
                      />
                      <button disabled={!replyTexts[m.mailId]?.trim()} className="text-cyan-300 disabled:opacity-50">回复</button>
                    </form>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Mailbox Composer */}
          <div className="p-4 border-t border-slate-800/60 bg-slate-950/60 space-y-2">
            <div className="grid grid-cols-2 gap-2 text-xs [&_select]:min-w-0 [&_select:last-child]:col-span-2">
              <select aria-label="发信方" value={senderId} onChange={e => setSenderId(e.target.value)}
                className="bg-slate-900 border border-slate-700/50 rounded-lg px-2 py-1 text-slate-200">
                <option value="">发信方 · 总控</option>
                {snapshot.dispatches.map(d => <option key={d.dispatchId} value={d.dispatchId}>发信 · {d.dispatchId}</option>)}
              </select>
              <select
                aria-label="收件方"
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
                aria-label="信件类型"
                value={mailType}
                onChange={(e) =>
                  setMailType(e.target.value as OrchestrationMailType)
                }
                className="bg-slate-900 border border-slate-700/50 rounded-lg px-2.5 py-1 text-xs text-slate-200"
              >
                <option value="handoff">handoff · 唤醒 + 24h Hold</option>
                <option value="status">status · 静默记录</option>
                <option value="question">question · 唤醒 + 24h Hold</option>
                <option value="review_request">review_request · 唤醒 + 24h Hold</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input
                value={mailBody}
                onChange={(e) => setMailBody(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleSendMail();
                }}
                placeholder="发送信箱指令（向 closed 状态的 Worker 发送 handoff 将原址复活其上下文）..."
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

        {/* Right 6 cols: Worktree Leases + Realtime Streaming Terminal (`dispatch.log`) + MEMORY.md */}
        <div className="col-span-6 flex flex-col overflow-hidden bg-slate-950/30">
          <div className="flex border-b border-slate-800/60 px-4 pt-3 gap-2 flex-shrink-0">
            <button
              onClick={() => setRightTab('worktrees')}
              className={`px-3 py-2 text-xs rounded-t-xl border-b-2 transition-colors flex items-center gap-1.5 ${
                rightTab === 'worktrees'
                  ? 'border-cyan-400 text-cyan-300 bg-cyan-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <GitBranch size={13} /> Worktree 租约与回执 (
              {snapshot.dispatches.length})
            </button>
            <button
              onClick={() => setRightTab('logs')}
              className={`px-3 py-2 text-xs rounded-t-xl border-b-2 transition-colors flex items-center gap-1.5 ${
                rightTab === 'logs'
                  ? 'border-emerald-400 text-emerald-300 bg-emerald-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Terminal size={13} /> 实时流式日志 ({activeLogs.length})
            </button>
            <button
              onClick={() => setRightTab('memory')}
              className={`px-3 py-2 text-xs rounded-t-xl border-b-2 transition-colors flex items-center gap-1.5 ${
                rightTab === 'memory'
                  ? 'border-violet-400 text-violet-300 bg-violet-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <BookOpen size={13} /> MEMORY.md 账本 (
              {memoryLedger?.entries.length ?? 0})
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {rightTab === 'worktrees' && (
              <>
                {snapshot.dispatches.map((d) => {
                  const relatedTask = taskById.get(d.taskId);
                  const realReceipt = relatedTask?.receipt;
                  const dispatchChunkCount =
                    logsByDispatch[d.dispatchId]?.length ?? 0;
                  const taskMaxRework =
                    relatedTask?.maxReworkAttempts ??
                    snapshot.run.maxReworkAttempts ??
                    2;
                  const taskReworkCount = relatedTask?.reworkCount ?? 0;
                  const mountedMcpList = d.mountedAssetIds?.mcpIds ?? [];
                  const mountedSkillList = d.mountedAssetIds?.skillIds ?? [];
                  const dispatchInjectedExpIds =
                    d.injectedExperienceIds ??
                    relatedTask?.injectedExperienceIds ??
                    [];
                  const dispatchDistilledExpId =
                    d.distilledExperienceId ??
                    realReceipt?.distilledExperienceId ??
                    relatedTask?.distilledExperienceId;
                  const leaseBadge =
                    WORKTREE_LEASE_BADGES[d.worktreeLease.status] ?? {
                      label: d.worktreeLease.status,
                      className:
                        'bg-slate-800 text-slate-300 border-slate-700/60',
                    };

                  return (
                    <div
                      key={d.dispatchId}
                      className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 space-y-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-white font-medium flex items-center gap-1.5 flex-wrap">
                          <Cpu size={13} className="text-cyan-400" />
                          {d.dispatchId} · {d.agentDialect}
                          <AssignmentBadge assignment={d} address={botAddress(d.assignedBotId)} />
                          {d.nodeId && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-mono">
                              @{d.nodeId}
                            </span>
                          )}
                          {d.priority && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-amber-200 font-mono">
                              {d.priority}
                            </span>
                          )}
                          {(typeof d.reworkAttempt === 'number' &&
                            d.reworkAttempt > 0) ||
                          taskReworkCount > 0 ? (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-200 border border-amber-500/35 font-mono">
                              Rework {d.reworkAttempt ?? taskReworkCount}/
                              {taskMaxRework}
                            </span>
                          ) : null}
                        </span>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => {
                              setTargetDispatchId(d.dispatchId);
                              setRightTab('logs');
                            }}
                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 font-mono text-[10px]"
                          >
                            日志 ({dispatchChunkCount})
                          </button>
                          <button
                            type="button"
                            disabled={cleaningDispatchId === d.dispatchId || relatedTask?.reviewStatus === 'pending_review'}
                            onClick={() =>
                              void handleCleanupWorktree(d.dispatchId)
                            }
                            className="px-2 py-0.5 rounded bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 text-[10px] flex items-center gap-1 disabled:opacity-50"
                            title="触发执行节点物理清理 Worktree (POST /api/orchestration/dispatches/:id/cleanup)"
                          >
                            <Trash2 size={10} />
                            {cleaningDispatchId === d.dispatchId
                              ? '清理中...'
                              : 'Cleanup Worktree'}
                          </button>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] ${
                              d.status === 'working'
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : d.status === 'waiting_reply'
                                  ? 'bg-amber-500/15 text-amber-300'
                                  : d.status === 'preempted'
                                    ? 'bg-sky-500/20 text-sky-200'
                                    : d.status === 'lost'
                                      ? 'bg-red-500/20 text-red-300'
                                      : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {d.status} · {d.liveness}
                          </span>
                        </div>
                      </div>

                      <DispatchTeam dispatch={d} task={relatedTask} refresh={loadWorkspace} />
                      <div className="bg-slate-950/70 rounded-xl p-2.5 space-y-1 font-mono text-[11px] text-slate-300 border border-slate-800/80">
                        <div>
                          任务:{' '}
                          <span className="text-slate-100">
                            {relatedTask?.title || d.taskId}
                          </span>{' '}
                          ({d.taskId})
                        </div>
                        <div>
                          分支:{' '}
                          <span className="text-cyan-300">
                            {d.worktreeLease.branchName}
                          </span>
                        </div>
                        <div>路径: {d.worktreeLease.worktreePath}</div>
                        <div>
                          宿主: {d.nodeId || d.worktreeLease.hostLabel} (
                          {d.worktreeLease.mode})
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span>租约状态:</span>
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[10px] font-sans ${leaseBadge.className}`}
                          >
                            {leaseBadge.label}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            ({d.worktreeLease.status})
                          </span>
                          {d.followUpCount > 0 &&
                            ` · 原址复活 #${d.followUpCount}`}
                        </div>
                        {(mountedMcpList.length > 0 ||
                          mountedSkillList.length > 0) && (
                          <div className="pt-1 text-violet-300 flex items-center gap-1.5 flex-wrap">
                            <Puzzle size={11} />
                            <span>.aifc-runtime 动态挂载:</span>
                            {mountedMcpList.map((id) => (
                              <span
                                key={id}
                                className="px-1.5 py-0.5 rounded bg-violet-500/15 border border-violet-500/30 text-[10px]"
                              >
                                MCP:{id}
                              </span>
                            ))}
                            {mountedSkillList.map((id) => (
                              <span
                                key={id}
                                className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-200 text-[10px]"
                              >
                                Skill:{id}
                              </span>
                            ))}
                          </div>
                        )}
                        {dispatchInjectedExpIds.length > 0 && (
                          <div className="pt-1 text-emerald-300 flex items-center gap-1.5 flex-wrap">
                            <BookOpen size={11} />
                            <span>EXPERIENCE.md 前置防坑注入:</span>
                            {dispatchInjectedExpIds.map((expId) => {
                              const exp = experiencesById[expId];
                              return (
                                <button
                                  key={expId}
                                  type="button"
                                  onClick={() =>
                                    void openExperienceInspector(
                                      [expId],
                                      `Dispatch ${d.dispatchId} 前置注入防坑经验`,
                                    )
                                  }
                                  className="px-1.5 py-0.5 rounded bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-200 text-[10px] flex items-center gap-1"
                                  title={
                                    exp
                                      ? `${exp.title}（累计命中 ${exp.hitCount} 次）`
                                      : `点击查看防坑经验 ${expId}`
                                  }
                                >
                                  <span>
                                    {exp ? `${expId} · ${exp.title}` : expId}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                        {dispatchDistilledExpId && (
                          <div className="pt-1 text-amber-300 flex items-center gap-1.5 flex-wrap">
                            <Flame size={11} />
                            <span>结项自动蒸馏经验:</span>
                            <button
                              type="button"
                              onClick={() =>
                                void openExperienceInspector(
                                  [dispatchDistilledExpId],
                                  `结项自动蒸馏防坑经验 (${dispatchDistilledExpId})`,
                                )
                              }
                              className="px-2 py-0.5 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-200 text-[10px] flex items-center gap-1"
                            >
                              <span>
                                {experiencesById[dispatchDistilledExpId]
                                  ? `${dispatchDistilledExpId} · ${experiencesById[dispatchDistilledExpId].title}`
                                  : dispatchDistilledExpId}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Real VerificationReceipt from Gateway / Execution Node */}
                      {realReceipt && (
                        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 space-y-1 text-[11px]">
                          <div className="flex items-center justify-between text-emerald-300 font-medium flex-wrap gap-2">
                            <span className="flex items-center gap-1">
                              <CheckCircle2 size={12} />
                              真实门禁回执 (VerificationReceipt)
                              {typeof realReceipt.reworkAttempt === 'number' &&
                                realReceipt.reworkAttempt > 0 && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 font-mono">
                                    返修第 {realReceipt.reworkAttempt} 轮通过
                                  </span>
                                )}
                            </span>
                            <div className="flex items-center gap-2 font-mono">
                              <span>SHA: {realReceipt.commitSha}</span>
                              {realReceipt.mergeCommitSha && (
                                <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 border border-cyan-500/30 flex items-center gap-1">
                                  <GitMerge size={10} />
                                  Merge SHA: {realReceipt.mergeCommitSha}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="text-slate-200">
                            {realReceipt.summary}
                          </div>
                          <PublishedBranch receipt={realReceipt} />
                          {realReceipt.changedFiles?.length > 0 && (
                            <div className="font-mono text-[10px] text-slate-400">
                              变更文件: {realReceipt.changedFiles.join(', ')}
                            </div>
                          )}
                        </div>
                      )}

                      {d.lastOutputSnippet && (
                        <div className="text-slate-400 text-[11px] font-mono bg-slate-950/50 rounded-lg px-2.5 py-1.5 border border-slate-800/60 break-all">
                          最新输出: {d.lastOutputSnippet}
                        </div>
                      )}

                      {/* Manual Settlement Controls */}
                      {d.status === 'working' && relatedTask?.reviewStatus !== 'pending_review' && (
                        <div className="pt-2 border-t border-slate-800/80 space-y-2">
                          <div className="text-[11px] text-slate-300 font-medium">
                            人工提交 VerificationReceipt 自证回执 (或等待执行节点自动回传)
                          </div>
                          <div className="flex gap-2">
                            <input
                              value={receiptSha}
                              onChange={(e) => setReceiptSha(e.target.value)}
                              placeholder="真实 Commit SHA"
                              className="w-36 bg-slate-950 border border-slate-700/60 rounded-lg px-2 py-1 text-xs text-white font-mono"
                            />
                            <input
                              value={receiptSummary}
                              onChange={(e) =>
                                setReceiptSummary(e.target.value)
                              }
                              placeholder="输入本次变更与门禁实测摘要"
                              className="flex-1 bg-slate-950 border border-slate-700/60 rounded-lg px-2 py-1 text-xs text-white"
                            />
                          </div>
                          <input
                            value={receiptRule}
                            onChange={(e) => setReceiptRule(e.target.value)}
                            placeholder="可选：蒸馏写入 ~/.aifuturecity/MEMORY.md 的工程防呆规则"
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
                              门禁通过 (取消勾选可触发 Auto-QA 自动返修闭环)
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
                              标记心跳失联 (lost)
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
                              标记进程退出 (exited)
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
                  );
                })}
              </>
            )}

            {rightTab === 'memory' && (
              <div className="space-y-3">
                <div className="text-xs text-slate-400">
                  由网关实时蒸馏并同步至平行目录{' '}
                  <code className="text-violet-300">
                    ~/.aifuturecity/MEMORY.md
                  </code>
                  ：
                </div>
                <pre className="bg-slate-950/90 border border-violet-500/25 rounded-2xl p-4 text-xs text-slate-200 font-mono whitespace-pre-wrap leading-relaxed">
                  {memoryLedger?.markdown || '(暂无 MEMORY.md 账本记录)'}
                </pre>
              </div>
            )}

            {rightTab === 'logs' && (
              <div className="text-xs text-slate-400">
                全屏查看下方实时流式日志终端输出（按 <code className="font-mono">seq</code>{' '}
                保序聚合 stdout / stderr）：
              </div>
            )}
          </div>

          {/* Always-Visible Docked Realtime Streaming Log Panel (`dispatch.log`) */}
          <div
            className={`border-t border-slate-800/80 bg-[#040812] flex flex-col ${
              rightTab === 'logs' ? 'h-3/4' : 'h-56'
            } flex-shrink-0`}
          >
            <div className="px-3.5 py-2 border-b border-slate-800/70 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <Terminal size={13} className="text-emerald-400" />
                <span className="text-slate-200 font-medium">
                  实时流式输出 (`dispatch.log`)
                </span>
                <select
                  value={activeLogDispatchId}
                  onChange={(e) => setTargetDispatchId(e.target.value)}
                  className="bg-slate-900 border border-slate-700/60 rounded-lg px-2 py-0.5 text-[11px] text-cyan-300 font-mono"
                >
                  {snapshot.dispatches.length === 0 && (
                    <option value="">暂无 Dispatch</option>
                  )}
                  {snapshot.dispatches.map((d) => (
                    <option key={d.dispatchId} value={d.dispatchId}>
                      {d.dispatchId} ({d.nodeId || d.agentDialect})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-slate-500">
                  {activeLogs.length} chunks
                </span>
                {activeLogDispatchId && activeLogs.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setLogsByDispatch((prev) => ({
                        ...prev,
                        [activeLogDispatchId]: [],
                      }))
                    }
                    className="text-[10px] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                  >
                    清空
                  </button>
                )}
              </div>
            </div>

            <div
              ref={logScrollRef}
              className="flex-1 overflow-y-auto p-3 font-mono text-[11px] leading-relaxed space-y-0.5"
            >
              {activeLogs.length === 0 ? (
                <div className="text-slate-500">
                  {activeLogDispatchId
                    ? `等待 ${activeLogDispatchId} 的实时 stdout/stderr 流式事件...`
                    : '派发任务至在线执行节点后，此处将实时流式输出终端日志。'}
                </div>
              ) : (
                activeLogs.map((entry) => (
                  <div
                    key={`${entry.dispatchId}-${entry.seq}-${entry.ts}`}
                    className={`whitespace-pre-wrap break-all ${
                      entry.stream === 'stderr'
                        ? 'text-amber-300'
                        : 'text-slate-200'
                    }`}
                  >
                    <span className="text-slate-600 select-none mr-2">
                      [{entry.stream}#{entry.seq}]
                    </span>
                    {entry.chunk}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Auto-Plan Modal (`POST /api/orchestration/runs/:runId/plan`) */}
      {showPlanModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowPlanModal(false)}
        >
          <div
            className="bg-[#0a1020] border border-cyan-500/35 rounded-2xl w-full max-w-xl p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-white font-medium text-sm">
                <Sparkles size={16} className="text-cyan-400" />
                一键自动拆单 (Planner · `POST /api/orchestration/runs/
                {snapshot.run.runId}/plan`)
              </div>
              <button
                type="button"
                onClick={() => setShowPlanModal(false)}
                className="text-slate-500 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={(e) => void handlePlanRun(e)} className="space-y-3.5 text-xs">
              <div>
                <label className="text-slate-400 mb-1 block">
                  自然语言研发目标 (`goal`) *
                </label>
                <textarea
                  value={planGoal}
                  onChange={(e) => setPlanGoal(e.target.value)}
                  rows={3}
                  placeholder="例如：为订单模块补充导出 CSV 接口并通过类型检查与单测门禁"
                  className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 outline-none focus:border-cyan-500/50"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 mb-1 block">
                    {project ? '项目仓库 · ' + project.name : '目标仓库路径 (repoRoot) *'}
                  </label>
                  <input
                    readOnly={!!project}
                    value={project?.repoUrl ?? planRepoRoot}
                    onChange={(e) => setPlanRepoRoot(e.target.value)}
                    placeholder="/abs/path/to/repository"
                    className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono outline-none focus:border-cyan-500/50"
                  />
                </div>
                <div>
                  <label className="text-slate-400 mb-1 block">
                    基线分支 (`baseRef`)
                  </label>
                  <input
                    value={planBaseRef}
                    onChange={(e) => setPlanBaseRef(e.target.value)}
                    placeholder="main"
                    className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono outline-none focus:border-cyan-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 mb-1 block">
                  默认准出门禁命令 (`defaultGateCommand`)
                </label>
                <input
                  value={planGateCommand}
                  onChange={(e) => setPlanGateCommand(e.target.value)}
                  placeholder="pnpm typecheck && pnpm build"
                  className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono outline-none focus:border-cyan-500/50"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={planAutoRework}
                    onChange={(e) => setPlanAutoRework(e.target.checked)}
                  />
                  <span>开启 Auto-QA 失败自动返修 (`autoRework`)</span>
                </label>

                <div className="flex items-center gap-2">
                  <span className="text-slate-400">最大返修次数 (`maxReworkAttempts`):</span>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    disabled={!planAutoRework}
                    value={planMaxReworkAttempts}
                    onChange={(e) =>
                      setPlanMaxReworkAttempts(
                        Math.max(0, parseInt(e.target.value, 10) || 0),
                      )
                    }
                    className="w-16 bg-[#060b18] border border-slate-800 rounded-lg px-2 py-1 text-slate-100 font-mono disabled:opacity-40"
                  />
                </div>

                <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!!project && !project.allowAutoMerge}
                    checked={planAutoMerge}
                    onChange={(e) => setPlanAutoMerge(e.target.checked)}
                  />
                  <span>门禁及所需 QA 评审通过后自动合并 (`autoMerge`)</span>
                </label>
                {project && (
                  <label className="flex items-center gap-2 text-cyan-300">
                    <input type="checkbox" checked={publishBranch} onChange={e => setPublishBranch(e.target.checked)} />
                    自动推送特性分支（{project.publishPrBranchPrefix}…）并生成 PR 草稿
                  </label>
                )}

                <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={planAutoSchedule}
                    onChange={(e) => setPlanAutoSchedule(e.target.checked)}
                  />
                  <span>自动送入闲时调度器 (`autoSchedule`)</span>
                </label>
              </div>

              {totalSelectedAssets > 0 && (
                <div className="text-[11px] text-violet-300 bg-violet-500/10 border border-violet-500/25 rounded-xl px-3 py-2">
                  将同步继承当前已勾选的 {selectedMcpIds.length} 个 MCP 与{' '}
                  {selectedSkillIds.length} 个 Skill 作为拆单任务默认挂载资产。
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPlanModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800/70 text-slate-300 hover:text-white"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={planning}
                  className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-medium disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Sparkles size={13} />
                  {planning ? '正在规划拆单...' : '生成 DAG 任务图'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Injected / Distilled Anti-Pitfall Experience Inspector Modal */}
      {inspectModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setInspectModal(null)}
        >
          <div
            className="bg-[#0a1020] border border-emerald-500/35 rounded-2xl w-full max-w-2xl p-6 shadow-2xl space-y-4 max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-white font-medium text-sm">
                <BookOpen size={16} className="text-emerald-400" />
                <span>{inspectModal.heading}</span>
              </div>
              <button
                type="button"
                onClick={() => setInspectModal(null)}
                className="text-slate-500 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {inspectModal.ids.map((id) => {
                const entry = experiencesById[id];
                return (
                  <div
                    key={id}
                    className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-800 text-cyan-300">
                          {id}
                        </span>
                        {entry?.reworkRecovered && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-500/35 flex items-center gap-1">
                            <Flame size={10} /> 返修收敛案例
                          </span>
                        )}
                        {entry && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                            累计命中 {entry.hitCount} 次
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setInspectModal(null);
                          navigate(`/insights?expId=${encodeURIComponent(id)}`);
                        }}
                        className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1 text-[11px]"
                      >
                        在经验知识库中打开 <ExternalLink size={11} />
                      </button>
                    </div>

                    {entry ? (
                      <>
                        <div className="text-sm text-white font-medium">
                          {entry.title}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div className="rounded-lg bg-red-500/5 border border-red-500/20 p-2.5 space-y-1">
                            <div className="text-[10px] text-red-300 font-medium">
                              问题根因 (rootCause)
                            </div>
                            <div className="text-slate-200 whitespace-pre-wrap leading-relaxed">
                              {entry.rootCause}
                            </div>
                          </div>
                          <div className="rounded-lg bg-emerald-500/5 border border-emerald-500/20 p-2.5 space-y-1">
                            <div className="text-[10px] text-emerald-300 font-medium">
                              标准解法 (solution)
                            </div>
                            <div className="text-slate-200 whitespace-pre-wrap leading-relaxed">
                              {entry.solution}
                            </div>
                          </div>
                        </div>
                        {entry.pitfalls?.length > 0 && (
                          <div className="rounded-lg bg-amber-500/5 border border-amber-500/20 p-2.5 space-y-1">
                            <div className="text-[10px] text-amber-300 font-medium">
                              防坑注意事项 (pitfalls)
                            </div>
                            <ul className="list-disc list-inside text-slate-200 space-y-0.5">
                              {entry.pitfalls.map((p, idx) => (
                                <li key={idx}>{p}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="text-slate-400">
                        正在从网关 `/api/experiences/{id}` 加载经验详情，或该条目已被归档删除。
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { ApiError, apiFetch } from './client';
import type { DetectedAgentInfo, GitProviderKind } from './projects';
import { wsHub } from './ws-hub';
import type { MountedAssetIds } from './assets';

export type { MountedAssetIds };

export type AgentDialectId =
  | 'openclaw'
  | 'claude-code'
  | 'codex'
  | 'gemini'
  | 'deepseek-harness';

export type AgentEffortLevel = 'low' | 'medium' | 'high' | 'xhigh';
export type DispatchPriority = 'idle' | 'normal' | 'urgent';
export type WorktreeIsolationMode = 'current' | 'new-child' | 'new-top-level';
export type HostPlacementTarget = 'local' | 'paired-server' | 'ephemeral-vm';
export type WorktreeLeaseStatus =
  | 'active'
  | 'merged_cleaned'
  | 'cleaned_unmerged'
  | 'abandoned_cleaned';

export const WORKTREE_LEASE_STATUSES: readonly WorktreeLeaseStatus[] = [
  'active',
  'merged_cleaned',
  'cleaned_unmerged',
  'abandoned_cleaned',
] as const;

// --- P0 & P1 Node Bridge & Execution Node Contracts (`@aifc/protocol/node-bridge`) ---

export type NodeHostType =
  | 'aifc-node'
  | 'openclaw'
  | 'local-cli'
  | 'cloud-runner';

export type SandboxBackend =
  | 'bubblewrap'
  | 'seatbelt'
  | 'docker'
  | 'ephemeral-vm'
  | 'process-guarded';

export type NodeActiveStatus = 'idle' | 'busy' | 'draining';
export type NodeStatus = NodeActiveStatus | 'offline';

export type NodeAvailability =
  | 'idle_ready'
  | 'user_active_busy'
  | 'slot_full'
  | 'outside_window'
  | 'draining'
  | 'offline';

export const NODE_AVAILABILITIES: readonly NodeAvailability[] = [
  'idle_ready',
  'user_active_busy',
  'slot_full',
  'outside_window',
  'draining',
  'offline',
] as const;

export interface NodeIdleTelemetry {
  /** OS HID (keyboard/mouse/trackpad) idle duration in seconds. */
  hidIdleSec: number;
  /** 1-minute system load average. */
  cpuLoad1m: number;
  /** Free/available system memory percentage (0-100). */
  memoryFreePct: number;
  /** Whether a human user is currently active at the workstation. */
  userActive: boolean;
  /** Whether current local time falls within the node's allowed background execution window. */
  inAllowedWindow: boolean;
  /** Cumulative count of background tasks yielded/preempted due to user return. */
  preemptCount?: number;
}

export interface NodeCapabilities {
  supportsEphemeralMirror?: boolean;
  detectedAgents?: DetectedAgentInfo[];
  os?: string;
  arch?: string;
  dialects: AgentDialectId[];
  supportsWorktree: boolean;
  sandboxBackends: SandboxBackend[];
  maxConcurrentSlots: number;
}

export interface NodeSummary {
  nodeId: string;
  tenantId: string;
  hostType: NodeHostType;
  hostname: string;
  credentialRevoked?: boolean;
  os?: string;
  arch?: string;
  status: NodeStatus;
  availability?: NodeAvailability;
  telemetry?: NodeIdleTelemetry;
  activeSlots: number;
  maxSlots: number;
  capabilities: NodeCapabilities;
  repoRoots: string[];
  lastHeartbeatAt: number;
  connected?: boolean;
  updatedAt?: number;
}

export interface ListNodesResponse {
  ok: true;
  nodes: NodeSummary[];
}

export type DispatchLogStream = 'stdout' | 'stderr';

export interface DispatchLogEventData {
  dispatchId: string;
  runId: string;
  taskId?: string;
  nodeId?: string;
  stream: DispatchLogStream;
  chunk: string;
  seq: number;
  ts: number;
}

export interface OrchestrationPreemptedEventData {
  runId: string;
  taskId: string;
  dispatchId: string;
  nodeId: string;
  hidIdleSec: number;
  requeueCount?: number;
  reason: string;
}

export interface OrchestrationReworkTriggeredEventData {
  runId: string;
  taskId: string;
  previousDispatchId?: string;
  reworkCount: number;
  maxReworkAttempts: number;
  gateCommand?: string;
  exitCode?: number;
  summary?: string;
  reason: string;
}

// --- Orchestration Runtime Types ---

export type WorktreeLease = {
  leaseId: string;
  mode: WorktreeIsolationMode;
  branchName: string;
  worktreePath: string;
  baseRef: string;
  hostPlacement: HostPlacementTarget;
  hostLabel: string;
  status: WorktreeLeaseStatus;
  createdAt: number;
  cleanedAt?: number;
};

export type TaskSpec = {
  target: string;
  constraints: string[];
  editablePaths: string[];
  requiredEvidence: string[];
  deliverable: string;
  gateCommand?: string;
};

export type OrchestrationTaskStatus =
  | 'pending'
  | 'ready'
  | 'dispatched'
  | 'needs_you'
  | 'settled'
  | 'failed';

export type VerificationReceipt = {
  commitSha: string;
  changedFiles: string[];
  gateCommand: string;
  gatePassed: boolean;
  backgroundVerification?: string;
  openBlockers: string[];
  summary: string;
  memoryRuleExtracted?: string;
  merged?: boolean;
  mergeCommitSha?: string;
  publishedBranch?: string;
  prTitle?: string;
  prBody?: string;
  prUrl?: string;
  prNumber?: number;
  prProvider?: GitProviderKind;
  prState?: 'opened' | 'draft_only' | 'failed';
  prError?: string;
  reworkAttempt?: number;
  distilledExperienceId?: string;
  verifiedAt: number;
};

export type BotAssignment = {
  assignedBotId?: string;
  assignedBotAddress?: string;
  routedViaFailover?: boolean;
};

export type OrchestrationTask = BotAssignment & {
  pendingWipArtifactId?: string;
  parentTaskId?: string;
  spawnedByDispatchId?: string;
  nestedDepth?: number;
  reviewStatus?: TaskReviewStatus;
  reviewerBotId?: string;
  reviewerBotAddress?: string;
  reviewerDispatchId?: string;
  reviewFeedback?: string;
  taskId: string;
  runId: string;
  title: string;
  dependsOn: string[];
  spec: TaskSpec;
  preferredDialect: AgentDialectId;
  worktreeMode: WorktreeIsolationMode;
  status: OrchestrationTaskStatus;
  activeDispatchId?: string;
  receipt?: VerificationReceipt;
  reworkCount?: number;
  maxReworkAttempts?: number;
  autoMerge?: boolean;
  autoSchedule?: boolean;
  mountedAssetIds?: MountedAssetIds;
  injectedExperienceIds?: string[];
  distilledExperienceId?: string;
  disableExperienceInjection?: boolean;
  requeueCount?: number;
  priority?: DispatchPriority;
  createdAt: number;
  updatedAt: number;
};

export type WorkerDispatchStatus =
  | 'working'
  | 'waiting_reply'
  | 'closed'
  | 'exited'
  | 'lost'
  | 'preempted';

export type WorkerLivenessState =
  | 'verified_alive'
  | 'confirmed_exited'
  | 'unverifiable';

export type WorkerDispatch = BotAssignment & {
  parentDispatchId?: string;
  nestedDepth?: number;
  capabilityManifest?: EffectiveCapabilityManifest;
  dispatchId: string;
  runId: string;
  taskId: string;
  assistantId: string;
  nodeId?: string;
  command?: string;
  repoRoot?: string;
  gateCommand?: string;
  runtimeMode?: 'real' | 'simulated';
  agentDialect: AgentDialectId;
  effort: AgentEffortLevel;
  priority?: DispatchPriority;
  mountedAssetIds?: MountedAssetIds;
  injectedExperienceIds?: string[];
  distilledExperienceId?: string;
  disableExperienceInjection?: boolean;
  reworkAttempt?: number;
  worktreeLease: WorktreeLease;
  status: WorkerDispatchStatus;
  liveness: WorkerLivenessState;
  holdMailId?: string;
  holdExpiresAt?: number;
  keepOpen: boolean;
  followUpCount: number;
  lastOutputSnippet?: string;
  startedAt: number;
  updatedAt: number;
};

export type OrchestrationMailType =
  | 'status'
  | 'question'
  | 'reply'
  | 'handoff'
  | 'escalation'
  | 'worker_done'
  | 'review_request'
  | 'review_verdict';

export type OrchestrationMail = {
  mailId: string;
  runId: string;
  taskId?: string;
  dispatchId?: string;
  from: string;
  to: string;
  type: OrchestrationMailType;
  subject: string;
  body: string;
  wakesRecipient: boolean;
  replyToMailId?: string;
  stopReason?: 'exited' | 'lost' | 'gate_failed' | 'policy_blocked';
  createdAt: number;
};

export type NeedsYouReason =
  | 'decision_question'
  | 'policy_gate'
  | 'worker_exited'
  | 'liveness_unverifiable'
  | 'gate_failed'
  | 'rework_exhausted'
  | 'merge_conflict';

export type NeedsYouItem = {
  itemId: string;
  runId: string;
  taskId: string;
  dispatchId: string;
  mailId: string;
  reason: NeedsYouReason;
  title: string;
  question: string;
  options?: string[];
  retryAllowed: boolean;
  status: 'open' | 'resolved';
  resolution?: string;
  createdAt: number;
  resolvedAt?: number;
};

type RunProjectOptions = {
  projectId?: string;
  projectName?: string;
  repoUrl?: string;
  publishBranch?: boolean;
};

export type OrchestrationRun = RunProjectOptions & {
  runId: string;
  workspaceId: string;
  tenantId?: string;
  title: string;
  goal: string;
  repository: string;
  baseBranch: string;
  status: 'active' | 'needs_you' | 'completed' | 'failed';
  runtimeMode?: 'real' | 'simulated';
  reworkCount?: number;
  maxReworkAttempts?: number;
  autoMerge?: boolean;
  autoSchedule?: boolean;
  priority?: DispatchPriority;
  mountedAssetIds?: MountedAssetIds;
  disableExperienceInjection?: boolean;
  createdAt: number;
  updatedAt: number;
};

export type OrchestrationRunSnapshot = {
  run: OrchestrationRun;
  tasks: OrchestrationTask[];
  dispatches: WorkerDispatch[];
  mailbox: OrchestrationMail[];
  needsYou: NeedsYouItem[];
};

export type OrchestrationPlanRequest = RunProjectOptions & (
  | { projectId: string; repoRoot?: string; baseRef?: string }
  | { projectId?: never; repoRoot: string; baseRef: string }
) & {
  goal: string;
  defaultGateCommand?: string;
  autoRework?: boolean;
  maxReworkAttempts?: number;
  autoMerge?: boolean;
  autoSchedule?: boolean;
  priority?: DispatchPriority;
  mountedAssetIds?: MountedAssetIds;
  disableExperienceInjection?: boolean;
};

export type OrchestrationPlanResponse = {
  ok: true;
  runId: string;
  plannerSource: 'llm' | 'builtin-lifecycle';
  plannedTasks: OrchestrationTask[];
  snapshot: OrchestrationRunSnapshot;
};

export interface SchedulerTickMatchItem {
  runId: string;
  taskId: string;
  dispatchId: string;
  nodeId: string;
  score: number;
}

export interface SchedulerTickResponse {
  ok: true;
  trigger: 'manual' | 'timer' | 'event';
  evaluatedTasks: number;
  onlineNodes: number;
  matched: SchedulerTickMatchItem[];
}

export type MemoryLedgerPayload = {
  assistantId: string;
  entries: Array<{
    id: string;
    runId?: string;
    summary: string;
    ruleExtracted?: string;
    commitSha?: string;
    createdAt: number;
  }>;
  markdown: string;
};

export async function fetchExecutionNodes(query?: {
  tenantId?: string;
  status?: NodeStatus;
  availability?: NodeAvailability;
}): Promise<NodeSummary[]> {
  const params = new URLSearchParams();
  if (query?.tenantId) params.set('tenantId', query.tenantId);
  if (query?.status) params.set('status', query.status);
  if (query?.availability) params.set('availability', query.availability);
  const qs = params.toString() ? `?${params.toString()}` : '';
  const data = await apiFetch<ListNodesResponse>(`/api/nodes${qs}`, {
    cache: 'no-store',
  });
  if (!Array.isArray(data?.nodes)) throw new Error('网关节点列表格式错误');
  return data.nodes;
}

export async function fetchOrchestrationRuns(
  workspaceId?: string,
  projectId?: string,
): Promise<OrchestrationRunSnapshot[]> {
  const query = new URLSearchParams();
  if (workspaceId) query.set('workspaceId', workspaceId);
  if (projectId) query.set('projectId', projectId);
  const qs = query.size ? '?' + query : '';
  const data = await apiFetch<{ runs: OrchestrationRunSnapshot[] }>(
    `/api/orchestration/runs${qs}`,
  );
  return data.runs;
}

export const listOrchestrationRuns = fetchOrchestrationRuns;

export async function fetchOrchestrationRun(
  runId: string,
): Promise<OrchestrationRunSnapshot> {
  return apiFetch<OrchestrationRunSnapshot>(
    `/api/orchestration/runs/${encodeURIComponent(runId)}`,
  );
}

export async function createOrchestrationRun(input: RunProjectOptions & {
  tasks?: Array<Pick<BotAssignment, 'assignedBotId' | 'assignedBotAddress'> & {
    key?: string;
    title: string;
    dependsOnKeys?: string[];
    preferredDialect?: AgentDialectId;
    worktreeMode?: WorktreeIsolationMode;
    priority?: DispatchPriority;
    maxReworkAttempts?: number;
    autoMerge?: boolean;
    autoSchedule?: boolean;
    mountedAssetIds?: MountedAssetIds;
    disableExperienceInjection?: boolean;
    spec?: Partial<TaskSpec>;
  }>;
  title: string;
  goal?: string;
  repository?: string;
  baseBranch?: string;
  maxReworkAttempts?: number;
  autoMerge?: boolean;
  autoSchedule?: boolean;
  priority?: DispatchPriority;
  mountedAssetIds?: MountedAssetIds;
  disableExperienceInjection?: boolean;
}): Promise<OrchestrationRunSnapshot> {
  return apiFetch<OrchestrationRunSnapshot>('/api/orchestration/runs', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function planOrchestrationRun(
  runId: string,
  input: OrchestrationPlanRequest,
): Promise<OrchestrationPlanResponse> {
  return apiFetch<OrchestrationPlanResponse>(
    `/api/orchestration/runs/${encodeURIComponent(runId)}/plan`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
}

export async function triggerSchedulerTick(input?: {
  runId?: string;
  includeManualReady?: boolean;
  excludeNodeIds?: string[];
}): Promise<SchedulerTickResponse> {
  return apiFetch<SchedulerTickResponse>('/api/orchestration/scheduler/tick', {
    method: 'POST',
    body: JSON.stringify(input ?? {}),
  });
}

export async function startWorkerDispatch(
  runId: string,
  input: BotAssignment & {
    taskId: string;
    nodeId?: string;
    command?: string;
    repoRoot?: string;
    gateCommand?: string;
    agentDialect?: AgentDialectId;
    effort?: AgentEffortLevel;
    priority?: DispatchPriority;
    mountedAssetIds?: MountedAssetIds;
    disableExperienceInjection?: boolean;
    worktreeMode?: WorktreeIsolationMode;
    hostPlacement?: HostPlacementTarget;
    keepOpen?: boolean;
  },
): Promise<{ dispatch: WorkerDispatch; snapshot: OrchestrationRunSnapshot }> {
  return apiFetch(`/api/orchestration/runs/${encodeURIComponent(runId)}/dispatches`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function cleanupWorkerDispatch(
  dispatchId: string,
  force = false,
): Promise<{
  cleaned: boolean;
  dispatch: WorkerDispatch;
  snapshot: OrchestrationRunSnapshot;
}> {
  return apiFetch(
    `/api/orchestration/dispatches/${encodeURIComponent(dispatchId)}/cleanup`,
    {
      method: 'POST',
      body: JSON.stringify({ force }),
    },
  );
}

export async function replyToOrchestrationMail(
  mailId: string,
  body: string,
): Promise<{ mail: OrchestrationMail; snapshot: OrchestrationRunSnapshot }> {
  return apiFetch(`/api/orchestration/mail/${encodeURIComponent(mailId)}/reply`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  });
}

export async function sendOrchestrationMail(input: {
  runId: string;
  dispatchId?: string;
  from?: string;
  to?: string;
  type: OrchestrationMailType;
  subject?: string;
  body: string;
  replyToMailId?: string;
}): Promise<{ ok: true; mail: OrchestrationMail; snapshot: OrchestrationRunSnapshot }> {
  const { runId, ...mail } = input;
  try {
    return await apiFetch(`/api/orchestration/runs/${encodeURIComponent(runId)}/mail`, {
      method: 'POST',
      body: JSON.stringify(mail),
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 409 && error.code === 'HOLD_ACTIVE_REPLY_REQUIRED') {
      throw new ApiError(error.status, error.code, '目标正处于 24h 问题挂起等待中，请直接点击回复该问题而非发送普通状态', error.details);
    }
    throw error;
  }
}

export async function completeWorkerDispatch(
  dispatchId: string,
  input: {
    commitSha: string;
    gateCommand: string;
    gatePassed: boolean;
    summary: string;
    memoryRuleExtracted?: string;
    changedFiles?: string[];
  },
): Promise<OrchestrationRunSnapshot> {
  return apiFetch(
    `/api/orchestration/dispatches/${encodeURIComponent(dispatchId)}/done`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
}

export async function escalateWorkerDispatch(
  dispatchId: string,
  input: {
    stopReason: 'exited' | 'lost' | 'policy_blocked';
    detail: string;
  },
): Promise<OrchestrationRunSnapshot> {
  return apiFetch(
    `/api/orchestration/dispatches/${encodeURIComponent(dispatchId)}/escalate`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
}

export async function retryWorkerDispatch(
  dispatchId: string,
  forceAfterHumanLivenessConfirm = false,
  options?: { nodeId?: string; command?: string; repoRoot?: string },
): Promise<{ dispatch: WorkerDispatch; snapshot: OrchestrationRunSnapshot }> {
  return apiFetch(
    `/api/orchestration/dispatches/${encodeURIComponent(dispatchId)}/retry`,
    {
      method: 'POST',
      body: JSON.stringify({
        forceAfterHumanLivenessConfirm,
        ...(options ?? {}),
      }),
    },
  );
}

export async function fetchMemoryLedger(
  assistantId = 'local-openclaw-001',
): Promise<MemoryLedgerPayload> {
  return apiFetch<MemoryLedgerPayload>(
    `/api/orchestration/memory?assistantId=${encodeURIComponent(assistantId)}`,
  );
}

/**
 * 复用全局单一 `wsHub` 订阅编排唤醒与状态更新事件（零重复连接、带指数退避重连与 30s 心跳）
 */
export function subscribeOrchestrationEvents(
  onWakeupOrUpdate: (eventName: string, payload: unknown) => void,
): () => void {
  const unsubUpdated = wsHub.subscribe('orchestration.updated', (payload) => {
    onWakeupOrUpdate('orchestration.updated', payload);
  });
  const unsubWakeup = wsHub.subscribe('orchestration.wakeup', (payload) => {
    onWakeupOrUpdate('orchestration.wakeup', payload);
  });
  return () => {
    unsubUpdated();
    unsubWakeup();
  };
}

/**
 * 订阅 Auto-QA 失败自动返修事件 `orchestration.rework_triggered`
 */
export function subscribeOrchestrationRework(
  onRework: (data: OrchestrationReworkTriggeredEventData) => void,
): () => void {
  return wsHub.subscribe<OrchestrationReworkTriggeredEventData>(
    'orchestration.rework_triggered',
    (payload) => {
      if (payload && typeof payload.runId === 'string') {
        onRework(payload);
      }
    },
  );
}

/**
 * 订阅节点用户回归抢占让出事件 `orchestration.preempted`
 */
export function subscribeOrchestrationPreempted(
  onPreempted: (data: OrchestrationPreemptedEventData) => void,
): () => void {
  return wsHub.subscribe<OrchestrationPreemptedEventData>(
    'orchestration.preempted',
    (payload) => {
      if (payload && typeof payload.nodeId === 'string') {
        onPreempted(payload);
      }
    },
  );
}

/**
 * 订阅宿主机实时 `dispatch.log` 流式输出帧
 */
export function subscribeDispatchLogs(
  onLog: (log: DispatchLogEventData) => void,
): () => void {
  return wsHub.subscribe<DispatchLogEventData>('dispatch.log', (payload) => {
    if (payload && typeof payload.dispatchId === 'string') {
      onLog(payload);
    }
  });
}

/**
 * 订阅宿主机在线状态、闲忙遥测与槽位实时变更 `node.updated`
 */
export function subscribeNodeUpdates(
  onNodeUpdated: (node: NodeSummary) => void,
): () => void {
  return wsHub.subscribe<{ node?: NodeSummary }>('node.updated', (payload) => {
    if (payload?.node && typeof payload.node.nodeId === 'string') {
      onNodeUpdated(payload.node);
    }
  });
}

export type QueueFilter = 'all' | Exclude<OrchestrationTaskStatus, 'pending'>;

export interface OrchestrationQueue {
  ok: true;
  items: Array<Pick<OrchestrationTask, 'taskId' | 'runId' | 'title' | 'status' | 'updatedAt'> & {
    runTitle: string;
    autoMerge: boolean;
    dependsOn: string[];
    activeDispatchId: string | null;
    priority: DispatchPriority;
    reworkCount: number;
    maxReworkAttempts: number;
    nodeId: string | null;
  }>;
  stats: Record<'total' | 'ready' | 'dispatched' | 'needsYou' | 'settled' | 'failed', number>;
  availableIdleNodes: number;
}

export async function fetchOrchestrationQueue(params: {
  status?: QueueFilter;
  limit?: number;
  offset?: number;
} = {}): Promise<OrchestrationQueue> {
  const query = new URLSearchParams();
  if (params.status) query.set('status', params.status);
  if (params.limit !== undefined) query.set('limit', String(params.limit));
  if (params.offset !== undefined) query.set('offset', String(params.offset));
  const data = await apiFetch<OrchestrationQueue>('/api/orchestration/queue' + (query.size ? '?' + query : ''), {
    cache: 'no-store',
  });
  if (!Array.isArray(data?.items) || !data.stats) throw new Error('编排队列响应格式错误');
  return data;
}

export const NESTED_SUBAGENT_MAX_DEPTH = 2 as const;
export interface SubAgentSpawnInput {
  parentDispatchId: string;
  runId?: string;
  title: string;
  target?: string;
  editablePaths?: string[];
  assignedBotAddress?: string;
  dialect?: AgentDialectId;
  command?: string;
  gateCommand?: string;
  worktreeMode?: WorktreeIsolationMode;
  mountedAssetIds?: MountedAssetIds;
  autoDispatch?: boolean;
}

export interface SubAgentSpawnResponse {
  ok: true;
  runId: string;
  parentTaskId: string;
  nestedDepth: number;
  task: OrchestrationTask;
  dispatch?: WorkerDispatch;
}
const reviewVerdicts = ['approved', 'changes_requested'] as const;
const reviewStatuses = ['not_required', 'pending_review', ...reviewVerdicts] as const;
export type ReviewVerdictValue = (typeof reviewVerdicts)[number];
export type TaskReviewStatus = (typeof reviewStatuses)[number];
export interface SubmitReviewVerdictInput {
  reviewerBotId?: string;
  reviewerDispatchId?: string;
  verdict: ReviewVerdictValue;
  summary: string;
  blockingIssues?: string[];
}

export interface SubmitReviewVerdictResponse {
  ok: true;
  task: OrchestrationTask;
  reworkTriggered: boolean;
  reworkDispatch?: WorkerDispatch;
}

const capabilityLayers = [
  'platform_baseline',
  'project_space',
  'expert_bot',
  'task_override',
] as const;
export type CapabilityLayerSource = (typeof capabilityLayers)[number];
export interface LayeredCapabilityItem {
  id: string;
  kind: 'mcp' | 'skill';
  name: string;
  version: string;
  layer: CapabilityLayerSource;
  requiresApproval?: boolean;
}

export interface EffectiveCapabilityManifest {
  items: LayeredCapabilityItem[];
  mcpIds: string[];
  skillIds: string[];
  resolvedAt: number;
}

export interface ToolApprovalRequestInput {
  toolName: string;
  argumentsSummary?: string;
  reason: string;
}

export interface ToolApprovalRequestResponse {
  ok: true;
  itemId: string;
  status: 'pending' | 'approved' | 'rejected';
}

export function spawnSubAgent(input: SubAgentSpawnInput) {
  return apiFetch<SubAgentSpawnResponse>('/api/orchestration/subagents/spawn', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function submitTaskReviewVerdict(taskId: string, input: SubmitReviewVerdictInput) {
  return apiFetch<SubmitReviewVerdictResponse>(
    `/api/orchestration/tasks/${encodeURIComponent(taskId)}/review-verdict`,
    { method: 'POST', body: JSON.stringify(input) },
  );
}

export function requestDispatchToolApproval(dispatchId: string, input: ToolApprovalRequestInput) {
  return apiFetch<ToolApprovalRequestResponse>(
    `/api/orchestration/dispatches/${encodeURIComponent(dispatchId)}/tool-approval`,
    { method: 'POST', body: JSON.stringify(input) },
  );
}

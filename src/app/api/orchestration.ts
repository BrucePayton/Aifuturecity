import { apiFetch } from './client';
import { wsHub } from './ws-hub';

export type AgentDialectId =
  | 'openclaw'
  | 'claude-code'
  | 'codex'
  | 'gemini'
  | 'deepseek-harness';

export type AgentEffortLevel = 'low' | 'medium' | 'high' | 'xhigh';
export type WorktreeIsolationMode = 'current' | 'new-child' | 'new-top-level';
export type HostPlacementTarget = 'local' | 'paired-server' | 'ephemeral-vm';
export type WorktreeLeaseStatus = 'active' | 'merged_cleaned' | 'abandoned_cleaned';

// --- P0 Node Bridge & Execution Node Contracts (`@aifc/protocol/node-bridge`) ---

export type NodeHostType = 'orca' | 'openclaw' | 'local-cli' | 'cloud-runner';
export type SandboxBackend =
  | 'seatbelt'
  | 'docker'
  | 'ephemeral-vm'
  | 'process-guarded';
export type NodeActiveStatus = 'idle' | 'busy' | 'draining';
export type NodeStatus = NodeActiveStatus | 'offline';

export interface NodeCapabilities {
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
  status: NodeStatus;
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
  verifiedAt: number;
};

export type OrchestrationTask = {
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
  createdAt: number;
  updatedAt: number;
};

export type WorkerDispatchStatus =
  | 'working'
  | 'waiting_reply'
  | 'closed'
  | 'exited'
  | 'lost';

export type WorkerLivenessState =
  | 'verified_alive'
  | 'confirmed_exited'
  | 'unverifiable';

export type WorkerDispatch = {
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
  | 'worker_done';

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

export type NeedsYouItem = {
  itemId: string;
  runId: string;
  taskId: string;
  dispatchId: string;
  mailId: string;
  reason:
    | 'decision_question'
    | 'policy_gate'
    | 'worker_exited'
    | 'liveness_unverifiable'
    | 'gate_failed';
  title: string;
  question: string;
  options?: string[];
  retryAllowed: boolean;
  status: 'open' | 'resolved';
  resolution?: string;
  createdAt: number;
  resolvedAt?: number;
};

export type OrchestrationRun = {
  runId: string;
  workspaceId: string;
  tenantId?: string;
  title: string;
  goal: string;
  repository: string;
  baseBranch: string;
  status: 'active' | 'needs_you' | 'completed' | 'failed';
  runtimeMode?: 'real' | 'simulated';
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
}): Promise<NodeSummary[]> {
  const params = new URLSearchParams();
  if (query?.tenantId) params.set('tenantId', query.tenantId);
  if (query?.status) params.set('status', query.status);
  const qs = params.toString() ? `?${params.toString()}` : '';
  const data = await apiFetch<ListNodesResponse>(`/api/nodes${qs}`, {
    cache: 'no-store',
  });
  return Array.isArray(data?.nodes) ? data.nodes : [];
}

export async function fetchOrchestrationRuns(
  workspaceId?: string,
): Promise<OrchestrationRunSnapshot[]> {
  const qs = workspaceId ? `?workspaceId=${encodeURIComponent(workspaceId)}` : '';
  const data = await apiFetch<{ runs: OrchestrationRunSnapshot[] }>(
    `/api/orchestration/runs${qs}`,
  );
  return data.runs;
}

export async function fetchOrchestrationRun(
  runId: string,
): Promise<OrchestrationRunSnapshot> {
  return apiFetch<OrchestrationRunSnapshot>(
    `/api/orchestration/runs/${encodeURIComponent(runId)}`,
  );
}

export async function createOrchestrationRun(input: {
  title: string;
  goal: string;
  repository?: string;
  baseBranch?: string;
}): Promise<OrchestrationRunSnapshot> {
  return apiFetch<OrchestrationRunSnapshot>('/api/orchestration/runs', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function startWorkerDispatch(
  runId: string,
  input: {
    taskId: string;
    nodeId?: string;
    command?: string;
    repoRoot?: string;
    gateCommand?: string;
    agentDialect?: AgentDialectId;
    effort?: AgentEffortLevel;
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
  to?: string;
  type: OrchestrationMailType;
  subject?: string;
  body: string;
}): Promise<{ mail: OrchestrationMail; snapshot: OrchestrationRunSnapshot }> {
  return apiFetch('/api/orchestration/mail', {
    method: 'POST',
    body: JSON.stringify(input),
  });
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
 * 订阅宿主机在线状态与槽位实时变更 `node.updated`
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

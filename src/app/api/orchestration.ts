import { GATEWAY_HTTP_URL, GATEWAY_WS_URL } from './gateway';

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
  title: string;
  goal: string;
  repository: string;
  baseBranch: string;
  status: 'active' | 'needs_you' | 'completed' | 'failed';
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

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${GATEWAY_HTTP_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg =
      (data as { error?: string; message?: string })?.error ||
      (data as { message?: string })?.message ||
      `Gateway HTTP ${res.status}`;
    throw new Error(errMsg);
  }
  return data as T;
}

export async function fetchOrchestrationRuns(
  workspaceId?: string,
): Promise<OrchestrationRunSnapshot[]> {
  const qs = workspaceId ? `?workspaceId=${encodeURIComponent(workspaceId)}` : '';
  const data = await requestJson<{ runs: OrchestrationRunSnapshot[] }>(
    `/api/orchestration/runs${qs}`,
  );
  return data.runs;
}

export async function fetchOrchestrationRun(
  runId: string,
): Promise<OrchestrationRunSnapshot> {
  return requestJson<OrchestrationRunSnapshot>(
    `/api/orchestration/runs/${encodeURIComponent(runId)}`,
  );
}

export async function createOrchestrationRun(input: {
  title: string;
  goal: string;
  repository?: string;
  baseBranch?: string;
}): Promise<OrchestrationRunSnapshot> {
  return requestJson<OrchestrationRunSnapshot>('/api/orchestration/runs', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function startWorkerDispatch(
  runId: string,
  input: {
    taskId: string;
    agentDialect?: AgentDialectId;
    effort?: AgentEffortLevel;
    worktreeMode?: WorktreeIsolationMode;
    hostPlacement?: HostPlacementTarget;
  },
): Promise<{ dispatch: WorkerDispatch; snapshot: OrchestrationRunSnapshot }> {
  return requestJson(`/api/orchestration/runs/${encodeURIComponent(runId)}/dispatches`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function replyToOrchestrationMail(
  mailId: string,
  body: string,
): Promise<{ mail: OrchestrationMail; snapshot: OrchestrationRunSnapshot }> {
  return requestJson(`/api/orchestration/mail/${encodeURIComponent(mailId)}/reply`, {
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
  return requestJson('/api/orchestration/mail', {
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
  return requestJson(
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
  return requestJson(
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
): Promise<{ dispatch: WorkerDispatch; snapshot: OrchestrationRunSnapshot }> {
  return requestJson(
    `/api/orchestration/dispatches/${encodeURIComponent(dispatchId)}/retry`,
    {
      method: 'POST',
      body: JSON.stringify({ forceAfterHumanLivenessConfirm }),
    },
  );
}

export async function fetchMemoryLedger(
  assistantId = 'local-openclaw-001',
): Promise<MemoryLedgerPayload> {
  return requestJson<MemoryLedgerPayload>(
    `/api/orchestration/memory?assistantId=${encodeURIComponent(assistantId)}`,
  );
}

export function subscribeOrchestrationEvents(
  onWakeupOrUpdate: (eventName: string, payload: unknown) => void,
): () => void {
  if (typeof WebSocket === 'undefined') return () => {};
  let ws: WebSocket | null = null;
  let closed = false;

  try {
    ws = new WebSocket(GATEWAY_WS_URL);
    ws.onopen = () => {
      ws?.send(JSON.stringify({ type: 'subscribe' }));
    };
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as {
          type?: string;
          event?: string;
          payload?: unknown;
        };
        if (
          msg.type === 'event' &&
          (msg.event === 'orchestration.wakeup' ||
            msg.event === 'orchestration.updated')
        ) {
          onWakeupOrUpdate(msg.event, msg.payload);
        }
      } catch {
        // ignore malformed frames
      }
    };
  } catch {
    // caller relies on HTTP fetch & explicit error banner
  }

  return () => {
    closed = true;
    if (ws && !closed) {
      ws.close();
    } else if (ws) {
      try {
        ws.close();
      } catch {
        // ignore
      }
    }
  };
}

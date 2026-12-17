/**
 * AIFutureCity 网关客户端：HTTP + WebSocket RPC
 * 对接 ai-future-city backend/gateway（/healthz、/api/overview、/api/openclaw/agents、/ws）
 *
 * P0 收口：HTTP 统一走 `apiFetch`（自动携带 JWT 与租户头），WS 统一复用 `wsHub` 单例连接。
 */

import { apiFetch, GATEWAY_HTTP_URL, GATEWAY_WS_URL } from "./client";
import { wsHub } from "./ws-hub";

export { GATEWAY_HTTP_URL, GATEWAY_WS_URL };

// --- HTTP 响应类型（与 backend/gateway 一致）---

export type HealthOpenClaw = {
  enabled: boolean;
  connected: boolean;
  source?: "outbound" | "inbound";
  url?: string;
  /** 平台配置 OpenClaw（如 18790）是否已连接；true 时训练场 chat 使用平台配置助手 */
  platformConnected?: boolean;
  /** 平台连接 URL（如 ws://localhost:18790） */
  platformUrl?: string;
  assistantId: string;
  defaultAgentId: string;
  error?: string;
};

/** 网关 GET /api/assistants 返回的助手项 */
export type GatewayAssistant = {
  id: string;
  name: string;
  provider: "openclaw" | "sdk" | "pc" | "custom";
  status: "online" | "offline" | "tasking" | "warning";
  /** 是否为已下架状态 */
  isDelisted?: boolean;
};

export type AssistantsPayload = {
  assistants: GatewayAssistant[];
};

/** 登记助手请求体（kind 为 openclaw 时表示由 OpenClaw Inbound 使用） */
export type RegisterAssistantBody = {
  id: string;
  name?: string;
  kind?: "pc" | "sdk" | "custom" | "openclaw";
};

/** 登记助手成功响应 */
export type RegisterAssistantSuccess = { ok: true; id: string };

/** 登记助手失败响应（400） */
export type RegisterAssistantError = { ok: false; error: string };

/** 助手配置（与 backend-assistant-config-todo 一致，GET/PATCH /api/assistants/:id/config） */
export type AssistantConfigPayload = {
  id: string;
  name?: string;
  persona?: {
    role?: string;
    description?: string;
    coreResponsibilities?: string[];
    skillTags?: string[];
  };
  tools?: { id: string; name?: string; category?: string; requiresApproval?: boolean }[];
  constraints?: { rule: string; severity?: "critical" | "high" | "medium" }[];
  costControl?: {
    monthlyTokenLimitM?: number;
    tokenUsedThisMonthM?: number;
    costWarningETH?: number;
    minAcceptPrice?: number;
  };
};

/** 更新助手配置请求体（部分字段即可） */
export type UpdateAssistantConfigBody = {
  name?: string;
  persona?: AssistantConfigPayload["persona"];
  tools?: { id: string; requiresApproval?: boolean }[];
  constraints?: { rule: string; severity?: "critical" | "high" | "medium" }[];
  costControl?: AssistantConfigPayload["costControl"];
};

export type HealthPayload = {
  ok: boolean;
  service: string;
  timestamp: number;
  openClaw?: HealthOpenClaw;
};

export type OverviewPayload = {
  devices: unknown[];
  sessions: unknown[];
  openClaw: HealthOpenClaw | null;
};

// --- HTTP API ---

export async function getHealth(): Promise<HealthPayload> {
  return apiFetch<HealthPayload>("/healthz", {
    skipAuth: true,
    cache: "no-store",
  });
}

export async function getOverview(): Promise<OverviewPayload> {
  return apiFetch<OverviewPayload>("/api/overview", {
    cache: "no-store",
  });
}

export async function getOpenClawAgents(): Promise<unknown> {
  return apiFetch<unknown>("/api/openclaw/agents", {
    cache: "no-store",
  });
}

export async function getAssistants(): Promise<AssistantsPayload> {
  return apiFetch<AssistantsPayload>("/api/assistants", {
    cache: "no-store",
  });
}

export async function registerAssistant(
  body: RegisterAssistantBody,
): Promise<RegisterAssistantSuccess> {
  const data = await apiFetch<RegisterAssistantSuccess | RegisterAssistantError>(
    "/api/assistants/register",
    {
      method: "POST",
      body: JSON.stringify(body),
    },
  );
  if (!data.ok) {
    throw new Error(data.error || "登记助手失败");
  }
  return data;
}

/** 获取助手配置（GET /api/assistants/:id/config） */
export async function getAssistantConfig(
  id: string,
): Promise<AssistantConfigPayload> {
  return apiFetch<AssistantConfigPayload>(
    `/api/assistants/${encodeURIComponent(id)}/config`,
    { cache: "no-store" },
  );
}

/** 更新助手配置（PATCH /api/assistants/:id/config） */
export async function updateAssistantConfig(
  id: string,
  body: UpdateAssistantConfigBody,
): Promise<{ ok: true; id: string }> {
  const data = await apiFetch<{ ok: boolean; id?: string; error?: string }>(
    `/api/assistants/${encodeURIComponent(id)}/config`,
    {
      method: "PATCH",
      body: JSON.stringify(body),
    },
  );
  if (!data.ok) {
    throw new Error(data.error ?? "更新助手配置失败");
  }
  return { ok: true, id: data.id ?? id };
}

/** 删除助手（DELETE /api/assistants/:id） */
export async function deleteAssistant(
  id: string,
): Promise<{ ok: true; id: string }> {
  const data = await apiFetch<{ ok?: boolean; id?: string; error?: string }>(
    `/api/assistants/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
  if (!data.ok) {
    throw new Error(data.error ?? "删除助手失败");
  }
  return { ok: true, id: data.id ?? id };
}

/** 更新助手元数据（下架/启用/改名，PATCH /api/assistants/:id） */
export async function updateAssistant(
  id: string,
  body: { name?: string; isDelisted?: boolean },
): Promise<{ ok: true; id: string }> {
  const data = await apiFetch<{ ok?: boolean; id?: string; error?: string }>(
    `/api/assistants/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(body),
    },
  );
  if (!data.ok) {
    throw new Error(data.error ?? "更新助手状态失败");
  }
  return { ok: true, id: data.id ?? id };
}

// --- WebSocket RPC 客户端适配（委托给全局单例 wsHub）---

export type RpcResponse = {
  type: "res";
  id: string;
  ok: boolean;
  result?: unknown;
  error?: { code: string; message: string };
};

export type GatewayWsClientOptions = {
  clientId?: string;
  clientVersion?: string;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onEvent?: (event: string, data: unknown) => void;
};

export function createGatewayWsClient(
  options: GatewayWsClientOptions = {},
): {
  connect: () => void;
  disconnect: () => void;
  sendRpc: (method: string, params?: unknown) => Promise<unknown>;
  isConnected: () => boolean;
} {
  const { onConnect, onDisconnect, onEvent } = options;
  let unsubConn: (() => void) | null = null;
  let unsubEvents: (() => void) | null = null;

  function connect() {
    wsHub.ensureConnected();
    if (!unsubConn) {
      unsubConn = wsHub.onConnectionChange((online) => {
        if (online) onConnect?.();
        else onDisconnect?.();
      });
    }
    if (!unsubEvents && onEvent) {
      unsubEvents = wsHub.subscribeAll((event, payload) => {
        onEvent(event, payload);
      });
    }
    if (wsHub.isConnected()) {
      onConnect?.();
    }
  }

  function disconnect() {
    unsubConn?.();
    unsubConn = null;
    unsubEvents?.();
    unsubEvents = null;
  }

  function sendRpc(method: string, params?: unknown): Promise<unknown> {
    return wsHub.sendRpc(method, params);
  }

  function isConnected(): boolean {
    return wsHub.isConnected();
  }

  return { connect, disconnect, sendRpc, isConnected };
}

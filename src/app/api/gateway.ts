/**
 * AIFutureCity 网关客户端：HTTP + WebSocket RPC
 * 对接 ai-future-city backend/gateway（/healthz、/api/overview、/api/openclaw/agents、/ws）
 */

const envHttp = import.meta.env.VITE_GATEWAY_HTTP_URL as string | undefined;
const envWs = import.meta.env.VITE_GATEWAY_WS_URL as string | undefined;
export const GATEWAY_HTTP_URL =
  envHttp === "" ? "" : (envHttp || "http://localhost:3001");
export const GATEWAY_WS_URL =
  envWs === ""
    ? (typeof location !== "undefined"
        ? `${location.protocol === "https:" ? "wss:" : "ws:"}//${location.host}/ws`
        : "ws://localhost:3001/ws")
    : (envWs || "ws://localhost:3001/ws");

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
  status: "online" | "offline";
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

/** 助手配置（与 backend-assistant-config-todo 一致，后端就绪后 GET/PATCH /api/assistants/:id/config） */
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
  const res = await fetch(`${GATEWAY_HTTP_URL}/healthz`, { cache: "no-store" });
  if (!res.ok) throw new Error(`healthz ${res.status}`);
  return res.json() as Promise<HealthPayload>;
}

export async function getOverview(): Promise<OverviewPayload> {
  const res = await fetch(`${GATEWAY_HTTP_URL}/api/overview`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`api/overview ${res.status}`);
  return res.json() as Promise<OverviewPayload>;
}

export async function getOpenClawAgents(): Promise<unknown> {
  const res = await fetch(`${GATEWAY_HTTP_URL}/api/openclaw/agents`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`api/openclaw/agents ${res.status}`);
  return res.json();
}

export async function getAssistants(): Promise<AssistantsPayload> {
  const res = await fetch(`${GATEWAY_HTTP_URL}/api/assistants`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`api/assistants ${res.status}`);
  return res.json() as Promise<AssistantsPayload>;
}

export async function registerAssistant(
  body: RegisterAssistantBody
): Promise<RegisterAssistantSuccess> {
  const res = await fetch(`${GATEWAY_HTTP_URL}/api/assistants/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as
    | RegisterAssistantSuccess
    | RegisterAssistantError;
  if (!res.ok || !data.ok) {
    const msg =
      (data as RegisterAssistantError).error ?? `register ${res.status}`;
    throw new Error(msg);
  }
  return data as RegisterAssistantSuccess;
}

/** 获取助手配置（后端 GET /api/assistants/:id/config 就绪后生效） */
export async function getAssistantConfig(
  id: string
): Promise<AssistantConfigPayload> {
  const res = await fetch(`${GATEWAY_HTTP_URL}/api/assistants/${encodeURIComponent(id)}/config`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`assistants/${id}/config ${res.status}`);
  return res.json() as Promise<AssistantConfigPayload>;
}

/** 更新助手配置（后端 PATCH /api/assistants/:id/config 就绪后生效） */
export async function updateAssistantConfig(
  id: string,
  body: UpdateAssistantConfigBody
): Promise<{ ok: true; id: string }> {
  const res = await fetch(
    `${GATEWAY_HTTP_URL}/api/assistants/${encodeURIComponent(id)}/config`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }
  );
  const data = (await res.json()) as { ok: boolean; id?: string; error?: string };
  if (!res.ok || !data.ok) {
    throw new Error(data.error ?? `assistants/${id}/config ${res.status}`);
  }
  return { ok: true, id: data.id ?? id };
}

/** 删除助手（DELETE /api/assistants/:id） */
export async function deleteAssistant(
  id: string
): Promise<{ ok: true; id: string }> {
  const res = await fetch(
    `${GATEWAY_HTTP_URL}/api/assistants/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
  const data = (await res.json()) as { ok?: boolean; id?: string; error?: string };
  if (!res.ok || !data.ok) {
    throw new Error(data.error ?? `delete assistant ${res.status}`);
  }
  return { ok: true, id: data.id ?? id };
}

/** 更新助手元数据（下架/启用/改名，PATCH /api/assistants/:id） */
export async function updateAssistant(
  id: string,
  body: { name?: string; isDelisted?: boolean }
): Promise<{ ok: true; id: string }> {
  const res = await fetch(
    `${GATEWAY_HTTP_URL}/api/assistants/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }
  );
  const data = (await res.json()) as { ok?: boolean; id?: string; error?: string };
  if (!res.ok || !data.ok) {
    throw new Error(data.error ?? `update assistant ${res.status}`);
  }
  return { ok: true, id: data.id ?? id };
}

// --- WebSocket RPC 类型 ---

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

let requestId = 0;

/**
 * 创建网关 WebSocket 客户端：连接后收到 connect.challenge 时自动发送 connect RPC
 */
export function createGatewayWsClient(
  options: GatewayWsClientOptions = {}
): {
  connect: () => void;
  disconnect: () => void;
  sendRpc: (method: string, params?: unknown) => Promise<unknown>;
  isConnected: () => boolean;
} {
  const {
    clientId = "aifc-web",
    clientVersion = "0.1.0",
    onConnect,
    onDisconnect,
    onEvent,
  } = options;

  let socket: WebSocket | null = null;
  const pending = new Map<
    string,
    { resolve: (v: unknown) => void; reject: (e: Error) => void }
  >();

  function connect() {
    if (socket?.readyState === WebSocket.OPEN) return;
    const ws = new WebSocket(GATEWAY_WS_URL);
    socket = ws;

    ws.addEventListener("open", () => {
      onConnect?.();
    });

    ws.addEventListener("close", () => {
      socket = null;
      pending.forEach(({ reject }) =>
        reject(new Error("WebSocket closed"))
      );
      pending.clear();
      onDisconnect?.();
    });

    ws.addEventListener("message", (event) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(event.data as string);
      } catch {
        return;
      }

      const frame = parsed as { type?: string; event?: string; id?: string };

      if (frame.type === "event") {
        if (frame.event === "connect.challenge") {
          ws.send(
            JSON.stringify({
              type: "req",
              id: `connect-${++requestId}`,
              method: "connect",
              params: { client: { id: clientId, version: clientVersion } },
            })
          );
        }
        onEvent?.(frame.event ?? "", (parsed as { data?: unknown }).data);
        return;
      }

      if (frame.type === "res" && frame.id) {
        const res = parsed as RpcResponse;
        const handler = pending.get(frame.id);
        if (handler) {
          pending.delete(frame.id);
          if (res.ok) handler.resolve(res.result);
          else
            handler.reject(
              new Error(res.error?.message ?? "RPC error")
            );
        }
      }
    });
  }

  function disconnect() {
    if (socket) {
      socket.close();
      socket = null;
    }
  }

  function sendRpc(method: string, params?: unknown): Promise<unknown> {
    return new Promise((resolve, reject) => {
      if (!socket || socket.readyState !== WebSocket.OPEN) {
        reject(new Error("WebSocket not connected"));
        return;
      }
      const id = `${method.replace(/\W+/g, "-")}-${++requestId}`;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ type: "req", id, method, params }));
    });
  }

  function isConnected(): boolean {
    return socket?.readyState === WebSocket.OPEN;
  }

  return { connect, disconnect, sendRpc, isConnected };
}

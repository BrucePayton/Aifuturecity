/**
 * Global Singleton WebSocket Hub (`/ws`)
 *
 * Replaces disparate non-reconnecting WebSocket instances with one shared connection:
 * - Attaches `?token=<encodeURIComponent(jwt)>` when a valid JWT is present, and automatically
 *   rotates/reconnects the socket whenever the auth token is minted or refreshed
 * - Exponential backoff auto-reconnect: 1s -> 2s -> 4s -> 8s -> 16s -> max 30s
 * - 30s JSON-RPC `health` keepalive heartbeat
 * - Automatic `connect.challenge` handshake & global event stream subscription
 * - Pure subscription registry outside React state updaters (zero side-effects in setState)
 */

import {
  ensureAuthToken,
  GATEWAY_WS_URL,
  getValidAuthToken,
  subscribeAuthState,
} from "./client";

export type WsHubEventName =
  | "dispatch.log"
  | "node.updated"
  | "orchestration.updated"
  | "orchestration.wakeup"
  | "orchestration.rework_triggered"
  | "orchestration.preempted"
  | "experience.distilled"
  | "experience.injected"
  | "task.created"
  | "task.updated"
  | "task.claimed"
  | "task.assigned"
  | "task.completed"
  | "task.cancelled"
  | "task.matched"
  | "team.member_joined"
  | "team.member_left"
  | "team.invited"
  | "order.created"
  | "order.paid"
  | "order.completed"
  | "wallet.updated"
  | "notification"
  | "connect.challenge"
  | (string & {});

export interface WsEventFrame<TPayload = Record<string, unknown>> {
  type: "event";
  event: string;
  payload: TPayload;
  timestamp: number;
}

export interface WsRpcResponseFrame {
  type: "res";
  id: string;
  ok: boolean;
  result?: unknown;
  error?: { code: string; message: string };
}

type EventCallback<TPayload = unknown> = (
  payload: TPayload,
  frame: WsEventFrame<TPayload>,
) => void;

type WildcardCallback = (
  event: string,
  payload: unknown,
  frame: WsEventFrame<unknown>,
) => void;

type ConnectionListener = (connected: boolean) => void;

const INITIAL_RECONNECT_DELAY_MS = 1_000;
const MAX_RECONNECT_DELAY_MS = 30_000;
const HEARTBEAT_INTERVAL_MS = 30_000;
const DEFAULT_RPC_TIMEOUT_MS = 30_000;

export function buildWsUrlWithToken(
  baseUrl: string,
  token: string | null,
): string {
  if (!token) {
    return baseUrl;
  }
  const cleaned = baseUrl
    .replace(/([?&])token=[^&]*(&|$)/, (_match, prefix: string, suffix: string) =>
      suffix === "&" ? prefix : "",
    )
    .replace(/[?&]$/, "");
  const separator = cleaned.includes("?") ? "&" : "?";
  return `${cleaned}${separator}token=${encodeURIComponent(token)}`;
}

class GatewayWsHub {
  private socket: WebSocket | null = null;
  private activeSocketToken: string | null = null;
  private connected = false;
  private hasStarted = false;
  private manuallyStopped = false;
  private bootstrappingToken = false;
  private reconnectAttempt = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private rpcSeq = 0;

  private readonly eventListeners = new Map<string, Set<EventCallback<any>>>();
  private readonly wildcardListeners = new Set<WildcardCallback>();
  private readonly connectionListeners = new Set<ConnectionListener>();
  private readonly pendingOpenWaiters = new Set<{
    resolve: () => void;
    reject: (err: Error) => void;
  }>();
  private readonly pendingRpc = new Map<
    string,
    {
      resolve: (value: any) => void;
      reject: (reason: Error) => void;
      timer: ReturnType<typeof setTimeout>;
    }
  >();

  constructor() {
    subscribeAuthState(() => {
      this.handleAuthTokenUpdated();
    });
  }

  isConnected(): boolean {
    return this.connected && this.socket?.readyState === WebSocket.OPEN;
  }

  ensureConnected(): void {
    if (typeof WebSocket === "undefined") {
      return;
    }
    this.hasStarted = true;
    this.manuallyStopped = false;

    const latestToken = getValidAuthToken();
    if (
      this.socket &&
      (this.socket.readyState === WebSocket.OPEN ||
        this.socket.readyState === WebSocket.CONNECTING)
    ) {
      if (latestToken && latestToken !== this.activeSocketToken) {
        this.rotateSocketForNewToken();
      }
      return;
    }

    if (this.bootstrappingToken) {
      return;
    }

    this.clearReconnectTimer();

    if (!latestToken) {
      this.bootstrappingToken = true;
      void ensureAuthToken().finally(() => {
        this.bootstrappingToken = false;
        if (
          !this.manuallyStopped &&
          (!this.socket ||
            (this.socket.readyState !== WebSocket.OPEN &&
              this.socket.readyState !== WebSocket.CONNECTING))
        ) {
          this.openSocket();
        }
      });
      return;
    }

    this.openSocket();
  }

  disconnect(): void {
    this.manuallyStopped = true;
    this.hasStarted = false;
    this.clearReconnectTimer();
    this.stopHeartbeat();
    if (this.socket) {
      const current = this.socket;
      this.socket = null;
      this.activeSocketToken = null;
      try {
        current.close();
      } catch {
        // ignore close errors
      }
    }
    this.rejectAllOpenWaiters(new Error("WebSocket manually disconnected"));
    this.rejectAllPendingRpc(new Error("WebSocket manually disconnected"));
    this.setConnected(false);
  }

  subscribe<TPayload = Record<string, unknown>>(
    event: WsHubEventName,
    handler: EventCallback<TPayload>,
  ): () => void {
    let handlers = this.eventListeners.get(event);
    if (!handlers) {
      handlers = new Set();
      this.eventListeners.set(event, handlers);
    }
    handlers.add(handler);
    this.ensureConnected();

    return () => {
      const set = this.eventListeners.get(event);
      if (!set) return;
      set.delete(handler);
      if (set.size === 0) {
        this.eventListeners.delete(event);
      }
    };
  }

  subscribeAll(handler: WildcardCallback): () => void {
    this.wildcardListeners.add(handler);
    this.ensureConnected();
    return () => {
      this.wildcardListeners.delete(handler);
    };
  }

  onConnectionChange(listener: ConnectionListener): () => void {
    this.connectionListeners.add(listener);
    this.ensureConnected();
    return () => {
      this.connectionListeners.delete(listener);
    };
  }

  async sendRpc<TResult = unknown>(
    method: string,
    params: unknown = {},
    timeoutMs = DEFAULT_RPC_TIMEOUT_MS,
  ): Promise<TResult> {
    this.ensureConnected();

    if (!this.isConnected()) {
      await this.waitForOpen(Math.min(5_000, timeoutMs));
    }

    return new Promise<TResult>((resolve, reject) => {
      if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
        reject(new Error("网关 WebSocket 尚未连接"));
        return;
      }

      const id = `${method.replace(/\W+/g, "-")}-${++this.rpcSeq}`;
      const timer = setTimeout(() => {
        if (this.pendingRpc.has(id)) {
          this.pendingRpc.delete(id);
          reject(new Error(`WS RPC 超时 (${method})`));
        }
      }, timeoutMs);

      this.pendingRpc.set(id, { resolve, reject, timer });
      this.socket.send(JSON.stringify({ type: "req", id, method, params }));
    });
  }

  private waitForOpen(waitMs: number): Promise<void> {
    if (this.isConnected()) {
      return Promise.resolve();
    }
    return new Promise<void>((resolve, reject) => {
      const waiter = {
        resolve: () => {
          clearTimeout(timer);
          this.pendingOpenWaiters.delete(waiter);
          resolve();
        },
        reject: (err: Error) => {
          clearTimeout(timer);
          this.pendingOpenWaiters.delete(waiter);
          reject(err);
        },
      };
      const timer = setTimeout(() => {
        this.pendingOpenWaiters.delete(waiter);
        reject(new Error("网关 WebSocket 连接超时"));
      }, waitMs);
      this.pendingOpenWaiters.add(waiter);
    });
  }

  private handleAuthTokenUpdated(): void {
    if (!this.hasStarted || this.manuallyStopped) {
      return;
    }
    const nextToken = getValidAuthToken();
    if (!nextToken) {
      return;
    }

    if (
      !this.socket ||
      (this.socket.readyState !== WebSocket.OPEN &&
        this.socket.readyState !== WebSocket.CONNECTING)
    ) {
      this.reconnectAttempt = 0;
      this.clearReconnectTimer();
      if (!this.bootstrappingToken) {
        this.openSocket();
      }
      return;
    }

    if (nextToken !== this.activeSocketToken) {
      this.rotateSocketForNewToken();
    }
  }

  private rotateSocketForNewToken(): void {
    this.clearReconnectTimer();
    this.stopHeartbeat();
    this.reconnectAttempt = 0;

    if (this.socket) {
      const staleSocket = this.socket;
      this.socket = null;
      this.activeSocketToken = null;
      try {
        staleSocket.close();
      } catch {
        // ignore close errors on stale socket
      }
    }

    this.setConnected(false);
    this.openSocket();
  }

  private openSocket(): void {
    if (typeof WebSocket === "undefined" || this.manuallyStopped) {
      return;
    }

    const token = getValidAuthToken();
    const wsUrl = buildWsUrlWithToken(GATEWAY_WS_URL, token);

    let ws: WebSocket;
    try {
      ws = new WebSocket(wsUrl);
    } catch {
      this.scheduleReconnect();
      return;
    }

    this.socket = ws;
    this.activeSocketToken = token;

    ws.addEventListener("open", () => {
      if (this.socket !== ws) return;
      this.reconnectAttempt = 0;
      this.setConnected(true);
      this.resolveAllOpenWaiters();
      this.startHeartbeat(ws);

      // Register in gateway RealtimeEventsService global subscriber set
      try {
        ws.send(JSON.stringify({ type: "subscribe" }));
      } catch {
        // socket close listener will recover
      }
    });

    ws.addEventListener("message", (ev) => {
      if (this.socket !== ws) return;

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(String(ev.data)) as Record<string, unknown>;
      } catch {
        return;
      }

      if (parsed.type === "event" && typeof parsed.event === "string") {
        const eventName = parsed.event;
        if (
          eventName === "connect.challenge" &&
          ws.readyState === WebSocket.OPEN
        ) {
          try {
            ws.send(
              JSON.stringify({
                type: "req",
                id: `connect-${++this.rpcSeq}`,
                method: "connect",
                params: { client: { id: "aifc-web", version: "0.1.0" } },
              }),
            );
          } catch {
            // ignore send failure on closing socket
          }
        }

        const payload =
          parsed.payload !== undefined
            ? parsed.payload
            : parsed.data !== undefined
              ? parsed.data
              : {};
        const timestamp =
          typeof parsed.timestamp === "number" ? parsed.timestamp : Date.now();
        const frame: WsEventFrame<any> = {
          type: "event",
          event: eventName,
          payload,
          timestamp,
        };

        const topicSet = this.eventListeners.get(eventName);
        if (topicSet && topicSet.size > 0) {
          for (const listener of Array.from(topicSet)) {
            try {
              listener(payload, frame);
            } catch (err) {
              console.error(`[ws-hub] Handler error on '${eventName}':`, err);
            }
          }
        }

        if (this.wildcardListeners.size > 0) {
          for (const listener of Array.from(this.wildcardListeners)) {
            try {
              listener(eventName, payload, frame);
            } catch (err) {
              console.error("[ws-hub] Wildcard handler error:", err);
            }
          }
        }
        return;
      }

      if (parsed.type === "res" && typeof parsed.id === "string") {
        const res = parsed as unknown as WsRpcResponseFrame;
        const pending = this.pendingRpc.get(res.id);
        if (pending) {
          clearTimeout(pending.timer);
          this.pendingRpc.delete(res.id);
          if (res.ok) {
            pending.resolve(res.result);
          } else {
            pending.reject(
              new Error(res.error?.message || `WS RPC error (${res.id})`),
            );
          }
        }
      }
    });

    ws.addEventListener("close", () => {
      if (this.socket !== ws) return;
      this.socket = null;
      this.activeSocketToken = null;
      this.stopHeartbeat();
      this.rejectAllPendingRpc(new Error("WebSocket 连接已断开"));
      this.setConnected(false);

      if (!this.manuallyStopped) {
        this.scheduleReconnect();
      }
    });

    ws.addEventListener("error", () => {
      // Browser fires 'close' immediately after 'error', which triggers backoff reconnect
    });
  }

  private startHeartbeat(ws: WebSocket): void {
    this.stopHeartbeat();
    this.heartbeatTimer = setInterval(() => {
      if (this.socket === ws && ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(
            JSON.stringify({
              type: "req",
              id: `hb-${++this.rpcSeq}`,
              method: "health",
              params: {},
            }),
          );
        } catch {
          // close event will schedule reconnect
        }
      }
    }, HEARTBEAT_INTERVAL_MS);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer !== null) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.manuallyStopped || this.reconnectTimer !== null) {
      return;
    }
    const delay = Math.min(
      INITIAL_RECONNECT_DELAY_MS * Math.pow(2, this.reconnectAttempt),
      MAX_RECONNECT_DELAY_MS,
    );
    this.reconnectAttempt += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.manuallyStopped) {
        this.openSocket();
      }
    }, delay);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private resolveAllOpenWaiters(): void {
    for (const waiter of Array.from(this.pendingOpenWaiters)) {
      waiter.resolve();
    }
    this.pendingOpenWaiters.clear();
  }

  private rejectAllOpenWaiters(error: Error): void {
    for (const waiter of Array.from(this.pendingOpenWaiters)) {
      waiter.reject(error);
    }
    this.pendingOpenWaiters.clear();
  }

  private rejectAllPendingRpc(error: Error): void {
    for (const [, entry] of this.pendingRpc) {
      clearTimeout(entry.timer);
      entry.reject(error);
    }
    this.pendingRpc.clear();
  }

  private setConnected(next: boolean): void {
    if (this.connected === next) return;
    this.connected = next;
    for (const listener of Array.from(this.connectionListeners)) {
      try {
        listener(next);
      } catch (err) {
        console.error("[ws-hub] Connection listener error:", err);
      }
    }
  }
}

export const wsHub = new GatewayWsHub();

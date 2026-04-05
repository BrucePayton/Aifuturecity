import { useEffect, useState, useCallback } from "react";

export type RealtimeEventType =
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
  | "notification";

export interface RealtimeEvent {
  type: "event";
  event: RealtimeEventType;
  payload: Record<string, unknown>;
  timestamp: number;
}

type EventHandler = (payload: Record<string, unknown>) => void;

const WS_URL = (import.meta.env.VITE_GATEWAY_WS_URL || "ws://localhost:3001/ws").replace("http", "ws");

export function useRealtimeEvents(tenantId?: string, userId?: string) {
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [handlers, setHandlers] = useState<Map<RealtimeEventType, Set<EventHandler>>>(new Map());

  // 建立 WebSocket 连接
  useEffect(() => {
    const socket = new WebSocket(WS_URL);

    socket.onopen = () => {
      setConnected(true);
      // 发送订阅消息
      socket.send(JSON.stringify({ type: "subscribe", tenantId, userId }));
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as RealtimeEvent;
        if (data.type === "event" && data.event) {
          // 触发对应的事件处理器
          setHandlers((prev) => {
            const eventHandlers = prev.get(data.event);
            if (eventHandlers) {
              eventHandlers.forEach((handler) => handler(data.payload));
            }
            return prev;
          });
        }
      } catch (e) {
        console.error("Failed to parse WebSocket message:", e);
      }
    };

    socket.onclose = () => {
      setConnected(false);
    };

    socket.onerror = (error) => {
      console.error("WebSocket error:", error);
    };

    setWs(socket);

    return () => {
      socket.close();
    };
  }, [tenantId, userId]);

  // 订阅事件
  const subscribe = useCallback((event: RealtimeEventType, handler: EventHandler) => {
    setHandlers((prev) => {
      const newHandlers = new Map(prev);
      let eventHandlers = newHandlers.get(event);
      if (!eventHandlers) {
        eventHandlers = new Set();
        newHandlers.set(event, eventHandlers);
      }
      eventHandlers.add(handler);
      return newHandlers;
    });

    // 返回取消订阅函数
    return () => {
      setHandlers((prev) => {
        const newHandlers = new Map(prev);
        const eventHandlers = newHandlers.get(event);
        if (eventHandlers) {
          eventHandlers.delete(handler);
        }
        return newHandlers;
      });
    };
  }, []);

  // 便捷方法：订阅任务更新
  const onTaskUpdate = useCallback((handler: EventHandler) => {
    return subscribe("task.updated", handler);
  }, [subscribe]);

  const onTaskComplete = useCallback((handler: EventHandler) => {
    return subscribe("task.completed", handler);
  }, [subscribe]);

  const onTeamInvite = useCallback((handler: EventHandler) => {
    return subscribe("team.invited", handler);
  }, [subscribe]);

  const onNotification = useCallback((handler: EventHandler) => {
    return subscribe("notification", handler);
  }, [subscribe]);

  return {
    connected,
    subscribe,
    onTaskUpdate,
    onTaskComplete,
    onTeamInvite,
    onNotification,
  };
}

/**
 * 简单的实时事件 Hook - 自动刷新页面
 */
export function useRealtimeRefresh(tenantId?: string) {
  const [refreshKey, setRefreshKey] = useState(0);

  const { connected, onTaskUpdate, onTaskComplete } = useRealtimeEvents(tenantId);

  useEffect(() => {
    const unsubscribe1 = onTaskUpdate(() => {
      setRefreshKey((k) => k + 1);
    });
    const unsubscribe2 = onTaskComplete(() => {
      setRefreshKey((k) => k + 1);
    });

    return () => {
      unsubscribe1();
      unsubscribe2();
    };
  }, [onTaskUpdate, onTaskComplete]);

  return { refreshKey, connected };
}
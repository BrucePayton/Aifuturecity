import { useEffect, useState, useCallback } from "react";
import { wsHub } from "./ws-hub";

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
  | "orchestration.updated"
  | "orchestration.wakeup"
  | "dispatch.log"
  | "node.updated"
  | "notification";

export interface RealtimeEvent {
  type: "event";
  event: RealtimeEventType;
  payload: Record<string, unknown>;
  timestamp: number;
}

type EventHandler = (payload: Record<string, unknown>) => void;

/**
 * 复用全局单例 `wsHub` 订阅实时事件（无重复连接，严禁在 React state updater 内执行副作用）
 */
export function useRealtimeEvents(_tenantId?: string, _userId?: string) {
  const [connected, setConnected] = useState<boolean>(() => wsHub.isConnected());

  useEffect(() => {
    wsHub.ensureConnected();
    setConnected(wsHub.isConnected());
    return wsHub.onConnectionChange((isOnline) => {
      setConnected(isOnline);
    });
  }, []);

  const subscribe = useCallback(
    (event: RealtimeEventType, handler: EventHandler) => {
      return wsHub.subscribe<Record<string, unknown>>(event, (payload) => {
        handler(payload ?? {});
      });
    },
    [],
  );

  const onTaskUpdate = useCallback(
    (handler: EventHandler) => subscribe("task.updated", handler),
    [subscribe],
  );

  const onTaskComplete = useCallback(
    (handler: EventHandler) => subscribe("task.completed", handler),
    [subscribe],
  );

  const onTeamInvite = useCallback(
    (handler: EventHandler) => subscribe("team.invited", handler),
    [subscribe],
  );

  const onNotification = useCallback(
    (handler: EventHandler) => subscribe("notification", handler),
    [subscribe],
  );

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
 * 简单的实时事件 Hook - 自动触发页面数据刷新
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

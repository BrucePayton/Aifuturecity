import { useEffect, useState } from 'react';

// Key every response to its scope so a previous project's data cannot be dispatched.
export function useGatewayList<T>(
  load: (scope: string) => Promise<T[]>,
  scope = '',
  pollMs = 0,
) {
  const [version, reload] = useState(0);
  const [state, set] = useState<{
    scope: string;
    items?: T[];
    error?: string;
  }>();
  useEffect(() => {
    if (!scope) return;
    let active = true;
    let timer: number;
    async function refresh() {
      try {
        const items = await load(scope);
        if (!Array.isArray(items)) throw new Error('网关列表格式错误');
        if (active) set({ scope, items });
      } catch (err) {
        if (active)
          set({
            scope,
            error: err instanceof Error ? err.message : '加载失败',
          });
      }
      if (active && pollMs) timer = window.setTimeout(refresh, pollMs);
    }
    void refresh();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [scope, load, pollMs, version]);
  return {
    ...(state?.scope === scope ? state : {}),
    reload: () => reload((v) => v + 1),
  };
}

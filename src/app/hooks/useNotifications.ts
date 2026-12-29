import { useEffect, useState } from 'react';
import { getAuditLogs } from '../api/metrics';
import { wsHub } from '../api/ws-hub';

const labels: Record<string, string> = {
  'orchestration.wakeup': '编排状态更新',
  'orchestration.rework_triggered': '已触发返修',
  'orchestration.preempted': '执行节点已让出',
  'experience.distilled': '新经验已沉淀',
};

function notice(id: string, action: string, summary: string, timestamp: number, runId?: string, warning = false) {
  const experience = action.startsWith('experience.');
  const to = experience ? '/insights' : runId ? '/workspace/' + encodeURIComponent(runId)
    : action.startsWith('node.') ? '/cluster' : action.startsWith('orchestration.') ? '/queue' : '/dashboard';
  return {
    id, to, read: false, title: labels[action] ?? action,
    desc: summary, time: new Date(timestamp).toLocaleString(),
    type: warning ? 'warning' : experience ? 'highlight' : 'milestone',
  };
}

export function useNotifications(tenantId: string, userId: string) {
  const [notifications, setItems] = useState<ReturnType<typeof notice>[]>([]);
  const [status, setStatus] = useState('');
  useEffect(() => {
    let active = true;
    let sequence = 0;
    setItems([]);
    setStatus('正在加载通知…');
    const unsubscribe = Object.keys(labels).map(action => wsHub.subscribe(action, (payload, frame) => {
      if (payload.tenantId && payload.tenantId !== tenantId) return;
      const runId = typeof payload.runId === 'string' ? payload.runId : undefined;
      const mail = payload.mail as { subject?: string } | undefined;
      const entry = payload.entry as { title?: string } | undefined;
      const summary = [mail?.subject, entry?.title, payload.summary, payload.message, payload.reason, payload.taskId, runId]
        .find((value): value is string => typeof value === 'string' && !!value);
      const item = notice(`ws-${frame.timestamp}-${sequence++}`, action, summary ?? '', frame.timestamp, runId,
        action.endsWith('preempted') || action.endsWith('rework_triggered'));
      setItems(prev => [item, ...prev].slice(0, 50));
    }));
    getAuditLogs({ limit: 12 }).then(({ items }) => {
      if (!active) return;
      const history = items.map(e => notice(e.id, e.action, e.summary, e.createdAt, e.runId, e.severity !== 'info'));
      setItems(prev => [...prev, ...history].slice(0, 50));
      setStatus('');
    }).catch(error => {
      if (active) setStatus('审计通知加载失败：' + String(error));
    });
    return () => {
      active = false;
      unsubscribe.forEach(stop => stop());
    };
  }, [tenantId, userId]);

  function markRead(id?: string) {
    setItems(prev => prev.map(item => !id || item.id === id ? { ...item, read: true } : item));
  }
  return { notifications, status, markRead };
}

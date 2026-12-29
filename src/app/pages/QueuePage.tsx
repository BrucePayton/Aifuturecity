import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Play, RefreshCw } from 'lucide-react';
import {
  fetchOrchestrationQueue, triggerSchedulerTick,
  type OrchestrationQueue, type QueueFilter,
} from '../api/orchestration';
import { wsHub } from '../api/ws-hub';

const pageSize = 25;
const labels = {
  all: '全部', ready: '待调度', dispatched: '已派发', needs_you: '待处理',
  settled: '已完成', failed: '失败', pending: '等待依赖',
};
const priorities = { idle: '闲时', normal: '普通', urgent: '紧急' };
const filters: QueueFilter[] = ['all', 'ready', 'dispatched', 'needs_you', 'settled', 'failed'];

function count(queue: OrchestrationQueue, status: QueueFilter) {
  return queue.stats[status === 'all' ? 'total' : status === 'needs_you' ? 'needsYou' : status];
}

export function QueuePage() {
  const [status, setStatus] = useState<QueueFilter>('all');
  const [offset, setOffset] = useState(0);
  const [queue, setQueue] = useState<OrchestrationQueue>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState('');
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision(value => value + 1), []);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      try {
        const data = await fetchOrchestrationQueue({ status, limit: pageSize, offset });
        if (!active) return;
        if (offset && offset >= count(data, status)) setOffset(0);
        else setQueue(data);
        setError('');
      } catch (error) {
        if (active) setError('队列读取失败：' + String(error));
      } finally {
        if (active) timer = setTimeout(load, 15000);
      }
    }
    void load();
    return () => { active = false; clearTimeout(timer); };
  }, [status, offset, revision]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const events = ['orchestration.updated', 'orchestration.wakeup', 'orchestration.rework_triggered', 'orchestration.preempted'];
    const stops = events.map(event => wsHub.subscribe(event, () => {
      clearTimeout(timer);
      timer = setTimeout(refresh, 300);
    }));
    return () => { stops.forEach(stop => stop()); clearTimeout(timer); };
  }, [refresh]);

  async function schedule() {
    setBusy(true);
    setResult('');
    try {
      const response = await triggerSchedulerTick();
      setResult('评估 ' + response.evaluatedTasks + ' 个任务，匹配 ' + response.matched.length + ' 个，在线节点 ' + response.onlineNodes + ' 个');
      refresh();
    } catch (error) {
      setResult('调度失败：' + String(error));
    } finally {
      setBusy(false);
    }
  }

  function select(next: QueueFilter, start = 0) {
    if (status === next && start === offset) return;
    setQueue(undefined);
    setError('');
    setStatus(next);
    setOffset(start);
  }

  return (
    <div className="p-6 space-y-5 text-sm text-slate-300">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-white">任务队列</h1>
          <p className="mt-1 text-slate-400">编排调度 · 可用空闲节点 {queue?.availableIdleNodes ?? '—'}</p>
        </div>
        <div className="flex gap-3">
          <button onClick={refresh} className="flex items-center gap-2 hover:text-white"><RefreshCw size={15} />刷新</button>
          <button onClick={schedule} disabled={busy || !queue || !!error}
            className="flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2 font-medium text-slate-950 hover:bg-cyan-300 disabled:opacity-50">
            <Play size={14} />{busy ? '调度中…' : '闲时自动调度'}
          </button>
        </div>
      </div>
      {result && <p role="status">{result}</p>}
      <div className="flex flex-wrap gap-2">
        {filters.map(value => (
          <button key={value} aria-pressed={status === value} onClick={() => select(value)}
            className="rounded-lg px-3 py-2 bg-slate-800/60 hover:text-white aria-pressed:bg-cyan-400/15 aria-pressed:text-cyan-300">
            {labels[value]} {queue && count(queue, value)}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="text-red-400">{error}</p>}
      {!queue && !error && <p>正在加载队列…</p>}
      {queue && <>
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full min-w-[740px] text-left">
            <thead className="bg-slate-900 text-xs text-slate-400">
              <tr>{['任务 / 工作区', '状态', '优先级', '返修次数 / 上限', '执行节点', '更新时间'].map(title =>
                <th key={title} className="p-4 font-medium">{title}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {queue.items.map(item => (
                <tr key={item.runId + '/' + item.taskId} className="relative hover:bg-slate-800/40">
                  <td className="p-4 max-w-sm">
                    <Link to={'/workspace/' + encodeURIComponent(item.runId)} className="text-cyan-300 after:absolute after:inset-0">
                      {item.title}
                    </Link>
                    <p className="mt-1 text-xs text-slate-500">{item.runTitle}</p>
                  </td>
                  <td className="p-4 whitespace-nowrap">{labels[item.status]}</td>
                  <td className="p-4">{priorities[item.priority]}</td>
                  <td className="p-4">{item.reworkCount} / {item.maxReworkAttempts}</td>
                  <td className="p-4 font-mono text-xs">{item.nodeId ?? '—'}</td>
                  <td className="p-4 text-xs">{new Date(item.updatedAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!queue.items.length && <p className="p-10 text-center text-slate-400">当前状态下暂无任务</p>}
        </div>
        <div className="flex justify-end gap-4 text-xs">
          <button disabled={!offset} className="disabled:opacity-40" onClick={() => select(status, offset - pageSize)}>上一页</button>
          <span>第 {offset / pageSize + 1} 页 · 共 {count(queue, status)} 项</span>
          <button disabled={offset + pageSize >= count(queue, status)} className="disabled:opacity-40" onClick={() => select(status, offset + pageSize)}>下一页</button>
        </div>
      </>}
    </div>
  );
}

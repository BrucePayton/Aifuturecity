import { useState, useEffect, useCallback } from 'react';
import { Wrench, Play, CheckCircle2, XCircle, ChevronDown, ChevronUp, AlertTriangle, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { getAssistantTools, testToolExecution, injectToolUsage, getTrainingProgress, updateTrainingProgress } from '../../api/training';

type Props = { assistantId: string };

type ToolStatus = 'idle' | 'running' | 'passed' | 'failed';

export function ExecutionAbilityPanel({ assistantId }: Props) {
  const [tools, setTools] = useState<{ id: string; name: string; category?: string; source?: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [statusMap, setStatusMap] = useState<Record<string, { status: ToolStatus; result?: { passed: boolean; durationMs?: number; error?: string } }>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [injecting, setInjecting] = useState<string | null>(null);

  const loadToolsAndProgress = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [list, progress] = await Promise.all([
        getAssistantTools(assistantId),
        getTrainingProgress(assistantId),
      ]);
      setTools(Array.isArray(list) ? list : []);
      if (progress?.exec?.toolResults?.length) {
        const next: typeof statusMap = {};
        for (const tr of progress.exec.toolResults) {
          next[tr.toolId] = {
            status: tr.passed ? 'passed' : 'failed',
            result: { passed: tr.passed, durationMs: tr.durationMs, error: tr.error },
          };
        }
        setStatusMap(next);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '加载助手工具列表失败';
      setLoadError(msg);
      setTools([]);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [assistantId]);

  useEffect(() => {
    void loadToolsAndProgress();
  }, [loadToolsAndProgress]);

  const handleTest = async (toolId: string) => {
    setStatusMap((m) => ({ ...m, [toolId]: { status: 'running' } }));
    try {
      const result = await testToolExecution(assistantId, toolId);
      setStatusMap((m) => {
        const next = {
          ...m,
          [toolId]: {
            status: (result.passed ? 'passed' : 'failed') as ToolStatus,
            result: { passed: result.passed, durationMs: result.durationMs, error: result.error ?? undefined },
          },
        };
        const passCount = Object.values(next).filter((v) => v.status === 'passed').length;
        const total = tools.length;
        const passRate = total > 0 ? Math.round((passCount / total) * 100) : 0;
        const toolResults = Object.entries(next)
          .filter(([, v]) => v.status !== 'running' && v.result)
          .map(([tid, v]) => ({
            toolId: tid,
            passed: v.result!.passed,
            durationMs: v.result!.durationMs,
            error: v.result!.error,
          }));
        queueMicrotask(() => {
          updateTrainingProgress(assistantId, { exec: { passRate, toolResults } }).catch(() => {});
        });
        return next;
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '工具测试请求失败';
      toast.error(msg);
      setStatusMap((m) => ({ ...m, [toolId]: { status: 'failed', result: { passed: false, error: msg } } }));
    }
  };

  const handleInject = async (toolId: string) => {
    setInjecting(toolId);
    try {
      await injectToolUsage(assistantId, toolId, {
        schema: `tool: ${toolId}`,
        examples: [`调用 ${toolId} 的示例`],
      });
      setStatusMap((m) => ({ ...m, [toolId]: { ...m[toolId], status: 'passed' as const } }));
      toast.success(`已完成 ${toolId} 调用灌输`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '工具调用灌输失败';
      toast.error(msg);
    } finally {
      setInjecting(null);
    }
  };

  const passCount = Object.values(statusMap).filter((v) => v.status === 'passed').length;
  const total = tools.length;
  const passRate = total > 0 ? Math.round((passCount / total) * 100) : 0;
  const needsTraining = passRate > 0 && passRate < 80;

  return (
    <div className="flex flex-col h-full overflow-hidden rounded-2xl border border-slate-700/50 bg-slate-900/30">
      <div className="flex-shrink-0 p-4 border-b border-slate-800/50">
        <h3 className="text-white font-medium flex items-center gap-2">
          <Wrench size={18} className="text-violet-400" />
          执行能力训练
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          验证工具、MCP、Skills 调用成功率。不合格时可通过「灌输」注入调用方法。
        </p>
        {total > 0 && (
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs text-slate-400">
              当前通过率：{passCount}/{total} ({passRate}%)
            </span>
            {needsTraining && (
              <span className="text-xs text-amber-400">建议对失败工具执行灌输</span>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {loadError && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 flex items-center justify-between text-xs text-red-300">
            <span className="flex items-center gap-2">
              <AlertTriangle size={14} className="text-red-400" />
              {loadError}
            </span>
            <button
              type="button"
              onClick={() => void loadToolsAndProgress()}
              className="px-2.5 py-1 rounded bg-red-500/20 hover:bg-red-500/30 text-red-200 flex items-center gap-1"
            >
              <RefreshCw size={11} /> 重试
            </button>
          </div>
        )}
        {loading ? (
          <div className="text-slate-500 text-sm">加载工具列表...</div>
        ) : tools.length === 0 ? (
          <div className="text-slate-500 text-sm">该助手暂无配置工具</div>
        ) : (
          tools.map((t) => {
            const st = statusMap[t.id];
            const isExpanded = expandedId === t.id;
            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-slate-700/50 bg-slate-800/30 overflow-hidden"
              >
                <div className="flex items-center justify-between p-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-white">{t.name}</span>
                    {t.category && (
                      <span className="text-[10px] px-1.5 py-0.5 bg-slate-700/50 text-slate-400 rounded">{t.category}</span>
                    )}
                    {st?.status === 'passed' && <CheckCircle2 size={14} className="text-emerald-400" />}
                    {st?.status === 'failed' && <XCircle size={14} className="text-amber-400" />}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleTest(t.id)}
                      disabled={st?.status === 'running'}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 text-cyan-400 border border-cyan-500/20 hover:bg-cyan-500/25 disabled:opacity-50 text-xs"
                    >
                      <Play size={12} />
                      {st?.status === 'running' ? '测试中...' : '测试'}
                    </button>
                    {st?.status === 'failed' && (
                      <button
                        onClick={() => handleInject(t.id)}
                        disabled={!!injecting}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-500/15 text-violet-400 border border-violet-500/20 hover:bg-violet-500/25 disabled:opacity-50 text-xs"
                      >
                        {injecting === t.id ? '灌输中...' : '灌输调用方法'}
                      </button>
                    )}
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : t.id)}
                      className="p-1 text-slate-500 hover:text-slate-300"
                    >
                      {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                  </div>
                </div>
                {isExpanded && st?.result && (
                  <div className="px-3 pb-3 text-xs text-slate-500">
                    {st.result.durationMs != null && <span>耗时 {st.result.durationMs}ms</span>}
                    {st.result.error && <span className="text-amber-400 ml-2">{st.result.error}</span>}
                  </div>
                )}
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}

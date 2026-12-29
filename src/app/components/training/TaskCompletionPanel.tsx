import { useState, useEffect } from 'react';
import { Zap, GitBranch, Wrench, Send, AlertTriangle, RefreshCw, BookOpen, X } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { listOrchestrationRuns, type OrchestrationRunSnapshot } from '../../api/orchestration';
import type { TrainingExperienceCase } from '../../api/experiences';
import { analyzeTask, generateTaskChain, getTrainingProgress, updateTrainingProgress } from '../../api/training';

type Props = {
  assistantId: string;
  injectedDrill?: { nonce: number; item: TrainingExperienceCase } | null;
};

export function TaskCompletionPanel({ assistantId, injectedDrill }: Props) {
  const [taskDescription, setTaskDescription] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [activeDrillCase, setActiveDrillCase] = useState<TrainingExperienceCase | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [chainLoading, setChainLoading] = useState(false);
  const [analyzeResult, setAnalyzeResult] = useState<{
    summary: string;
    constraints: string[];
    deliverables: string[];
    subtasks: { id: string; description: string; dependsOn?: string[] }[];
  } | null>(null);
  const [chainResult, setChainResult] = useState<{
    steps: { subtaskId: string; toolId: string; toolName: string; inputHint: string }[];
  } | null>(null);
  const [analyzedCount, setAnalyzedCount] = useState(0);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    setActionError(null);
    getTrainingProgress(assistantId)
      .then((p) => { if (p.task?.analyzedCount != null) setAnalyzedCount(p.task.analyzedCount); })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : '加载任务训练进度失败';
        setActionError(msg);
      });
  }, [assistantId]);

  useEffect(() => {
    if (!injectedDrill?.item) return;
    const item = injectedDrill.item;
    const pitfallsBlock =
      item.expectedPitfallsToAvoid?.length > 0
        ? `\n\n必须规避的历史踩坑项：\n${item.expectedPitfallsToAvoid
            .map((p, idx) => `${idx + 1}. ${p}`)
            .join('\n')}`
        : '';
    setActiveDrillCase(item);
    setSelectedTaskId(null);
    setAnalyzeResult(null);
    setChainResult(null);
    setTaskDescription(`${item.scenarioPrompt}${pitfallsBlock}`);
  }, [injectedDrill]);

  const [runs, setRuns] = useState<OrchestrationRunSnapshot[]>([]);
  const [runStatus, setRunStatus] = useState('正在加载编排任务…');
  useEffect(() => {
    let active = true;
    listOrchestrationRuns().then(items => {
      if (!active) return;
      setRuns(items);
      setRunStatus(items.length ? '' : '暂无编排任务');
    }).catch(error => {
      if (active) setRunStatus('编排任务加载失败：' + String(error));
    });
    return () => { active = false; };
  }, []);
  const assistantTasks = runs.flatMap(({ run, tasks }) => tasks.length
    ? tasks.map(task => ({
        id: task.taskId,
        title: run.title + ' · ' + task.title,
        description: task.spec.target || run.goal,
      }))
    : [{ id: run.runId, title: run.title, description: run.goal }]);

  const handleAnalyze = async () => {
    const desc = taskDescription;
    if (!desc.trim()) return;
    setAnalyzing(true);
    setActionError(null);
    setAnalyzeResult(null);
    setChainResult(null);
    try {
      const result = await analyzeTask(assistantId, desc);
      setAnalyzeResult(result);
      const nextCount = (analyzedCount || 0) + 1;
      setAnalyzedCount(nextCount);
      await updateTrainingProgress(assistantId, { task: { analyzedCount: nextCount } });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '任务理解与拆解请求失败';
      setActionError(msg);
      toast.error(msg);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGenerateChain = async () => {
    if (!analyzeResult?.subtasks?.length) return;
    setChainLoading(true);
    setActionError(null);
    setChainResult(null);
    try {
      const result = await generateTaskChain(
        assistantId,
        selectedTaskId ?? 'custom',
        analyzeResult.subtasks
      );
      setChainResult(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '生成工具调用链失败';
      setActionError(msg);
      toast.error(msg);
    } finally {
      setChainLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden rounded-2xl border border-slate-700/50 bg-slate-900/30">
      <div className="flex-shrink-0 p-4 border-b border-slate-800/50">
        <h3 className="text-white font-medium flex items-center gap-2">
          <Zap size={18} className="text-amber-400" />
          任务完成能力训练
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          验证任务理解、拆解、工具调用链。训练场可协助理解、拆分并形成工具调用链。
        </p>
        {analyzedCount > 0 && (
          <div className="text-xs text-slate-400 mt-1">已分析任务：{analyzedCount} 个</div>
        )}
      </div>

      <div className="flex-1 flex overflow-hidden min-h-0">
        <div className="w-80 flex-shrink-0 border-r border-slate-800/50 flex flex-col">
          <div className="flex-shrink-0 p-3 border-b border-slate-800/40">
            <span className="text-xs font-medium text-slate-400">选择工作区与编排任务</span>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {runStatus && <p className="p-2 text-xs text-amber-400">{runStatus}</p>}
            {assistantTasks.map((t) => (
              <button
                key={t.id}
                onClick={() => { setActiveDrillCase(null); setSelectedTaskId(t.id); setTaskDescription(t.description); setAnalyzeResult(null); setChainResult(null); }}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                  selectedTaskId === t.id ? 'bg-cyan-500/15 text-cyan-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.title}
              </button>
            ))}
          </div>
          <div className="flex-shrink-0 p-3 border-t border-slate-800/40">
            <span className="text-xs text-slate-500 block mb-2">或输入新任务描述</span>
            <textarea
              value={taskDescription}
              onChange={(e) => { setTaskDescription(e.target.value); setSelectedTaskId(null); }}
              placeholder="输入任务描述..."
              rows={3}
              className="w-full bg-slate-800/60 border border-slate-700/50 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 outline-none focus:border-cyan-500/50 resize-none"
            />
          </div>
        </div>

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <div className="flex-shrink-0 p-3 border-b border-slate-800/40 flex gap-2">
            <button
              onClick={handleAnalyze}
              disabled={!taskDescription.trim() || analyzing}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500/15 text-cyan-400 border border-cyan-500/20 hover:bg-cyan-500/25 disabled:opacity-50 text-sm"
            >
              <GitBranch size={14} />
              {analyzing ? '分析中...' : '理解与拆解'}
            </button>
            <button
              onClick={handleGenerateChain}
              disabled={!analyzeResult?.subtasks?.length || chainLoading}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-500/15 text-violet-400 border border-violet-500/20 hover:bg-violet-500/25 disabled:opacity-50 text-sm"
            >
              <Wrench size={14} />
              {chainLoading ? '生成中...' : '生成工具调用链'}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {activeDrillCase && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-emerald-300 font-medium flex items-center gap-1.5">
                    <BookOpen size={13} /> 已载入实战防坑演练题：{activeDrillCase.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveDrillCase(null)}
                    className="text-slate-500 hover:text-white"
                  >
                    <X size={13} />
                  </button>
                </div>
                <div className="text-slate-400 text-[11px]">
                  参考解法：{activeDrillCase.referenceSolution}
                </div>
              </div>
            )}
            {actionError && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 flex items-center justify-between text-xs text-red-300">
                <span className="flex items-center gap-2">
                  <AlertTriangle size={14} className="text-red-400" />
                  {actionError}
                </span>
                <button
                  type="button"
                  onClick={() => void handleAnalyze()}
                  className="px-2.5 py-1 rounded bg-red-500/20 hover:bg-red-500/30 text-red-200 flex items-center gap-1"
                >
                  <RefreshCw size={11} /> 重试
                </button>
              </div>
            )}
            {analyzeResult && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-slate-700/50 bg-slate-800/30 p-4"
              >
                <h4 className="text-sm font-medium text-white mb-2">任务理解与拆解</h4>
                <p className="text-xs text-slate-400 mb-2">{analyzeResult.summary}</p>
                {analyzeResult.constraints.length > 0 && (
                  <div className="mb-2">
                    <span className="text-[10px] text-slate-500">约束：</span>
                    <div className="flex flex-wrap gap-1 mt-0.5">
                      {analyzeResult.constraints.map((c, i) => (
                        <span key={i} className="text-[10px] px-1.5 py-0.5 bg-slate-700/50 rounded text-slate-400">{c}</span>
                      ))}
                    </div>
                  </div>
                )}
                {analyzeResult.deliverables.length > 0 && (
                  <div className="mb-2">
                    <span className="text-[10px] text-slate-500">产出物：</span>
                    <div className="flex flex-wrap gap-1 mt-0.5">
                      {analyzeResult.deliverables.map((d, i) => (
                        <span key={i} className="text-[10px] px-1.5 py-0.5 bg-cyan-500/10 rounded text-cyan-400">{d}</span>
                      ))}
                    </div>
                  </div>
                )}
                <div className="space-y-1.5 mt-2">
                  {analyzeResult.subtasks.map((s, i) => (
                    <div key={s.id} className="flex items-start gap-2 text-xs">
                      <span className="text-slate-500 w-6">{i + 1}.</span>
                      <span className="text-slate-300">{s.description}</span>
                      {s.dependsOn?.length ? (
                        <span className="text-[10px] text-slate-600">依赖 {s.dependsOn.join(', ')}</span>
                      ) : null}
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {chainResult && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-4"
              >
                <h4 className="text-sm font-medium text-violet-300 mb-2">工具调用链</h4>
                <div className="space-y-2">
                  {chainResult.steps.map((s, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      <span className="w-6 h-6 rounded-full bg-violet-500/20 text-violet-400 flex items-center justify-center flex-shrink-0">
                        {i + 1}
                      </span>
                      <span className="text-slate-400">{s.subtaskId}</span>
                      <Send size={10} className="text-slate-600" />
                      <span className="text-cyan-400">{s.toolName}</span>
                      <span className="text-slate-500 truncate">({s.inputHint})</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {!analyzeResult && !chainResult && (
              <div className="text-slate-500 text-sm">选择或输入任务后，点击「理解与拆解」开始分析</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

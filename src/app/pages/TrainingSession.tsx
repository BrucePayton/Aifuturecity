import { useParams, useNavigate } from 'react-router';
import { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Target,
  Wrench,
  Zap,
  AlertTriangle,
  RefreshCw,
  BookOpen,
  Flame,
  MessageSquare,
  GitBranch,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { getAssistants, getAssistantConfig } from '../api/gateway';
import {
  listTrainingExperienceCases,
  type TrainingExperienceCase,
} from '../api/experiences';
import {
  ChatAbilityPanel,
  ExecutionAbilityPanel,
  TaskCompletionPanel,
} from '../components/training';

type TabId = 'chat' | 'exec' | 'task';

const tabs: { id: TabId; label: string; icon: typeof Target }[] = [
  { id: 'chat', label: '聊天能力', icon: Target },
  { id: 'exec', label: '执行能力', icon: Wrench },
  { id: 'task', label: '任务完成能力', icon: Zap },
];

export type InjectedExperienceDrill = {
  nonce: number;
  item: TrainingExperienceCase;
};

export function TrainingSession() {
  const { assistantId } = useParams<{ assistantId: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabId>('chat');
  const [assistantName, setAssistantName] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [assistantValid, setAssistantValid] = useState<boolean | null>(null);

  // Real-world anti-pitfall drill cases drawer (`GET /api/assistants/:id/training/experience-cases`)
  const [showCaseDrawer, setShowCaseDrawer] = useState<boolean>(false);
  const [reworkOnlyCases, setReworkOnlyCases] = useState<boolean>(false);
  const [experienceCases, setExperienceCases] = useState<
    TrainingExperienceCase[]
  >([]);
  const [casesLoading, setCasesLoading] = useState<boolean>(false);
  const [casesError, setCasesError] = useState<string | null>(null);
  const [injectedDrill, setInjectedDrill] =
    useState<InjectedExperienceDrill | null>(null);

  const loadSessionMeta = useCallback(async () => {
    if (!assistantId) return;
    setLoading(true);
    setError(null);
    setAssistantValid(null);
    try {
      const [assistantsRes, config] = await Promise.all([
        getAssistants(),
        getAssistantConfig(assistantId),
      ]);
      const found = assistantsRes.assistants?.find((x) => x.id === assistantId);
      setAssistantValid(Boolean(found));
      setAssistantName(found?.name ?? config.name ?? assistantId);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : '无法加载助手训练会话信息';
      setError(msg);
      setAssistantName(assistantId);
      toast.error(`训练场加载失败: ${msg}`);
    } finally {
      setLoading(false);
    }
  }, [assistantId]);

  const loadExperienceCases = useCallback(async () => {
    if (!assistantId) return;
    setCasesLoading(true);
    setCasesError(null);
    try {
      const res = await listTrainingExperienceCases(assistantId, {
        reworkOnly: reworkOnlyCases,
        limit: 12,
      });
      setExperienceCases(res.cases);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : '无法加载实战防坑演练案例 (/training/experience-cases)';
      setCasesError(msg);
    } finally {
      setCasesLoading(false);
    }
  }, [assistantId, reworkOnlyCases]);

  useEffect(() => {
    void loadSessionMeta();
  }, [loadSessionMeta]);

  useEffect(() => {
    void loadExperienceCases();
  }, [loadExperienceCases]);

  const handleImportToChat = (item: TrainingExperienceCase) => {
    setActiveTab('chat');
    setInjectedDrill({ nonce: Date.now(), item });
    setShowCaseDrawer(false);
    toast.success(`已填入聊天能力演练题：${item.title}`);
  };

  const handleImportToTask = (item: TrainingExperienceCase) => {
    setActiveTab('task');
    setInjectedDrill({ nonce: Date.now(), item });
    setShowCaseDrawer(false);
    toast.success(`已填入任务拆解演练题：${item.title}`);
  };

  if (!assistantId) return null;

  return (
    <div className="p-6 space-y-5 min-h-full flex flex-col">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/dashboard/training')}
            className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-800/50 text-slate-500 hover:text-white transition-colors"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-white flex items-center gap-2">
              {loading ? '加载中...' : assistantName}
              <span className="text-xs text-slate-500 font-normal">· 训练场</span>
            </h1>
            <p className="text-slate-500 text-sm mt-0.5">
              聊天 / 执行 / 任务 三大板块训练 · 支持导入生产结项沉淀的实战防坑演练题
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowCaseDrawer((v) => !v)}
            className={`px-3.5 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-all ${
              showCaseDrawer
                ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
            }`}
          >
            <BookOpen size={14} />
            导入实战防坑演练案例 ({experienceCases.length})
            {showCaseDrawer ? (
              <ChevronUp size={13} />
            ) : (
              <ChevronDown size={13} />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              void loadSessionMeta();
              void loadExperienceCases();
            }}
            className="px-3 py-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-slate-300 border border-slate-700/40 text-xs flex items-center gap-1.5"
          >
            <RefreshCw
              size={13}
              className={loading || casesLoading ? 'animate-spin' : ''}
            />
            刷新
          </button>
        </div>
      </div>

      {/* Expandable Anti-Pitfall Experience Drill Cases Drawer */}
      {showCaseDrawer && (
        <div className="rounded-2xl border border-emerald-500/30 bg-slate-950/90 p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h3 className="text-sm text-white font-medium flex items-center gap-2">
                <BookOpen size={15} className="text-emerald-400" />
                实战防坑演练案例库 (`/api/assistants/{assistantId}/training/experience-cases`)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                自动从生产结项与返修收敛经验中提炼真实评测题，点击即可一键填入下方训练面板进行针对性强化演练
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setReworkOnlyCases((v) => !v)}
                className={`px-3 py-1.5 rounded-xl border text-xs flex items-center gap-1.5 ${
                  reworkOnlyCases
                    ? 'bg-amber-500/20 text-amber-200 border-amber-500/40'
                    : 'bg-slate-900 text-slate-400 border-slate-700/60 hover:text-slate-200'
                }`}
              >
                <Flame size={12} className="text-amber-400" />
                仅看返修收敛实战题
              </button>
              <button
                type="button"
                onClick={() => void loadExperienceCases()}
                className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs flex items-center gap-1"
              >
                <RefreshCw
                  size={12}
                  className={casesLoading ? 'animate-spin' : ''}
                />
                同步题库
              </button>
            </div>
          </div>

          {casesError ? (
            <div className="rounded-xl border border-red-500/35 bg-red-500/10 p-3.5 flex items-center justify-between gap-3 text-xs text-red-200">
              <span className="flex items-center gap-2">
                <AlertTriangle size={14} className="text-red-400 flex-shrink-0" />
                拉取实战演练题失败：{casesError}
              </span>
              <button
                type="button"
                onClick={() => void loadExperienceCases()}
                className="px-2.5 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-100 border border-red-500/30"
              >
                重试
              </button>
            </div>
          ) : casesLoading ? (
            <div className="py-8 flex items-center justify-center gap-2 text-slate-500 text-xs">
              <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
              <span>正在从经验知识库合成演练题…</span>
            </div>
          ) : experienceCases.length === 0 ? (
            <div className="py-8 px-4 rounded-xl border border-slate-800 bg-slate-900/50 text-center space-y-2">
              <div className="text-xs text-slate-300">
                当前暂无沉淀的实战防坑演练案例
              </div>
              <p className="text-[11px] text-slate-500">
                可在协作工作台完成编排任务自动蒸馏，或前往「进化洞察」手动录入防坑经验后回流至此。
              </p>
              <button
                type="button"
                onClick={() => navigate('/insights')}
                className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs"
              >
                前往防坑经验知识库
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
              {experienceCases.map((c) => (
                <div
                  key={c.caseId}
                  className="rounded-xl border border-slate-800 bg-slate-900/70 hover:border-emerald-500/35 p-3.5 space-y-2.5 text-xs flex flex-col justify-between transition-colors"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-800 text-cyan-300">
                          {c.dialect || '*'}
                        </span>
                        {c.reworkRecovered && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                            <Flame size={10} /> 返修收敛案例
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[10px] text-slate-500">
                        {c.experienceId}
                      </span>
                    </div>

                    <div className="text-slate-100 font-medium">{c.title}</div>
                    <p className="text-slate-400 leading-relaxed line-clamp-2">
                      {c.scenarioPrompt}
                    </p>

                    {c.expectedPitfallsToAvoid?.length > 0 && (
                      <div className="text-[11px] text-amber-300/90 bg-amber-500/5 border border-amber-500/15 rounded-lg px-2.5 py-1.5">
                        防坑要点：{c.expectedPitfallsToAvoid.join('；')}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleImportToChat(c)}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 flex items-center justify-center gap-1 text-[11px]"
                    >
                      <MessageSquare size={12} /> 填入对话演练
                    </button>
                    <button
                      type="button"
                      onClick={() => handleImportToTask(c)}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-violet-500/15 hover:bg-violet-500/25 text-violet-300 border border-violet-500/30 flex items-center justify-center gap-1 text-[11px]"
                    >
                      <GitBranch size={12} /> 填入任务拆解
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-sm text-red-300">
            <AlertTriangle size={16} className="text-red-400 flex-shrink-0" />
            <span>网关训练场接口异常：{error}</span>
          </div>
          <button
            onClick={() => void loadSessionMeta()}
            className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-200 rounded-xl text-xs flex items-center gap-1"
          >
            <RefreshCw size={12} />
            重试
          </button>
        </div>
      )}

      <div className="flex gap-1 bg-slate-800/40 p-1 rounded-xl w-fit">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all ${
              activeTab === t.id
                ? 'bg-cyan-500/15 text-cyan-400'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <t.icon size={16} />
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0">
        {!loading && !error && assistantValid === false && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-center">
            <p className="text-amber-400">
              该助手不存在或未在网关中注册，请返回选择其他助手。
            </p>
            <button
              onClick={() => navigate('/dashboard/training')}
              className="mt-3 px-4 py-2 bg-amber-500/20 text-amber-400 rounded-xl hover:bg-amber-500/30 transition-colors"
            >
              返回训练场
            </button>
          </div>
        )}
        {!error && assistantValid !== false && (
          <>
            {activeTab === 'chat' && (
              <ChatAbilityPanel
                assistantId={assistantId}
                injectedDrill={injectedDrill}
              />
            )}
            {activeTab === 'exec' && (
              <ExecutionAbilityPanel assistantId={assistantId} />
            )}
            {activeTab === 'task' && (
              <TaskCompletionPanel
                assistantId={assistantId}
                injectedDrill={injectedDrill}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

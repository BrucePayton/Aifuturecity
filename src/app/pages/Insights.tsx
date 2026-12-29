import { CrystallizeDialog } from '../components/CrystallizeDialog';
import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import {
  Lightbulb,
  AlertTriangle,
  ArrowRight,
  Star,
  Zap,
  BarChart3,
  BookOpen,
  Clock,
  Sparkles,
  Search,
  Plus,
  Archive,
  RotateCcw,
  RefreshCw,
  ShieldAlert,
  CheckCircle2,
  Flame,
  Filter,
  X,
  Target,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
} from 'recharts';
import { motion } from 'motion/react';
import {
  getMetricsInsights,
  type EvolutionInsightCategory,
  type EvolutionInsightImpact,
  type PlatformInsightsPayload,
} from '../api/metrics';
import {
  createExperience,
  deleteExperience,
  listExperiences,
  searchExperiences,
  subscribeExperienceDistilled,
  updateExperience,
  type ExperienceEntry,
  type ExperienceSearchHit,
  type ExperienceStatus,
} from '../api/experiences';

const impactStyle: Record<
  EvolutionInsightImpact,
  { text: string; bg: string; label: string }
> = {
  high: {
    text: 'text-red-400',
    bg: 'bg-red-500/10 border-red-500/25',
    label: '高优先级',
  },
  medium: {
    text: 'text-amber-400',
    bg: 'bg-amber-500/10 border-amber-500/25',
    label: '中等收益',
  },
  low: {
    text: 'text-emerald-400',
    bg: 'bg-emerald-500/10 border-emerald-500/25',
    label: '渐进优化',
  },
};

const categoryMeta: Record<
  EvolutionInsightCategory,
  { icon: typeof Zap; color: string; label: string }
> = {
  tool: { icon: Zap, color: 'text-cyan-400', label: 'MCP 工具' },
  skill: { icon: BarChart3, color: 'text-violet-400', label: 'Skill 技能' },
  experience: { icon: BookOpen, color: 'text-emerald-400', label: '防坑经验' },
  schedule: { icon: Clock, color: 'text-amber-400', label: '闲时调度' },
};

const RADAR_COLORS = ['#22d3ee', '#8b5cf6', '#34d399', '#f59e0b', '#f472b6'];

const DIALECT_FILTER_OPTIONS = [
  '',
  'gemini',
  'codex',
  'claude-code',
  'deepseek-harness',
  'openclaw',
] as const;

function resolveActionPath(rawPath: string): string {
  const trimmed = (rawPath || '').trim();
  if (!trimmed) return '/workspace';
  if (trimmed === '/training' || trimmed.startsWith('/training/')) {
    return `/dashboard${trimmed}`;
  }
  if (trimmed === '/assistants' || trimmed.startsWith('/assistants/')) {
    return `/dashboard${trimmed}`;
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

export function Insights() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const highlightedExpId = searchParams.get('expId') || '';

  // Insights (`/api/metrics/insights`)
  const [insights, setInsights] = useState<PlatformInsightsPayload | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(true);
  const [insightsError, setInsightsError] = useState<string | null>(null);

  // Experience Flywheel Knowledge Base (`/api/experiences` & `/api/experiences/search`)
  const [searchInput, setSearchInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [filterDialect, setFilterDialect] = useState<string>('');
  const [filterRepo, setFilterRepo] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<ExperienceStatus>('active');
  const [reworkOnly, setReworkOnly] = useState<boolean>(false);

  const [experiences, setExperiences] = useState<ExperienceEntry[]>([]);
  const [experiencesTotal, setExperiencesTotal] = useState<number>(0);
  const [searchHits, setSearchHits] = useState<ExperienceSearchHit[] | null>(
    null,
  );
  const [expLoading, setExpLoading] = useState(true);
  const [expError, setExpError] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() =>
    highlightedExpId ? { [highlightedExpId]: true } : {},
  );

  // Manual Create / Edit Experience Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [source, setSource] = useState<ExperienceEntry>();
  const [editingEntry, setEditingEntry] = useState<ExperienceEntry | null>(
    null,
  );
  const [savingExp, setSavingExp] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formRepoPattern, setFormRepoPattern] = useState('*');
  const [formDialect, setFormDialect] = useState('*');
  const [formRootCause, setFormRootCause] = useState('');
  const [formSolution, setFormSolution] = useState('');
  const [formPitfallsText, setFormPitfallsText] = useState('');
  const [formTagsText, setFormTagsText] = useState('');
  const [formReworkRecovered, setFormReworkRecovered] = useState(false);

  const loadInsights = useCallback(async () => {
    setInsightsLoading(true);
    setInsightsError(null);
    try {
      const payload = await getMetricsInsights();
      setInsights(payload);
    } catch (err) {
      setInsightsError(
        err instanceof Error ? err.message : '无法加载平台进化洞察数据',
      );
    } finally {
      setInsightsLoading(false);
    }
  }, []);

  const loadExperiences = useCallback(async () => {
    setExpLoading(true);
    setExpError(null);
    try {
      const trimmedQuery = activeQuery.trim();
      if (trimmedQuery) {
        const res = await searchExperiences({
          query: trimmedQuery,
          repo: filterRepo.trim() || undefined,
          dialect: filterDialect || undefined,
          status: filterStatus,
          reworkOnly,
          topK: 20,
        });
        setSearchHits(res.hits);
        setExperiences(res.hits.map((h) => h.entry));
        setExperiencesTotal(res.hits.length);
      } else {
        const res = await listExperiences({
          repo: filterRepo.trim() || undefined,
          dialect: filterDialect || undefined,
          status: filterStatus,
          reworkOnly,
          limit: 50,
        });
        setSearchHits(null);
        setExperiences(res.items);
        setExperiencesTotal(res.total);
      }
    } catch (err) {
      setExpError(
        err instanceof Error ? err.message : '无法加载实战防坑经验库',
      );
    } finally {
      setExpLoading(false);
    }
  }, [activeQuery, filterRepo, filterDialect, filterStatus, reworkOnly]);

  useEffect(() => {
    void loadInsights();
  }, [loadInsights]);

  useEffect(() => {
    void loadExperiences();
  }, [loadExperiences]);

  useEffect(() => {
    if (highlightedExpId) {
      setExpandedIds((prev) => ({ ...prev, [highlightedExpId]: true }));
    }
  }, [highlightedExpId]);

  // Live refresh on `experience.distilled`
  useEffect(() => {
    const unsub = subscribeExperienceDistilled((ev) => {
      const title = ev.entry?.title ?? ev.title ?? ev.experienceId ?? '新防坑经验';
      toast.success(`已自动蒸馏入库实战防坑经验：${title}`);
      void loadExperiences();
      void loadInsights();
    });
    return unsub;
  }, [loadExperiences, loadInsights]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveQuery(searchInput.trim());
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setActiveQuery('');
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openCreateDialog = () => {
    setEditingEntry(null);
    setFormTitle('');
    setFormRepoPattern('*');
    setFormDialect('*');
    setFormRootCause('');
    setFormSolution('');
    setFormPitfallsText('');
    setFormTagsText('');
    setFormReworkRecovered(false);
    setShowCreateModal(true);
  };

  const openEditDialog = (entry: ExperienceEntry) => {
    setEditingEntry(entry);
    setFormTitle(entry.title);
    setFormRepoPattern(entry.repoPattern || '*');
    setFormDialect(entry.dialect || '*');
    setFormRootCause(entry.rootCause);
    setFormSolution(entry.solution);
    setFormPitfallsText((entry.pitfalls ?? []).join('\n'));
    setFormTagsText((entry.tags ?? []).join(', '));
    setFormReworkRecovered(Boolean(entry.reworkRecovered));
    setShowCreateModal(true);
  };

  const handleSaveExperience = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formRootCause.trim() || !formSolution.trim()) {
      toast.error('请完整填写经验标题、问题根因 (rootCause) 与解决方案 (solution)');
      return;
    }
    const pitfalls = formPitfallsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const tags = formTagsText
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);

    try {
      setSavingExp(true);
      if (editingEntry) {
        await updateExperience(editingEntry.id, {
          title: formTitle.trim(),
          repoPattern: formRepoPattern.trim() || '*',
          dialect: formDialect.trim() || '*',
          rootCause: formRootCause.trim(),
          solution: formSolution.trim(),
          pitfalls,
          tags,
          reworkRecovered: formReworkRecovered,
        });
        toast.success(`防坑经验已更新：${formTitle.trim()}`);
      } else {
        await createExperience({
          title: formTitle.trim(),
          repoPattern: formRepoPattern.trim() || '*',
          dialect: formDialect.trim() || '*',
          rootCause: formRootCause.trim(),
          solution: formSolution.trim(),
          pitfalls,
          tags,
          reworkRecovered: formReworkRecovered,
        });
        toast.success(`已新增实战防坑经验：${formTitle.trim()}`);
      }
      setShowCreateModal(false);
      await Promise.all([loadExperiences(), loadInsights()]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '保存实战经验失败';
      toast.error(msg);
    } finally {
      setSavingExp(false);
    }
  };

  const handleArchiveOrRestore = async (entry: ExperienceEntry) => {
    try {
      if (entry.status === 'active') {
        await deleteExperience(entry.id);
        toast.success(`已归档经验条目：${entry.title}`);
      } else {
        await updateExperience(entry.id, { status: 'active' });
        toast.success(`已恢复启用经验条目：${entry.title}`);
      }
      await Promise.all([loadExperiences(), loadInsights()]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '更新经验状态失败';
      toast.error(msg);
    }
  };

  // Build Recharts RadarChart matrix from `insights.dialectRadar`
  const dialectPoints = insights?.dialectRadar ?? [];
  const radarDimensions = [
    { key: 'firstPassQaRatePct', label: '一次质检通过' },
    { key: 'reworkRecoveryRatePct', label: '返修收敛率' },
    { key: 'zeroConflictMergeRatePct', label: '零冲突合并' },
    { key: 'experienceReuseRatePct', label: '经验复用率' },
    { key: 'overallScore', label: '综合评分' },
  ] as const;

  const radarChartData = radarDimensions.map((dim) => {
    const row: Record<string, string | number> = { subject: dim.label };
    for (const pt of dialectPoints) {
      row[pt.dialect] = Number((pt[dim.key] ?? 0).toFixed(1));
    }
    return row;
  });

  const domainItems = insights?.domainBreakdown ?? [];
  const hitById = new Map<string, ExperienceSearchHit>(
    (searchHits ?? []).map((h) => [h.entry.id, h]),
  );

  return (
    <div className="p-6 space-y-6 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-white flex items-center gap-2.5">
            进化洞察 & 实战防坑经验复利中心
            <Sparkles size={16} className="text-amber-400/70" />
            {insights?.source && (
              <span className="text-[11px] font-normal px-2.5 py-0.5 rounded-full bg-violet-500/15 text-violet-300 border border-violet-500/30 font-mono">
                引擎: {insights.source}
              </span>
            )}
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            基于多终端真实质检、返修收敛与资产挂载遥测生成的进化建议，以及 BM25 + 子词向量混合检索防坑知识库
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openCreateDialog}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-medium text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/15"
          >
            <Plus size={14} /> 新增防坑经验
          </button>
          <button
            type="button"
            onClick={() => {
              void loadInsights();
              void loadExperiences();
            }}
            className="px-3 py-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-slate-300 border border-slate-700/40 text-xs flex items-center gap-1.5"
          >
            <RefreshCw
              size={13}
              className={insightsLoading || expLoading ? 'animate-spin' : ''}
            />
            刷新
          </button>
        </div>
      </div>

      {/* Explicit Insights API Error Banner */}
      {insightsError && (
        <div className="rounded-2xl border border-red-500/35 bg-red-500/10 p-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2.5 text-sm text-red-200">
            <AlertTriangle size={17} className="text-red-400 flex-shrink-0" />
            <span>获取进化洞察失败（`/api/metrics/insights`）：{insightsError}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadInsights()}
            className="px-3 py-1.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-100 border border-red-500/30 text-xs flex items-center gap-1"
          >
            <RefreshCw size={12} /> 重试
          </button>
        </div>
      )}

      {/* Section 1: Real AI Evolution Suggestion Cards (`evolutionCards`) */}
      <div>
        <div className="flex items-center justify-between mb-3.5">
          <div className="flex items-center gap-2">
            <Lightbulb size={16} className="text-amber-400" />
            <h3 className="text-white">AI 进化建议</h3>
            <span className="text-[11px] bg-amber-500/10 text-amber-300 border border-amber-500/20 px-2 py-0.5 rounded-full">
              实时遥测驱动
            </span>
          </div>
        </div>

        {insightsLoading && !insights ? (
          <div className="glass glass-border rounded-2xl p-8 flex items-center justify-center gap-2 text-slate-500 text-xs">
            <div className="w-4 h-4 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
            <span>正在分析历史编排与节点遥测…</span>
          </div>
        ) : (insights?.evolutionCards.length ?? 0) === 0 ? (
          <div className="glass glass-border rounded-2xl p-6 text-center space-y-2">
            <div className="text-sm text-slate-300">
              当前暂无待处理的进化建议卡片
            </div>
            <p className="text-xs text-slate-500">
              当系统采集到节点闲时利用率波动、高频 QA 返修领域或新增防坑经验后，将自动生成可跳转执行的优化建议。
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {insights!.evolutionCards.map((card, i) => {
              const meta =
                categoryMeta[card.category] ?? categoryMeta.experience;
              const imp = impactStyle[card.impact] ?? impactStyle.medium;
              const Icon = meta.icon;
              const targetRoute = resolveActionPath(card.actionPath);

              return (
                <motion.div
                  key={card.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  onClick={() => navigate(targetRoute)}
                  className="glass glass-border rounded-2xl p-5 cursor-pointer hover:border-cyan-500/35 transition-all group relative overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between mb-3 gap-2">
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-9 h-9 rounded-xl bg-slate-800/70 flex items-center justify-center border border-slate-700/30 ${meta.color}`}
                        >
                          <Icon size={17} />
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-400">
                            {meta.label}
                          </div>
                          <div className="text-xs text-cyan-300 font-mono truncate max-w-[160px]">
                            {card.targetName}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full border ${imp.bg} ${imp.text}`}
                      >
                        {imp.label}
                      </span>
                    </div>

                    <h4 className="text-slate-100 mb-2 text-sm font-medium group-hover:text-white transition-colors">
                      {card.title}
                    </h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {card.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-800/60">
                    <span className="text-xs text-emerald-400 font-mono tabular-nums">
                      {card.metricLabel}
                    </span>
                    <span className="text-xs text-cyan-400 group-hover:text-cyan-300 flex items-center gap-1">
                      前往优化 ({targetRoute}) <ArrowRight size={12} />
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 2: Multi-Terminal Dialect Performance Radar & Engineering Domain Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Dialect Radar (`dialectRadar`) */}
        <div className="lg:col-span-5 glass glass-border rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Star size={16} className="text-cyan-400" />
              <h3 className="text-white">多终端 Agent Dialect 实战表现</h3>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              按异构 CLI 方言统计一次质检通过率、返修收敛率、0 冲突合并与经验复用率
            </p>
          </div>

          {dialectPoints.length === 0 ? (
            <div className="py-12 px-4 rounded-xl border border-slate-800/70 bg-slate-900/30 text-center text-xs text-slate-400 my-auto">
              暂无多终端方言派单记录，发起编排任务后自动生成方言能力对比雷达图
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={220}>
                <RadarChart data={radarChartData}>
                  <PolarGrid stroke="#1e293b" />
                  <PolarAngleAxis
                    dataKey="subject"
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                  />
                  <PolarRadiusAxis
                    domain={[0, 100]}
                    tick={{ fill: '#475569', fontSize: 9 }}
                    axisLine={false}
                  />
                  {dialectPoints.map((pt, idx) => {
                    const color = RADAR_COLORS[idx % RADAR_COLORS.length];
                    return (
                      <Radar
                        key={pt.dialect}
                        name={pt.dialect}
                        dataKey={pt.dialect}
                        stroke={color}
                        fill={color}
                        fillOpacity={0.12}
                        strokeWidth={1.8}
                      />
                    );
                  })}
                  <Tooltip
                    contentStyle={{
                      background: '#0f172a',
                      border: '1px solid #1e293b',
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>

              <div className="space-y-2 mt-3 pt-3 border-t border-slate-800/60">
                {dialectPoints.map((pt, idx) => {
                  const color = RADAR_COLORS[idx % RADAR_COLORS.length];
                  return (
                    <div
                      key={pt.dialect}
                      className="flex items-center justify-between text-xs bg-slate-900/50 rounded-xl px-3 py-2 border border-slate-800/70"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ background: color }}
                        />
                        <span className="font-mono text-slate-200">
                          {pt.dialect}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          ({pt.dispatchesCount} 单)
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] font-mono">
                        <span className="text-emerald-400">
                          一次通过 {pt.firstPassQaRatePct.toFixed(0)}%
                        </span>
                        <span className="text-cyan-300">
                          综合 {pt.overallScore.toFixed(1)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Domain Breakdown (`domainBreakdown`) */}
        <div className="lg:col-span-7 glass glass-border rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <BarChart3 size={16} className="text-violet-400" />
              <h3 className="text-white">工程模块交付分布与经验命中热度</h3>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              真实编排任务在各业务模块/仓库领域的交付量、QA 返修率与历史防坑经验命中统计
            </p>
          </div>

          {domainItems.length === 0 ? (
            <div className="py-12 px-4 rounded-xl border border-slate-800/70 bg-slate-900/30 text-center text-xs text-slate-400 my-auto">
              暂无领域任务分布数据，完成 DAG 编排结算后将自动按仓库与模块聚合统计
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 mb-4">
                {domainItems.map((item) => (
                  <div
                    key={item.domain}
                    className="p-3.5 rounded-xl border border-slate-800/80 bg-slate-900/50 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono text-cyan-300 truncate">
                        {item.domain}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-300 font-mono">
                        占比 {item.sharePct.toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between">
                      <div className="text-lg font-semibold text-white tabular-nums">
                        {item.settledCount}/{item.tasksCount}
                        <span className="text-[11px] font-normal text-slate-500 ml-1">
                          已交付
                        </span>
                      </div>
                      <span className="text-[11px] text-emerald-400 font-mono">
                        经验命中 {item.experienceHits}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center justify-between">
                      <span>QA 返修率</span>
                      <span
                        className={
                          item.reworkRatePct > 25
                            ? 'text-amber-400 font-mono'
                            : 'text-slate-300 font-mono'
                        }
                      >
                        {item.reworkRatePct.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <ResponsiveContainer width="100%" height={150}>
                <BarChart data={domainItems}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#1e293b"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="domain"
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#0f172a',
                      border: '1px solid #1e293b',
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Bar
                    name="已结算任务"
                    dataKey="settledCount"
                    fill="#34d399"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    name="防坑经验命中"
                    dataKey="experienceHits"
                    fill="#8b5cf6"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </>
          )}
        </div>
      </div>

      {/* Section 3: Anti-Pitfall Experience Knowledge Base (`/api/experiences` & `/api/experiences/search`) */}
      <div className="glass glass-border rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h3 className="text-white flex items-center gap-2">
              <BookOpen size={17} className="text-emerald-400" />
              实战防坑经验知识库 (Experience Compounding Base)
              <span className="text-xs font-mono text-slate-400">
                ({experiencesTotal} 条)
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              派单前自动召回 Top-3 相关经验注入 Prompt 并物化至{' '}
              <code className="font-mono text-cyan-300">
                .aifc-runtime/EXPERIENCE.md
              </code>
              ，完结零残留销毁
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => navigate('/dashboard/training')}
              className="px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-xs flex items-center gap-1.5"
            >
              <Target size={13} /> 前往训练场演练实战案例
            </button>
            <button
              type="button"
              onClick={openCreateDialog}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs flex items-center gap-1.5"
            >
              <Plus size={13} /> 手动录入经验
            </button>
          </div>
        </div>

        {/* Hybrid Search & Filter Controls */}
        <div className="flex flex-col lg:flex-row gap-3">
          <form
            onSubmit={handleSearchSubmit}
            className="flex-1 flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Search
                size={14}
                className="text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2"
              />
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="输入任务故障现象、技术关键词进行 BM25 + 子词向量混合检索 (/api/experiences/search)..."
                className="w-full bg-slate-900/80 border border-slate-700/60 rounded-xl pl-9 pr-8 py-2 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-cyan-500/50"
              />
              {(searchInput || activeQuery) && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                  title="清空检索词"
                >
                  <X size={13} />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/35 text-xs font-medium flex-shrink-0"
            >
              混合检索
            </button>
          </form>

          <div className="flex items-center gap-2 flex-wrap">
            <Filter size={13} className="text-slate-500" />
            <button
              type="button"
              onClick={() => setReworkOnly((v) => !v)}
              className={`px-3 py-1.5 rounded-xl border text-xs flex items-center gap-1.5 transition-colors ${
                reworkOnly
                  ? 'bg-amber-500/20 text-amber-200 border-amber-500/40'
                  : 'bg-slate-900/70 text-slate-400 border-slate-700/50 hover:text-slate-200'
              }`}
            >
              <Flame size={12} className="text-amber-400" />
              返修收敛高价值经验
            </button>

            <select
              value={filterDialect}
              onChange={(e) => setFilterDialect(e.target.value)}
              className="bg-slate-900/80 border border-slate-700/60 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 outline-none"
            >
              {DIALECT_FILTER_OPTIONS.map((d) => (
                <option key={d || 'all'} value={d}>
                  {d ? `方言: ${d}` : '全部方言'}
                </option>
              ))}
            </select>

            <input
              value={filterRepo}
              onChange={(e) => setFilterRepo(e.target.value)}
              placeholder="按仓库过滤 (如 ai-future-city)"
              className="bg-slate-900/80 border border-slate-700/60 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 w-44 outline-none focus:border-cyan-500/40"
            />

            <select
              value={filterStatus}
              onChange={(e) =>
                setFilterStatus(e.target.value as ExperienceStatus)
              }
              className="bg-slate-900/80 border border-slate-700/60 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 outline-none"
            >
              <option value="active">状态: 生效中 (active)</option>
              <option value="archived">状态: 已归档 (archived)</option>
            </select>
          </div>
        </div>

        {activeQuery && (
          <div className="flex items-center justify-between bg-cyan-500/10 border border-cyan-500/25 rounded-xl px-3.5 py-2 text-xs text-cyan-200">
            <span>
              混合语义检索词：<strong className="font-mono">{activeQuery}</strong> · 召回{' '}
              {searchHits?.length ?? 0} 条高相关防坑经验（按相关度 score 排序）
            </span>
            <button
              type="button"
              onClick={handleClearSearch}
              className="text-cyan-300 hover:text-white underline"
            >
              返回全量列表
            </button>
          </div>
        )}

        {/* Experience Error / Loading / List */}
        {expError ? (
          <div className="rounded-xl border border-red-500/35 bg-red-500/10 p-4 flex items-center justify-between gap-3 text-xs text-red-200">
            <span className="flex items-center gap-2">
              <ShieldAlert size={15} className="text-red-400 flex-shrink-0" />
              加载实战防坑经验失败：{expError}
            </span>
            <button
              type="button"
              onClick={() => void loadExperiences()}
              className="px-3 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-100 border border-red-500/30"
            >
              重试
            </button>
          </div>
        ) : expLoading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-slate-500 text-xs">
            <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            <span>正在检索防坑经验知识库…</span>
          </div>
        ) : experiences.length === 0 ? (
          <div className="py-10 px-4 rounded-xl border border-slate-800/80 bg-slate-900/40 text-center space-y-3">
            <div className="text-sm text-slate-300">
              {activeQuery
                ? `未检索到与「${activeQuery}」匹配的防坑经验`
                : '当前筛选条件下暂无实战防坑经验'}
            </div>
            <p className="text-xs text-slate-500 max-w-lg mx-auto">
              当编排任务通过门禁结项（特别是经历过 Auto-QA 失败返修后收敛的任务）时，网关将自动蒸馏生成结构化防坑经验；你也可以手动录入团队核心规范。
            </p>
            <button
              type="button"
              onClick={openCreateDialog}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/35 text-xs"
            >
              + 手动新增第一条防坑经验
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {experiences.map((entry) => {
              const hit = hitById.get(entry.id);
              const isExpanded =
                Boolean(expandedIds[entry.id]) || Boolean(hit);
              const isHighlighted = highlightedExpId === entry.id;

              return (
                <div
                  key={entry.id}
                  className={`rounded-2xl border p-4 space-y-3 transition-all ${
                    isHighlighted
                      ? 'border-cyan-400/60 bg-cyan-500/10'
                      : 'border-slate-800/90 bg-slate-900/55 hover:border-slate-700/80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {entry.id}
                        </span>
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                          repo: {entry.repoPattern || '*'}
                        </span>
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-violet-500/10 text-violet-300 border border-violet-500/20">
                          dialect: {entry.dialect || '*'}
                        </span>
                        {entry.reworkRecovered && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                            <Flame size={11} /> 返修收敛高价值案例
                          </span>
                        )}
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 font-mono">
                          前置注入命中 {entry.hitCount} 次
                        </span>
                        {hit && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 font-mono">
                            相关度 score:{' '}
                            {hit.score <= 1
                              ? `${(hit.score * 100).toFixed(1)}%`
                              : hit.score.toFixed(2)}
                          </span>
                        )}
                      </div>

                      <h4 className="text-sm font-medium text-white">
                        {entry.title}
                      </h4>

                      {hit && hit.matchReasons.length > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                          <span className="text-[10px] text-cyan-300">
                            召回依据:
                          </span>
                          {hit.matchReasons.map((reason, idx) => (
                            <span
                              key={idx}
                              className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-200 border border-cyan-500/20 font-mono"
                            >
                              {reason}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleExpand(entry.id)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-slate-300 text-xs flex items-center gap-1"
                      >
                        {isExpanded ? (
                          <>
                            收起详情 <ChevronUp size={13} />
                          </>
                        ) : (
                          <>
                            查看根因与防坑清单 <ChevronDown size={13} />
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSource(entry)}
                        className="px-2.5 py-1 rounded-lg bg-violet-400/15 hover:bg-violet-400/25 text-violet-200 text-xs"
                      >
                        结晶为 Skill 资产
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditDialog(entry)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-cyan-300 text-xs"
                      >
                        编辑
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleArchiveOrRestore(entry)}
                        className={`px-2.5 py-1 rounded-lg border text-xs flex items-center gap-1 ${
                          entry.status === 'active'
                            ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border-amber-500/25'
                            : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border-emerald-500/25'
                        }`}
                      >
                        {entry.status === 'active' ? (
                          <>
                            <Archive size={12} /> 归档
                          </>
                        ) : (
                          <>
                            <RotateCcw size={12} /> 恢复
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-800/70 text-xs">
                      <div className="rounded-xl bg-red-500/5 border border-red-500/20 p-3 space-y-1">
                        <div className="text-[11px] text-red-300 font-medium">
                          问题根因 (rootCause)
                        </div>
                        <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">
                          {entry.rootCause}
                        </p>
                      </div>

                      <div className="rounded-xl bg-emerald-500/5 border border-emerald-500/20 p-3 space-y-1">
                        <div className="text-[11px] text-emerald-300 font-medium flex items-center gap-1">
                          <CheckCircle2 size={12} /> 标准解决方案 (solution)
                        </div>
                        <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">
                          {entry.solution}
                        </p>
                      </div>

                      {entry.pitfalls && entry.pitfalls.length > 0 && (
                        <div className="md:col-span-2 rounded-xl bg-amber-500/5 border border-amber-500/20 p-3 space-y-1.5">
                          <div className="text-[11px] text-amber-300 font-medium">
                            派单前置防坑注意事项 (pitfalls)
                          </div>
                          <ul className="space-y-1 text-slate-200 list-disc list-inside">
                            {entry.pitfalls.map((pitfall, idx) => (
                              <li key={idx}>{pitfall}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="md:col-span-2 flex items-center justify-between gap-2 flex-wrap text-[11px] text-slate-400">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {entry.tags?.map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                        <div className="flex items-center gap-3 font-mono text-[10px] text-slate-500">
                          {entry.sourceRunId && (
                            <button
                              type="button"
                              onClick={() =>
                                navigate(`/workspace/${entry.sourceRunId}`)
                              }
                              className="text-cyan-400 hover:underline"
                            >
                              来源 Run: {entry.sourceRunId}
                            </button>
                          )}
                          {entry.commitSha && (
                            <span>SHA: {entry.commitSha.slice(0, 10)}</span>
                          )}
                          <span>质量权重: {entry.helpfulScore.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {source && <CrystallizeDialog entry={source} close={() => setSource(undefined)} />}
      {/* Create / Edit Experience Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="bg-[#0a1020] border border-emerald-500/35 rounded-2xl w-full max-w-xl p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-white text-sm font-medium flex items-center gap-2">
                <BookOpen size={16} className="text-emerald-400" />
                {editingEntry
                  ? `编辑实战防坑经验 (${editingEntry.id})`
                  : '手动沉淀实战防坑经验 (POST /api/experiences)'}
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-slate-500 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSaveExperience(e)}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-slate-400 mb-1">
                  防坑经验标题 (`title`) *
                </label>
                <input
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="例如：网关 HTTP GET 路由严禁匹配原始 req.url 或读取 JSON Body"
                  className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 outline-none focus:border-emerald-500/50"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">
                    适用仓库匹配 (`repoPattern`)
                  </label>
                  <input
                    value={formRepoPattern}
                    onChange={(e) => setFormRepoPattern(e.target.value)}
                    placeholder="* 或 ai-future-city"
                    className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono outline-none focus:border-emerald-500/50"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">
                    目标 Agent 方言 (`dialect`)
                  </label>
                  <input
                    value={formDialect}
                    onChange={(e) => setFormDialect(e.target.value)}
                    placeholder="* 或 gemini / codex / claude-code"
                    className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono outline-none focus:border-emerald-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  问题根因 (`rootCause`) *
                </label>
                <textarea
                  rows={2}
                  value={formRootCause}
                  onChange={(e) => setFormRootCause(e.target.value)}
                  placeholder="描述踩坑原因、报错现象或导致门禁失败的触发条件..."
                  className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 outline-none focus:border-emerald-500/50"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  标准解决方案 (`solution`) *
                </label>
                <textarea
                  rows={2}
                  value={formSolution}
                  onChange={(e) => setFormSolution(e.target.value)}
                  placeholder="描述经门禁验证通过的正确工程实现方式..."
                  className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 outline-none focus:border-emerald-500/50"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  防坑注意事项清单 (`pitfalls`，每行一条)
                </label>
                <textarea
                  rows={3}
                  value={formPitfallsText}
                  onChange={(e) => setFormPitfallsText(e.target.value)}
                  placeholder={'禁止对原始 req.url 使用带 $ 锚点的正则匹配\n禁止在 GET 路由中调用 handleJsonBody'}
                  className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 outline-none focus:border-emerald-500/50"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  检索标签 (`tags`，英文逗号分隔)
                </label>
                <input
                  value={formTagsText}
                  onChange={(e) => setFormTagsText(e.target.value)}
                  placeholder="gateway, http, routing, query-params"
                  className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono outline-none focus:border-emerald-500/50"
                />
              </div>

              <label className="flex items-center gap-2 text-slate-200 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={formReworkRecovered}
                  onChange={(e) => setFormReworkRecovered(e.target.checked)}
                />
                <span>
                  标记为返修收敛高价值案例 (`reworkRecovered`，优先检索召回并回流训练场)
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800/80 text-slate-300 hover:text-white"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={savingExp}
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-medium disabled:opacity-50"
                >
                  {savingExp
                    ? '保存中...'
                    : editingEntry
                      ? '保存修改'
                      : '确认入库'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router';
import {
  Cpu,
  Clock,
  Layers,
  GitMerge,
  Circle,
  Plus,
  ArrowRight,
  AlertTriangle,
  Sparkles,
  Wifi,
  WifiOff,
  RefreshCw,
  ShieldCheck,
  Terminal,
  Server,
  Target,
  Settings,
  Radio,
  FileCheck2,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { AssistantDetailDrawer } from '../components/AssistantDetailDrawer';
import {
  getHealth,
  getAssistants,
  type HealthPayload,
  type GatewayAssistant,
} from '../api/gateway';
import {
  getMetricsOverview,
  getMetricsTimeseries,
  getAuditLogs,
  AUDIT_EVENT_CATEGORIES,
  METRICS_TIME_RANGES,
  type AuditEventCategory,
  type AuditEventRecord,
  type MetricsTimeRange,
  type MetricsTimeseriesPoint,
  type PlatformMetricsOverview,
} from '../api/metrics';
import { wsHub } from '../api/ws-hub';

const providerIcon: Record<GatewayAssistant['provider'], string> = {
  openclaw: '🧩',
  sdk: '💻',
  pc: '💻',
  custom: '🔧',
};

const statusColor: Record<string, string> = {
  online: 'text-emerald-400',
  offline: 'text-slate-500',
  tasking: 'text-cyan-400',
  warning: 'text-amber-400',
};

const statusBg: Record<string, string> = {
  online: 'bg-emerald-400/10 text-emerald-400 border-emerald-400/20',
  offline: 'bg-slate-700/50 text-slate-500 border-slate-600/20',
  tasking: 'bg-cyan-400/10 text-cyan-400 border-cyan-400/20',
  warning: 'bg-amber-400/10 text-amber-400 border-amber-400/20',
};

const statusLabel: Record<string, string> = {
  online: '在线',
  offline: '离线',
  tasking: '任务中',
  warning: '警告',
};

const auditCategoryLabel: Record<AuditEventCategory, string> = {
  node: '节点',
  dispatch: '派单',
  qa: '质检',
  asset: '资产',
  experience: '经验',
  auth: '鉴权',
};

const auditSeverityStyle: Record<
  AuditEventRecord['severity'],
  { badge: string; label: string }
> = {
  info: {
    badge: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/25',
    label: 'INFO',
  },
  warn: {
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    label: 'WARN',
  },
  error: {
    badge: 'bg-red-500/15 text-red-300 border-red-500/30',
    label: 'ERROR',
  },
};

export function formatDeliveryDuration(ms: number | undefined | null): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms <= 0) {
    return '—';
  }
  if (ms < 1_000) {
    return `${Math.round(ms)}ms`;
  }
  if (ms < 60_000) {
    return `${(ms / 1_000).toFixed(1)}s`;
  }
  if (ms < 3_600_000) {
    const mins = Math.floor(ms / 60_000);
    const secs = Math.round((ms % 60_000) / 1_000);
    return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  }
  return `${(ms / 3_600_000).toFixed(1)}h`;
}

function formatPct(val: number | undefined | null): string {
  if (typeof val !== 'number' || !Number.isFinite(val)) return '0%';
  return Number.isInteger(val) ? `${val}%` : `${val.toFixed(1)}%`;
}

export function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const [range, setRange] = useState<MetricsTimeRange>('7d');
  const [auditCategory, setAuditCategory] = useState<AuditEventCategory | ''>('');
  const [hoveredAssistant, setHoveredAssistant] = useState<string | null>(null);
  const [selectedAssistantId, setSelectedAssistantId] = useState<string | null>(null);

  const [gatewayHealth, setGatewayHealth] = useState<HealthPayload | null>(null);
  const [gatewayError, setGatewayError] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState<boolean>(() => wsHub.isConnected());

  const [assistants, setAssistants] = useState<GatewayAssistant[]>([]);
  const [assistantsLoading, setAssistantsLoading] = useState(true);
  const [assistantsError, setAssistantsError] = useState<string | null>(null);

  const [overview, setOverview] = useState<PlatformMetricsOverview | null>(null);
  const [timeseries, setTimeseries] = useState<MetricsTimeseriesPoint[]>([]);
  const [metricsLoading, setMetricsLoading] = useState(true);
  const [metricsError, setMetricsError] = useState<string | null>(null);

  const [auditLogs, setAuditLogs] = useState<AuditEventRecord[]>([]);
  const [auditTotal, setAuditTotal] = useState<number>(0);
  const [auditLoading, setAuditLoading] = useState(true);
  const [auditError, setAuditError] = useState<string | null>(null);

  const wsRefreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadHealth = useCallback(async () => {
    try {
      setGatewayError(null);
      const data = await getHealth();
      setGatewayHealth(data);
    } catch (err) {
      setGatewayError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  const loadAssistants = useCallback(async () => {
    setAssistantsLoading(true);
    setAssistantsError(null);
    try {
      const payload = await getAssistants();
      setAssistants(payload.assistants ?? []);
    } catch (err) {
      setAssistantsError(err instanceof Error ? err.message : String(err));
    } finally {
      setAssistantsLoading(false);
    }
  }, []);

  const loadMetrics = useCallback(async (targetRange: MetricsTimeRange) => {
    setMetricsLoading(true);
    setMetricsError(null);
    try {
      const [overviewRes, timeseriesRes] = await Promise.all([
        getMetricsOverview(targetRange),
        getMetricsTimeseries(targetRange),
      ]);
      setOverview(overviewRes);
      setTimeseries(timeseriesRes.points);
    } catch (err) {
      setMetricsError(
        err instanceof Error ? err.message : '无法加载可观测度量大盘数据',
      );
    } finally {
      setMetricsLoading(false);
    }
  }, []);

  const loadAuditTrail = useCallback(
    async (category: AuditEventCategory | '') => {
      setAuditLoading(true);
      setAuditError(null);
      try {
        const res = await getAuditLogs({
          limit: 15,
          ...(category ? { category } : {}),
        });
        setAuditLogs(res.items);
        setAuditTotal(res.total);
      } catch (err) {
        setAuditError(
          err instanceof Error ? err.message : '无法加载实时审计流水',
        );
      } finally {
        setAuditLoading(false);
      }
    },
    [],
  );

  const refreshAll = useCallback(() => {
    void loadHealth();
    void loadAssistants();
    void loadMetrics(range);
    void loadAuditTrail(auditCategory);
  }, [loadHealth, loadAssistants, loadMetrics, loadAuditTrail, range, auditCategory]);

  useEffect(() => {
    void loadHealth();
    const interval = setInterval(() => {
      void loadHealth();
    }, 30_000);
    return () => clearInterval(interval);
  }, [loadHealth]);

  useEffect(() => {
    void loadAssistants();
  }, [loadAssistants]);

  useEffect(() => {
    void loadMetrics(range);
  }, [loadMetrics, range]);

  useEffect(() => {
    void loadAuditTrail(auditCategory);
  }, [loadAuditTrail, auditCategory]);

  useEffect(() => {
    if (
      location.pathname !== '/dashboard' ||
      !(location.state as { refreshAssistants?: boolean })?.refreshAssistants
    ) {
      return;
    }
    void loadAssistants();
    navigate(location.pathname, { replace: true, state: {} });
  }, [location.pathname, location.state, navigate, loadAssistants]);

  // Subscribe to wsHub (`node.updated`, `orchestration.updated`, `experience.distilled`) for live observability refresh
  useEffect(() => {
    const scheduleLiveRefresh = () => {
      if (wsRefreshTimerRef.current) {
        clearTimeout(wsRefreshTimerRef.current);
      }
      wsRefreshTimerRef.current = setTimeout(() => {
        void loadMetrics(range);
        void loadAuditTrail(auditCategory);
        void loadAssistants();
      }, 350);
    };

    const unsubConn = wsHub.onConnectionChange((online) => {
      setWsConnected(online);
    });
    const unsubNode = wsHub.subscribe('node.updated', scheduleLiveRefresh);
    const unsubOrch = wsHub.subscribe('orchestration.updated', scheduleLiveRefresh);
    const unsubExp = wsHub.subscribe('experience.distilled', scheduleLiveRefresh);

    return () => {
      if (wsRefreshTimerRef.current) {
        clearTimeout(wsRefreshTimerRef.current);
      }
      unsubConn();
      unsubNode();
      unsubOrch();
      unsubExp();
    };
  }, [range, auditCategory, loadMetrics, loadAuditTrail, loadAssistants]);

  const selectedAssistant = selectedAssistantId
    ? assistants.find((a) => a.id === selectedAssistantId) ?? null
    : null;

  const nodesMetric = overview?.nodes;
  const deliveryMetric = overview?.delivery;
  const reuseMetric = overview?.reuse;
  const assistantMetric = overview?.assistants;

  const totalSharedAssets =
    (reuseMetric?.activeMcpAssets ?? 0) +
    (reuseMetric?.activeSkillAssets ?? 0) +
    (reuseMetric?.totalExperiences ?? 0);

  const kpiCards = [
    {
      label: '多终端闲时有效利用率',
      value: overview ? formatPct(nodesMetric?.effectiveUtilizationPct) : '—',
      sub: overview
        ? `${nodesMetric?.onlineNodes ?? 0}/${nodesMetric?.totalNodes ?? 0} 在线 · ${nodesMetric?.idleReadyNodes ?? 0} 闲时待命 · 抢占让出 ${nodesMetric?.totalPreemptions ?? 0} 次`
        : '正在同步节点遥测...',
      badge: overview
        ? `闲时窗口 ${formatPct(nodesMetric?.idleWindowSharePct)}`
        : '遥测采样',
      icon: Cpu,
      color: 'from-cyan-500/15 to-cyan-600/5',
      border: 'border-cyan-500/20',
      accent: 'text-cyan-400',
      badgeBg: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/20',
    },
    {
      label: '平均工程交付耗时 & 质检',
      value: overview
        ? formatDeliveryDuration(deliveryMetric?.avgDeliveryDurationMs)
        : '—',
      sub: overview
        ? `一次质检通过 ${formatPct(deliveryMetric?.firstPassQaRatePct)} · 返修收敛 ${formatPct(deliveryMetric?.reworkRecoveryRatePct)}`
        : '正在同步质检统计...',
      badge: overview
        ? `派单 ${deliveryMetric?.totalDispatches ?? 0} 次`
        : 'Auto-QA',
      icon: Clock,
      color: 'from-violet-500/15 to-violet-600/5',
      border: 'border-violet-500/20',
      accent: 'text-violet-400',
      badgeBg: 'bg-violet-500/10 text-violet-300 border-violet-500/20',
    },
    {
      label: 'MCP / Skills 与经验复用',
      value: overview ? `${totalSharedAssets} 项` : '—',
      sub: overview
        ? `按单挂载 ${reuseMetric?.totalAssetMounts ?? 0} 次 · 经验前置注入 ${reuseMetric?.totalExperienceHits ?? 0} 次`
        : '正在同步复用飞轮...',
      badge: overview
        ? `返修沉淀 ${reuseMetric?.reworkRecoveredExperiences ?? 0} 条`
        : '经验复利',
      icon: Layers,
      color: 'from-emerald-500/15 to-emerald-600/5',
      border: 'border-emerald-500/20',
      accent: 'text-emerald-400',
      badgeBg: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
    },
    {
      label: '隔离执行 0 冲突交付',
      value: overview ? `${deliveryMetric?.settledTasks ?? 0} 项` : '—',
      sub: overview
        ? `合并零冲突率 ${formatPct(deliveryMetric?.zeroConflictMergeRatePct)} · ${assistantMetric?.activeSessions ?? 0} 活跃会话`
        : '正在同步交付回执...',
      badge: overview
        ? `共 ${deliveryMetric?.totalRuns ?? 0} 批次`
        : 'Worktree',
      icon: GitMerge,
      color: 'from-amber-500/15 to-amber-600/5',
      border: 'border-amber-500/20',
      accent: 'text-amber-400',
      badgeBg: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
    },
  ];

  const regularExperienceCount = Math.max(
    0,
    (reuseMetric?.totalExperiences ?? 0) -
      (reuseMetric?.reworkRecoveredExperiences ?? 0),
  );

  const assetBreakdown = [
    {
      name: '活跃 MCP 工具资产',
      count: reuseMetric?.activeMcpAssets ?? 0,
      fill: '#8b5cf6',
    },
    {
      name: '活跃 Skills 技能资产',
      count: reuseMetric?.activeSkillAssets ?? 0,
      fill: '#22d3ee',
    },
    {
      name: '返修收敛高价值经验',
      count: reuseMetric?.reworkRecoveredExperiences ?? 0,
      fill: '#f59e0b',
    },
    {
      name: '常规实战防坑经验',
      count: regularExperienceCount,
      fill: '#34d399',
    },
  ];

  const pieSlices = assetBreakdown.filter((item) => item.count > 0);
  const hasTimeseriesActivity = timeseries.some(
    (pt) =>
      pt.dispatchesCount > 0 ||
      pt.settledCount > 0 ||
      pt.reworkCount > 0 ||
      pt.experienceHits > 0 ||
      pt.avgUtilizationPct > 0,
  );

  const isPlatformEmpty =
    !metricsLoading &&
    !metricsError &&
    overview !== null &&
    overview.nodes.totalNodes === 0 &&
    overview.delivery.totalDispatches === 0 &&
    totalSharedAssets === 0;

  return (
    <div className="p-6 space-y-6 min-h-full">
      {/* Gateway, OpenClaw & WS Hub Live Status Bar */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/50 border border-slate-700/40">
            {gatewayError ? (
              <WifiOff size={14} className="text-red-400" />
            ) : gatewayHealth?.ok ? (
              <Wifi size={14} className="text-emerald-400" />
            ) : (
              <WifiOff size={14} className="text-slate-500" />
            )}
            <span className="text-xs text-slate-300">
              {gatewayError
                ? `网关不可用: ${gatewayError}`
                : gatewayHealth?.ok
                  ? (() => {
                      const oc = gatewayHealth.openClaw;
                      const assistantLabel = oc?.platformConnected
                        ? '平台配置助手'
                        : oc?.connected
                          ? '个人本地助手'
                          : '未连接';
                      const detail =
                        oc?.platformConnected && oc?.platformUrl
                          ? `${oc.url ?? '—'} (主) · ${oc.platformUrl} (平台)`
                          : oc?.url ?? '—';
                      return `网关正常 · ${assistantLabel}${
                        oc?.connected || oc?.platformConnected
                          ? ` · ${detail}`
                          : ''
                      }`;
                    })()
                  : '正在检查网关连接…'}
            </span>
          </div>

          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs ${
              wsConnected
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                : 'bg-amber-500/10 text-amber-300 border-amber-500/25'
            }`}
          >
            <Radio size={13} />
            <span>
              {wsConnected
                ? '实时遥测订阅已连接 (node / orchestration / experience)'
                : 'WS 实时通道自动重连中…'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex gap-1 bg-slate-800/60 p-0.5 rounded-xl border border-slate-700/40">
            {METRICS_TIME_RANGES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 text-xs rounded-lg transition-all ${
                  range === r
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                近 {r}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={refreshAll}
            className="px-3 py-1.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-slate-300 border border-slate-700/40 text-xs flex items-center gap-1.5"
          >
            <RefreshCw
              size={13}
              className={metricsLoading || auditLoading ? 'animate-spin' : ''}
            />
            刷新大盘
          </button>
        </div>
      </div>

      {/* Page Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-white flex items-center gap-3">
            工程效能可观测大盘
            <span className="flex items-center gap-1.5 text-xs px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              可核验实测指标
            </span>
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            多终端闲时算力调度 · Auto-QA 一次通过与返修收敛 · 企业级 MCP/Skills 与防坑经验复利追踪
            {overview?.generatedAt
              ? ` · 更新于 ${new Date(overview.generatedAt).toLocaleTimeString()}`
              : ''}
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => navigate('/workspace')}
            className="flex items-center gap-2 bg-slate-800/70 hover:bg-slate-800 text-cyan-300 border border-cyan-500/30 px-4 py-2.5 rounded-xl text-sm transition-all"
          >
            <Terminal size={15} /> 协作工作台
          </button>
          <button
            type="button"
            onClick={() => navigate('/dashboard/assistants/new')}
            className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-cyan-400 hover:from-cyan-400 hover:to-cyan-300 text-slate-900 px-5 py-2.5 rounded-xl text-sm font-medium transition-all shadow-lg shadow-cyan-500/20 active:scale-[0.98]"
          >
            <Plus size={16} /> 接入新助手
          </button>
        </div>
      </div>

      {/* Explicit Metrics Error Banner (Zero Silent Mock Fallback) */}
      {metricsError && (
        <div className="rounded-2xl border border-red-500/35 bg-red-500/10 p-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2.5 text-sm text-red-200">
            <AlertTriangle size={18} className="text-red-400 flex-shrink-0" />
            <span>
              获取可观测度量大盘失败（`/api/metrics/overview` & `/api/metrics/timeseries`）：
              {metricsError}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void loadMetrics(range)}
            className="px-3.5 py-1.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-100 border border-red-500/35 text-xs flex items-center gap-1.5"
          >
            <RefreshCw size={12} /> 重试拉取度量
          </button>
        </div>
      )}

      {/* Guided Empty State Banner when fresh database has 0 nodes & 0 dispatches */}
      {isPlatformEmpty && (
        <div className="rounded-2xl border border-cyan-500/25 bg-cyan-500/5 p-5 flex items-center justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <div className="text-sm text-cyan-200 font-medium flex items-center gap-2">
              <Sparkles size={15} className="text-cyan-400" />
              暂无运行记录，前往协作工作台或集群接入节点
            </div>
            <p className="text-xs text-slate-400">
              当前统计周期内尚未产生节点心跳采样或编排派单记录。接入多终端执行节点或发起一次 DAG 编排任务后，所有量化提效指标与审计流水将自动实时刷新。
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/cluster')}
              className="px-3.5 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700/60 text-xs flex items-center gap-1.5"
            >
              <Server size={13} className="text-cyan-400" /> 集群接入节点
            </button>
            <button
              type="button"
              onClick={() => navigate('/workspace')}
              className="px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/35 text-xs flex items-center gap-1.5"
            >
              <Terminal size={13} /> 前往协作工作台
            </button>
          </div>
        </div>
      )}

      {/* Top 4 Engineering Efficiency KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06, type: 'spring', stiffness: 210 }}
            className={`relative bg-gradient-to-br ${card.color} border ${card.border} rounded-2xl p-5 backdrop-blur-sm overflow-hidden group transition-all`}
          >
            <div
              className={`absolute -top-8 -right-8 w-24 h-24 rounded-full blur-2xl opacity-25 ${card.accent.replace(
                'text-',
                'bg-',
              )} group-hover:opacity-45 transition-opacity`}
            />
            <div className="flex items-start justify-between mb-3 relative gap-2">
              <div className="w-10 h-10 rounded-xl bg-slate-900/60 flex items-center justify-center border border-slate-700/40">
                <card.icon size={18} className={card.accent} />
              </div>
              <span
                className={`text-[11px] px-2.5 py-0.5 rounded-full border ${card.badgeBg}`}
              >
                {card.badge}
              </span>
            </div>
            <div className="text-2xl font-semibold text-white mb-1 relative tabular-nums">
              {card.value}
            </div>
            <div className="text-xs text-slate-300 font-medium relative">
              {card.label}
            </div>
            <div className="text-[11px] mt-1.5 text-slate-400 leading-relaxed relative">
              {card.sub}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts Row: Real Timeseries + Shared Asset & Experience Composition */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Delivery & Experience Flywheel Timeseries */}
        <div className="lg:col-span-2 glass glass-border rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
            <div>
              <h3 className="text-white flex items-center gap-2">
                工程派单、质检收敛与经验命中趋势
                <Sparkles size={14} className="text-cyan-400/70" />
              </h3>
              <p className="text-slate-500 text-xs mt-0.5">
                实连 `/api/metrics/timeseries?range={range}` · 追踪派单数、0 冲突结算数、Auto-QA 返修数与防坑经验命中数
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-400 flex-wrap">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                派单数
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                结算数
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                返修数
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-violet-400" />
                经验命中
              </span>
            </div>
          </div>

          {metricsLoading && timeseries.length === 0 ? (
            <div className="h-[220px] flex items-center justify-center gap-2 text-slate-500 text-sm">
              <div className="w-5 h-5 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
              <span>正在加载时序趋势…</span>
            </div>
          ) : timeseries.length === 0 || !hasTimeseriesActivity ? (
            <div className="h-[220px] rounded-xl border border-slate-800/80 bg-slate-900/40 flex flex-col items-center justify-center text-center p-6 space-y-3">
              <div className="text-sm text-slate-300">
                暂无运行记录，前往协作工作台或集群接入节点
              </div>
              <p className="text-xs text-slate-500 max-w-md">
                近 {range} 内尚无派单结算或经验前置注入事件，完成真实任务派发后将按时间桶绘制曲线。
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/workspace')}
                  className="px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-xs"
                >
                  前往协作工作台
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/cluster')}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs"
                >
                  集群接入节点
                </button>
              </div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={timeseries}>
                <defs>
                  <linearGradient id="dispatchGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="settledGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#34d399" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expHitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#1e293b"
                  vertical={false}
                />
                <XAxis
                  dataKey="bucketLabel"
                  tick={{ fill: '#64748b', fontSize: 11 }}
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
                    boxShadow: '0 10px 40px rgba(0,0,0,0.4)',
                    fontSize: 12,
                  }}
                  labelStyle={{ color: '#e2e8f0', marginBottom: 4 }}
                />
                <Area
                  type="monotone"
                  name="派单数"
                  dataKey="dispatchesCount"
                  stroke="#22d3ee"
                  strokeWidth={2}
                  fill="url(#dispatchGrad)"
                />
                <Area
                  type="monotone"
                  name="结算数"
                  dataKey="settledCount"
                  stroke="#34d399"
                  strokeWidth={2}
                  fill="url(#settledGrad)"
                />
                <Area
                  type="monotone"
                  name="返修数"
                  dataKey="reworkCount"
                  stroke="#f59e0b"
                  strokeWidth={1.8}
                  fillOpacity={0}
                />
                <Area
                  type="monotone"
                  name="经验命中数"
                  dataKey="experienceHits"
                  stroke="#8b5cf6"
                  strokeWidth={2}
                  fill="url(#expHitGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Shared MCP / Skills & Anti-Pitfall Experiences Composition */}
        <div className="glass glass-border rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-white">共享资产与防坑经验构成</h3>
              <button
                type="button"
                onClick={() => navigate('/insights')}
                className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-0.5"
              >
                经验库 <ArrowRight size={12} />
              </button>
            </div>
            <p className="text-slate-500 text-xs mb-3">
              企业级零残留挂载资产 & 自动蒸馏实战经验
            </p>
          </div>

          {pieSlices.length === 0 ? (
            <div className="py-8 px-4 rounded-xl border border-slate-800/80 bg-slate-900/40 text-center space-y-2.5 my-auto">
              <div className="text-xs text-slate-300">
                当前租户暂无已登记的 MCP / Skills 或防坑经验
              </div>
              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('/ecosystem')}
                  className="px-3 py-1.5 rounded-lg bg-violet-500/15 hover:bg-violet-500/25 text-violet-300 border border-violet-500/30 text-xs"
                >
                  注册 MCP / Skills
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/insights')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs"
                >
                  沉淀防坑经验
                </button>
              </div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={135}>
              <PieChart>
                <Pie
                  data={pieSlices}
                  cx="50%"
                  cy="50%"
                  innerRadius={36}
                  outerRadius={56}
                  paddingAngle={4}
                  dataKey="count"
                  strokeWidth={0}
                >
                  {pieSlices.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: '#0f172a',
                    border: '1px solid #1e293b',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                  itemStyle={{ color: '#e2e8f0' }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}

          <div className="space-y-2 mt-3">
            {assetBreakdown.map((item) => {
              const pct =
                totalSharedAssets > 0
                  ? Math.round((item.count / totalSharedAssets) * 100)
                  : 0;
              return (
                <div key={item.name} className="flex items-center gap-2 text-xs">
                  <div
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{
                      background: item.fill,
                      boxShadow: `0 0 6px ${item.fill}50`,
                    }}
                  />
                  <span className="text-slate-400 flex-1 truncate text-[11px]">
                    {item.name}
                  </span>
                  <div className="w-20 h-[4px] bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, background: item.fill }}
                    />
                  </div>
                  <span className="text-slate-200 w-10 text-right tabular-nums font-mono text-[11px]">
                    {item.count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Split: Verifiable Real-time Audit Trail + Connected AI Assistants */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Verifiable Audit Trail (`GET /api/metrics/audit-logs`) */}
        <div className="xl:col-span-7 glass glass-border rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-700/30 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <ShieldCheck size={17} className="text-emerald-400" />
              <div>
                <h3 className="text-white text-sm font-medium flex items-center gap-2">
                  实时可核验审计流水 (Audit Trail)
                  <span className="text-[11px] font-mono text-slate-500">
                    共 {auditTotal} 条
                  </span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  节点心跳抢占、沙箱派单、Auto-QA 返修、零残留资产挂载与防坑经验命中全链路留痕
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              <button
                type="button"
                onClick={() => setAuditCategory('')}
                className={`px-2.5 py-1 rounded-lg text-[11px] transition-colors ${
                  auditCategory === ''
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                    : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                全部
              </button>
              {AUDIT_EVENT_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setAuditCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] transition-colors ${
                    auditCategory === cat
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                      : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {auditCategoryLabel[cat]}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 flex-1 max-h-[420px] overflow-y-auto space-y-2.5">
            {auditError ? (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 flex items-center justify-between gap-3 text-xs text-red-200">
                <span className="flex items-center gap-2">
                  <AlertTriangle size={15} className="text-red-400 flex-shrink-0" />
                  加载审计流水失败：{auditError}
                </span>
                <button
                  type="button"
                  onClick={() => void loadAuditTrail(auditCategory)}
                  className="px-2.5 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-100 border border-red-500/30"
                >
                  重试
                </button>
              </div>
            ) : auditLoading && auditLogs.length === 0 ? (
              <div className="py-12 flex items-center justify-center gap-2 text-slate-500 text-xs">
                <div className="w-4 h-4 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                <span>正在同步审计流水…</span>
              </div>
            ) : auditLogs.length === 0 ? (
              <div className="py-10 px-4 rounded-xl border border-slate-800/70 bg-slate-900/30 text-center space-y-3">
                <FileCheck2 size={22} className="text-slate-600 mx-auto" />
                <div className="text-xs text-slate-300">
                  暂无运行记录，前往协作工作台或集群接入节点
                </div>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('/workspace')}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-xs"
                  >
                    前往协作工作台
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/cluster')}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                  >
                    集群接入节点
                  </button>
                </div>
              </div>
            ) : (
              auditLogs.map((ev) => {
                const sev =
                  auditSeverityStyle[ev.severity] ?? auditSeverityStyle.info;
                return (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-slate-800/80 bg-slate-900/50 hover:border-slate-700/80 p-3 text-xs space-y-1.5 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-1.5 py-0.5 rounded border text-[10px] font-mono ${sev.badge}`}
                        >
                          {sev.label}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">
                          {auditCategoryLabel[ev.category] ?? ev.category}
                        </span>
                        <span className="font-mono text-cyan-300 text-[11px]">
                          {ev.action}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 font-mono">
                        {new Date(ev.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-slate-200 leading-relaxed">
                      {ev.summary}
                    </div>
                    {(ev.runId || ev.taskId || ev.dispatchId || ev.nodeId) && (
                      <div className="flex items-center gap-2 flex-wrap pt-0.5 font-mono text-[10px] text-slate-400">
                        {ev.nodeId && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-300">
                            node:{ev.nodeId}
                          </span>
                        )}
                        {ev.runId && (
                          <button
                            type="button"
                            onClick={() => navigate(`/workspace/${ev.runId}`)}
                            className="px-1.5 py-0.5 rounded bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/20"
                          >
                            run:{ev.runId}
                          </button>
                        )}
                        {ev.taskId && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-800/80">
                            task:{ev.taskId}
                          </span>
                        )}
                        {ev.dispatchId && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-800/80">
                            dispatch:{ev.dispatchId}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Registered AI Assistants Live Table (`GET /api/assistants`) */}
        <div className="xl:col-span-5 glass glass-border rounded-2xl overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/30">
            <div className="flex items-center gap-2.5">
              <h3 className="text-white text-sm font-medium">已接入 AI 助手</h3>
              <span className="text-xs text-slate-500">
                {assistantMetric
                  ? `${assistantMetric.onlineAssistants}/${assistantMetric.totalAssistants} 在线`
                  : `${assistants.length} 个助手`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/dashboard/assistants')}
              className="flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 transition-colors group"
            >
              管理全部{' '}
              <ArrowRight
                size={13}
                className="group-hover:translate-x-0.5 transition-transform"
              />
            </button>
          </div>

          <div className="overflow-x-auto flex-1">
            {assistantsError ? (
              <div className="p-5 flex items-center justify-between gap-2 text-amber-300 bg-amber-500/10 border-b border-slate-800/40 text-xs">
                <span className="flex items-center gap-2">
                  <AlertTriangle size={16} />
                  加载助手列表失败：{assistantsError}
                </span>
                <button
                  type="button"
                  onClick={() => void loadAssistants()}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-100"
                >
                  重试
                </button>
              </div>
            ) : assistantsLoading ? (
              <div className="px-5 py-12 flex items-center justify-center gap-2 text-slate-500 text-xs">
                <div className="w-4 h-4 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                <span>加载助手状态…</span>
              </div>
            ) : assistants.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <div className="text-xs text-slate-400">
                  尚未登记任何 AI 助手实例
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/assistants/new')}
                  className="px-3.5 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-xs"
                >
                  立即登记助手
                </button>
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-800/40">
                    {['助手实例', '接入通道', '实时状态', '操作'].map((h) => (
                      <th
                        key={h}
                        className="text-left px-4 py-3 text-[11px] text-slate-500 uppercase tracking-wider whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {assistants.map((asst) => (
                    <tr
                      key={asst.id}
                      className={`border-b border-slate-800/30 transition-all cursor-pointer ${
                        hoveredAssistant === asst.id
                          ? 'bg-slate-800/30'
                          : 'hover:bg-slate-800/20'
                      }`}
                      onMouseEnter={() => setHoveredAssistant(asst.id)}
                      onMouseLeave={() => setHoveredAssistant(null)}
                      onClick={() => setSelectedAssistantId(asst.id)}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-slate-800/80 flex items-center justify-center text-sm border border-slate-700/30">
                            {providerIcon[asst.provider] ?? '🤖'}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs text-slate-200 truncate">
                              {asst.name}
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono truncate">
                              {asst.id}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-[11px] text-slate-400 px-2 py-0.5 bg-slate-800/60 rounded-lg font-mono">
                          {asst.provider}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11px] px-2.5 py-0.5 rounded-full border ${
                            statusBg[asst.status] ?? statusBg.offline
                          }`}
                        >
                          <Circle
                            size={5}
                            className={`fill-current ${
                              statusColor[asst.status] ?? statusColor.offline
                            }`}
                          />
                          {statusLabel[asst.status] ?? statusLabel.offline}
                        </span>
                      </td>
                      <td
                        className="px-4 py-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/dashboard/training/${asst.id}`)
                            }
                            className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/10"
                            title="进入训练场演练"
                          >
                            <Target size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/dashboard/assistants/${asst.id}/config`)
                            }
                            className="p-1.5 rounded-lg text-slate-400 hover:text-violet-300 hover:bg-violet-500/10"
                            title="编辑助手配置"
                          >
                            <Settings size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Assistant Detail Drawer (Gateway Native Info, Zero Static Mock) */}
      <AnimatePresence>
        {selectedAssistant && (
          <AssistantDetailDrawer
            assistant={{
              id: selectedAssistant.id,
              name: selectedAssistant.name,
              deviceType:
                selectedAssistant.provider === 'openclaw' ? 'openclaw' : 'pc',
              status: selectedAssistant.status,
              role: '-',
              did: selectedAssistant.id,
              lastActive: '实时心跳监控中',
              isDelisted: selectedAssistant.isDelisted,
            }}
            detail={null}
            onClose={() => setSelectedAssistantId(null)}
            onNavigateToTraining={(id) => {
              setSelectedAssistantId(null);
              navigate(`/dashboard/training/${id}`);
            }}
            onEditConfig={(id) => {
              setSelectedAssistantId(null);
              navigate(`/dashboard/assistants/${id}/config`);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

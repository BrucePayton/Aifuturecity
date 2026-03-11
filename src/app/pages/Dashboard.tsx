import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router';
import {
  Bot, Zap, TrendingUp, Circle, Plus, ArrowRight,
  Activity, Coins, AlertTriangle,
  Sparkles, ArrowUpRight, ArrowDownRight, Wifi, WifiOff,
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line,
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import {
  tokenChartData, skillDistribution, DeviceType,
  assistantDetails,
} from '../data/mockData';
import { AssistantDetailDrawer } from '../components/AssistantDetailDrawer';
import { getHealth, getAssistants, type HealthPayload, type GatewayAssistant } from '../api/gateway';

const deviceIcon: Record<DeviceType, string> = {
  pc: '💻', mobile: '📱', 'raspberry-pi': '🍓', car: '🚗', camera: '📷', openclaw: '🧩',
};
const providerIcon: Record<GatewayAssistant['provider'], string> = {
  openclaw: '🧩', sdk: '💻', pc: '💻', custom: '🔧',
};
const statusColor: Record<string, string> = {
  online: 'text-emerald-400', offline: 'text-slate-500', tasking: 'text-cyan-400', warning: 'text-amber-400',
};
const statusBg: Record<string, string> = {
  online: 'bg-emerald-400/10 text-emerald-400 border-emerald-400/20',
  offline: 'bg-slate-700/50 text-slate-500 border-slate-600/20',
  tasking: 'bg-cyan-400/10 text-cyan-400 border-cyan-400/20',
  warning: 'bg-amber-400/10 text-amber-400 border-amber-400/20',
};
const statusLabel: Record<string, string> = { online: '在线', offline: '离线', tasking: '任务中', warning: '警告' };

const statCards = [
  { label: '接入 AI 助手', value: 12, suffix: '', sub: '8 在线 · 4 离线', icon: Bot, color: 'from-cyan-500/15 to-cyan-600/5', border: 'border-cyan-500/15', accent: 'text-cyan-400', trend: '+2', trendUp: true },
  { label: '24h Token 消耗', value: 2.43, suffix: 'M', sub: '↑ 8.4% vs 昨日', icon: Zap, color: 'from-violet-500/15 to-violet-600/5', border: 'border-violet-500/15', accent: 'text-violet-400', trend: '+8.4%', trendUp: true },
  { label: '活跃会话', value: 7, suffix: '', sub: '3 工作区运行中', icon: Activity, color: 'from-emerald-500/15 to-emerald-600/5', border: 'border-emerald-500/15', accent: 'text-emerald-400', trend: '+3', trendUp: true },
  { label: '今日预估收益', value: 0.48, suffix: ' ETH', sub: '≈ ¥10,243', icon: Coins, color: 'from-amber-500/15 to-amber-600/5', border: 'border-amber-500/15', accent: 'text-amber-400', trend: '+12%', trendUp: true },
];

function useAnimatedNumber(target: number, duration = 1200) {
  const [value, setValue] = useState(0);
  const frameRef = useRef<number>(0);
  useEffect(() => {
    const startTime = Date.now();
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(target * eased);
      if (progress < 1) frameRef.current = requestAnimationFrame(animate);
    };
    frameRef.current = requestAnimationFrame(animate);
    return () => { if (frameRef.current) cancelAnimationFrame(frameRef.current); };
  }, [target, duration]);
  return value;
}

function AnimatedStat({ target, suffix, decimals = 0 }: { target: number; suffix: string; decimals?: number }) {
  const value = useAnimatedNumber(target);
  return <>{decimals > 0 ? value.toFixed(decimals) : Math.round(value)}{suffix}</>;
}

const miniSparkData = [3, 5, 4, 6, 5, 7, 6, 8, 7, 9];

export function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [chartRange, setChartRange] = useState<'7d' | '30d'>('7d');
  const [hoveredAssistant, setHoveredAssistant] = useState<string | null>(null);
  const [selectedAssistantId, setSelectedAssistantId] = useState<string | null>(null);
  const [gatewayHealth, setGatewayHealth] = useState<HealthPayload | null>(null);
  const [gatewayError, setGatewayError] = useState<string | null>(null);
  const [assistants, setAssistants] = useState<GatewayAssistant[]>([]);
  const [assistantsLoading, setAssistantsLoading] = useState(true);
  const [assistantsError, setAssistantsError] = useState<string | null>(null);

  useEffect(() => {
    const fetchHealth = () => {
      getHealth()
        .then(setGatewayHealth)
        .catch((err) => setGatewayError(err instanceof Error ? err.message : String(err)));
    };
    fetchHealth();
    const interval = setInterval(fetchHealth, 30_000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    setAssistantsLoading(true);
    setAssistantsError(null);
    getAssistants()
      .then((p) => setAssistants(p.assistants ?? []))
      .catch((err) => setAssistantsError(err instanceof Error ? err.message : String(err)))
      .finally(() => setAssistantsLoading(false));
  }, []);

  useEffect(() => {
    if (location.pathname !== '/dashboard' || !(location.state as { refreshAssistants?: boolean })?.refreshAssistants) return;
    setAssistantsLoading(true);
    setAssistantsError(null);
    getAssistants()
      .then((p) => setAssistants(p.assistants ?? []))
      .catch((err) => setAssistantsError(err instanceof Error ? err.message : String(err)))
      .finally(() => setAssistantsLoading(false));
    navigate(location.pathname, { replace: true, state: {} });
  }, [location.pathname, location.state, navigate]);

  const selectedAssistant = selectedAssistantId ? assistants.find((a) => a.id === selectedAssistantId) ?? null : null;
  const selectedDetail = selectedAssistantId ? assistantDetails[selectedAssistantId] ?? null : null;

  return (
    <div className="p-6 space-y-6 min-h-full">
      {/* Gateway & OpenClaw status（契约：平台配置助手 / 个人本地助手 / 未连接） */}
      <div className="flex items-center gap-4 flex-wrap">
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
                    const detail = oc?.platformConnected && oc?.platformUrl
                      ? `${oc.url ?? '—'} (主) · ${oc.platformUrl} (平台)`
                      : oc?.url ?? '—';
                    return `网关正常 · ${assistantLabel}${oc?.connected || oc?.platformConnected ? ` · ${detail}` : ''}`;
                  })()
                : '正在检查…'}
          </span>
        </div>
      </div>

      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-white flex items-center gap-3">
            控制台仪表盘
            <span className="flex items-center gap-1.5 text-xs px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              实时
            </span>
          </h1>
          <p className="text-slate-500 text-sm mt-1">欢迎回来，Alice · 今日 2026-03-01</p>
        </div>
        <button
          onClick={() => navigate('/dashboard/assistants/new')}
          className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-cyan-400 hover:from-cyan-400 hover:to-cyan-300 text-slate-900 px-5 py-2.5 rounded-xl text-sm transition-all shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 active:scale-[0.98]"
        >
          <Plus size={16} /> 接入新助手
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-4 gap-4">
        {statCards.map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08, type: 'spring', stiffness: 200 }}
            className={`relative bg-gradient-to-br ${card.color} border ${card.border} rounded-2xl p-5 backdrop-blur-sm overflow-hidden group hover:border-opacity-50 transition-all`}
          >
            <div className={`absolute -top-8 -right-8 w-24 h-24 rounded-full blur-2xl opacity-30 ${card.accent.replace('text-', 'bg-')} group-hover:opacity-50 transition-opacity`} />
            <div className="flex items-start justify-between mb-3 relative">
              <div className="w-10 h-10 rounded-xl bg-slate-800/50 flex items-center justify-center border border-slate-700/30">
                <card.icon size={18} className={card.accent} />
              </div>
              <div className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${card.trendUp ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                {card.trendUp ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
                {card.trend}
              </div>
            </div>
            <div className="text-2xl text-white mb-1 relative tabular-nums">
              <AnimatedStat target={card.value} suffix={card.suffix} decimals={card.suffix === 'M' || card.suffix === ' ETH' ? 2 : 0} />
            </div>
            <div className="text-xs text-slate-400 relative">{card.label}</div>
            <div className={`text-[11px] mt-1 ${card.accent} opacity-60 relative`}>{card.sub}</div>
            <div className="absolute bottom-3 right-4 flex items-end gap-[2px] h-5 opacity-30">
              {miniSparkData.map((v, idx) => (
                <div key={idx} className={`w-[3px] rounded-full ${card.accent.replace('text-', 'bg-')}`} style={{ height: `${(v / 10) * 100}%` }} />
              ))}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Middle Row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 glass glass-border rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-white flex items-center gap-2">Token 消耗趋势 <Sparkles size={14} className="text-cyan-400/60" /></h3>
              <p className="text-slate-500 text-xs mt-0.5">单位：千 tokens / 天</p>
            </div>
            <div className="flex gap-1 bg-slate-800/50 p-0.5 rounded-lg">
              {(['7d', '30d'] as const).map(r => (
                <button key={r} onClick={() => setChartRange(r)} className={`px-3 py-1.5 text-xs rounded-md transition-all ${chartRange === r ? 'bg-cyan-500/15 text-cyan-400 shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}>{r}</button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={170}>
            <AreaChart data={tokenChartData}>
              <defs>
                <linearGradient id="tokenGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, boxShadow: '0 10px 40px rgba(0,0,0,0.4)' }} labelStyle={{ color: '#94a3b8' }} itemStyle={{ color: '#22d3ee' }} />
              <Area type="monotone" dataKey="tokens" stroke="#22d3ee" strokeWidth={2} fill="url(#tokenGrad)" dot={{ fill: '#22d3ee', strokeWidth: 0, r: 3 }} activeDot={{ r: 5, strokeWidth: 2, stroke: '#22d3ee', fill: '#060b18' }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="glass glass-border rounded-2xl p-5">
          <h3 className="text-white mb-1">工具调用分布</h3>
          <p className="text-slate-500 text-xs mb-3">近 7 天 Top 5 工具</p>
          <ResponsiveContainer width="100%" height={130}>
            <PieChart>
              <Pie data={skillDistribution} cx="50%" cy="50%" innerRadius={36} outerRadius={56} paddingAngle={4} dataKey="value" strokeWidth={0}>
                {skillDistribution.map((entry, index) => (<Cell key={index} fill={entry.fill} />))}
              </Pie>
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12 }} itemStyle={{ color: '#94a3b8' }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 mt-2">
            {skillDistribution.map(item => (
              <div key={item.name} className="flex items-center gap-2 text-xs group">
                <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: item.fill, boxShadow: `0 0 6px ${item.fill}40` }} />
                <span className="text-slate-400 flex-1 truncate font-mono text-[11px]">{item.name}</span>
                <div className="flex-1 h-[3px] bg-slate-800 rounded-full overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${item.value}%` }} transition={{ delay: 0.5, duration: 1, ease: 'easeOut' }} className="h-full rounded-full" style={{ background: item.fill }} />
                </div>
                <span className="text-slate-300 w-8 text-right">{item.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Assistants Table */}
      <div className="glass glass-border rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/30">
          <div className="flex items-center gap-3">
            <h3 className="text-white">AI 助手列表</h3>
            <span className="text-xs text-slate-600">{assistants.length} 个助手</span>
          </div>
          <button onClick={() => navigate('/dashboard/assistants')} className="flex items-center gap-1.5 text-sm text-cyan-400 hover:text-cyan-300 transition-colors group">
            管理全部 <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
        <div className="overflow-x-auto">
          {assistantsError ? (
            <div className="px-5 py-8 flex items-center justify-center gap-2 text-amber-400 bg-amber-500/5 border-b border-slate-800/40">
              <AlertTriangle size={18} />
              <span>加载助手列表失败：{assistantsError}</span>
            </div>
          ) : assistantsLoading ? (
            <div className="px-5 py-12 flex items-center justify-center gap-2 text-slate-500">
              <div className="w-5 h-5 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
              <span>加载中…</span>
            </div>
          ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-800/40">
                {['助手名称', '设备类型', '状态', '当前角色', '会话数', '成功率', '24h Token', '累计收益', ''].map(h => (
                  <th key={h} className="text-left px-5 py-3 text-[11px] text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {assistants.map((asst, i) => (
                <motion.tr
                  key={asst.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.15 + i * 0.05 }}
                  className={`border-b border-slate-800/30 transition-all cursor-pointer ${hoveredAssistant === asst.id ? 'bg-slate-800/30' : 'hover:bg-slate-800/20'}`}
                  onMouseEnter={() => setHoveredAssistant(asst.id)}
                  onMouseLeave={() => setHoveredAssistant(null)}
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-slate-800/80 flex items-center justify-center text-sm border border-slate-700/30">{providerIcon[asst.provider]}</div>
                      <div>
                        <div className="text-sm text-slate-200">{asst.name}</div>
                        <div className="text-[11px] text-slate-600 font-mono">{asst.id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5"><span className="text-xs text-slate-500 px-2 py-0.5 bg-slate-800/50 rounded-lg capitalize">{asst.provider}</span></td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${statusBg[asst.status] ?? statusBg.offline}`}>
                      <Circle size={5} className={`fill-current ${statusColor[asst.status] ?? statusColor.offline}`} />
                      {statusLabel[asst.status] ?? statusLabel.offline}
                    </span>
                  </td>
                  <td className="px-5 py-3.5"><span className="text-slate-600">—</span></td>
                  <td className="px-5 py-3.5 text-sm text-slate-500">—</td>
                  <td className="px-5 py-3.5 text-sm text-slate-500">—</td>
                  <td className="px-5 py-3.5 text-sm text-slate-500">—</td>
                  <td className="px-5 py-3.5 text-sm text-slate-500">—</td>
                  <td className="px-5 py-3.5">
                    <button
                      onClick={(e) => { e.stopPropagation(); setSelectedAssistantId(asst.id); }}
                      className="text-xs text-slate-500 hover:text-cyan-400 transition-colors px-2.5 py-1 rounded-lg hover:bg-cyan-500/5 border border-transparent hover:border-cyan-500/20"
                    >
                      详情
                    </button>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
          )}
        </div>
      </div>

      {/* Revenue Chart */}
      <div className="glass glass-border rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-white">收益趋势</h3>
            <p className="text-slate-500 text-xs mt-0.5">单位：ETH / 天</p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-500">
            <span>本周合计: <span className="text-emerald-400">2.84 ETH</span></span>
            <span>上周: <span className="text-slate-400">2.31 ETH</span></span>
            <span className="text-xs px-2 py-0.5 bg-emerald-500/10 text-emerald-400 rounded-full">+22.9%</span>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={130}>
          <LineChart data={tokenChartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, boxShadow: '0 10px 40px rgba(0,0,0,0.4)' }} labelStyle={{ color: '#94a3b8' }} itemStyle={{ color: '#34d399' }} />
            <Line type="monotone" dataKey="revenue" stroke="#34d399" strokeWidth={2} dot={{ fill: '#34d399', strokeWidth: 0, r: 3 }} activeDot={{ r: 5, strokeWidth: 2, stroke: '#34d399', fill: '#060b18' }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Assistant Detail Drawer */}
      <AnimatePresence>
        {selectedAssistant && (
          <AssistantDetailDrawer
            assistant={{
              id: selectedAssistant.id,
              name: selectedAssistant.name,
              deviceType: selectedAssistant.provider === 'openclaw' ? 'openclaw' : 'pc',
              status: selectedAssistant.status,
              role: '-',
              did: selectedAssistant.id,
              lastActive: '-',
              isDelisted: selectedAssistant.isDelisted,
            }}
            detail={selectedDetail}
            onClose={() => setSelectedAssistantId(null)}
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
import { useState } from 'react';
import {
  X, Circle, Wrench, Shield, User, Coins, Zap, Clock,
  AlertTriangle, CheckCircle2, XCircle, Loader2,
  TrendingUp, DollarSign, Activity, Lock, Target,
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from 'recharts';
import { motion } from 'motion/react';
import type { AssistantDetail, DeviceType } from '../data/mockData';

const deviceIcon: Record<DeviceType, string> = {
  pc: '💻', mobile: '📱', 'raspberry-pi': '🍓', car: '🚗', camera: '📷', openclaw: '🧩',
};
const statusBg: Record<string, string> = {
  online: 'bg-emerald-400/10 text-emerald-400 border-emerald-400/20',
  offline: 'bg-slate-700/50 text-slate-500 border-slate-600/20',
  tasking: 'bg-cyan-400/10 text-cyan-400 border-cyan-400/20',
  warning: 'bg-amber-400/10 text-amber-400 border-amber-400/20',
};
const statusLabel: Record<string, string> = { online: '在线', offline: '离线', tasking: '任务中', warning: '警告' };
const statusDot: Record<string, string> = { online: 'fill-emerald-400 text-emerald-400', offline: 'fill-slate-500 text-slate-500', tasking: 'fill-cyan-400 text-cyan-400', warning: 'fill-amber-400 text-amber-400' };

const severityStyle = {
  critical: { label: 'Critical', color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/15' },
  high:     { label: 'High',     color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/15' },
  medium:   { label: 'Medium',   color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/15' },
};

const toolCategoryColor: Record<string, string> = {
  compute: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/15',
  data: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/15',
  vision: 'bg-violet-500/10 text-violet-400 border-violet-500/15',
  blockchain: 'bg-amber-500/10 text-amber-400 border-amber-500/15',
};

const sessionStatusStyle = {
  success:     { icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  failed:      { icon: XCircle,      color: 'text-red-400',     bg: 'bg-red-500/10' },
  in_progress: { icon: Loader2,      color: 'text-cyan-400',    bg: 'bg-cyan-500/10' },
};

type Props = {
  assistant: { id: string; name: string; deviceType: DeviceType; status: string; role: string; did: string; lastActive: string; isDelisted?: boolean };
  detail: AssistantDetail | null;
  onClose: () => void;
  onEditConfig?: (assistantId: string) => void;
  onOffline?: (assistantId: string) => void;
  onNavigateToTraining?: (assistantId: string) => void;
};

type TabId = 'overview' | 'tools' | 'constraints' | 'persona' | 'sessions';

const tabs: { id: TabId; label: string; icon: typeof Wrench }[] = [
  { id: 'overview', label: '概览', icon: Activity },
  { id: 'persona', label: 'Persona', icon: User },
  { id: 'tools', label: 'Tools', icon: Wrench },
  { id: 'constraints', label: 'Constraints', icon: Shield },
  { id: 'sessions', label: '会话记录', icon: Clock },
];

export function AssistantDetailDrawer({ assistant, detail, onClose, onEditConfig, onOffline, onNavigateToTraining }: Props) {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const hasDetail = detail !== null;

  const costPct = hasDetail ? (detail.costControl.tokenUsedThisMonthM / detail.costControl.monthlyTokenLimitM) * 100 : 0;
  const isWarning = costPct >= 70;

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
        onClick={onClose}
      />
      {/* Drawer */}
      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="fixed right-0 top-0 h-full w-[520px] bg-[#060d1f]/95 backdrop-blur-xl border-l border-slate-700/40 z-50 flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center gap-4 px-6 py-5 border-b border-slate-700/30 flex-shrink-0">
          <div className="w-12 h-12 rounded-2xl bg-slate-800/60 flex items-center justify-center text-xl border border-slate-700/30">
            {deviceIcon[assistant.deviceType]}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-white truncate">{assistant.name}</h3>
              <span className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border ${statusBg[assistant.status]}`}>
                <Circle size={5} className={`fill-current ${statusDot[assistant.status]}`} />
                {statusLabel[assistant.status]}
              </span>
              {assistant.isDelisted && (
                <span className="text-[11px] px-2 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full">已下架</span>
              )}
            </div>
            <div className="flex items-center gap-3 mt-0.5 text-xs text-slate-500">
              <span className="font-mono">{assistant.did}</span>
              <span>·</span>
              <span>{assistant.lastActive}</span>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-800/50 text-slate-500 hover:text-white transition-colors flex-shrink-0">
            <X size={16} />
          </button>
        </div>

        {/* Tab Navigation (only show full tabs when we have detail) */}
        {hasDetail && (
          <div className="flex gap-0.5 px-4 pt-3 pb-0 flex-shrink-0 overflow-x-auto">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs rounded-t-xl transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-slate-800/50 text-cyan-400 border border-slate-700/30 border-b-transparent'
                    : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/20'
                }`}
              >
                <tab.icon size={13} /> {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* === 无详情时仅显示基本信息 === */}
          {!hasDetail && (
            <div className="space-y-4">
              <div className="text-xs text-slate-500">该助手来自网关列表，暂无扩展详情数据。</div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-800/20 border border-slate-700/20 rounded-2xl p-4">
                  <div className="text-[11px] text-slate-500 mb-1">ID</div>
                  <div className="text-sm text-slate-200 font-mono truncate">{assistant.id}</div>
                </div>
                <div className="bg-slate-800/20 border border-slate-700/20 rounded-2xl p-4">
                  <div className="text-[11px] text-slate-500 mb-1">名称</div>
                  <div className="text-sm text-slate-200">{assistant.name}</div>
                </div>
                <div className="bg-slate-800/20 border border-slate-700/20 rounded-2xl p-4">
                  <div className="text-[11px] text-slate-500 mb-1">设备类型</div>
                  <div className="text-sm text-slate-200">{assistant.deviceType}</div>
                </div>
                <div className="bg-slate-800/20 border border-slate-700/20 rounded-2xl p-4">
                  <div className="text-[11px] text-slate-500 mb-1">状态</div>
                  <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${statusBg[assistant.status]}`}>
                    <Circle size={5} className={`fill-current ${statusDot[assistant.status]}`} />
                    {statusLabel[assistant.status]}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* === OVERVIEW === */}
          {hasDetail && activeTab === 'overview' && (
            <>
              {/* Metric Cards */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: '总会话数', value: detail.metrics.sessionsCount, sub: `本周 ${detail.metrics.sessionsThisWeek}`, icon: Activity, accent: 'text-cyan-400', bg: 'bg-cyan-500/8' },
                  { label: '会话成功率', value: `${detail.metrics.successRate}%`, sub: `${detail.metrics.tasksCompleted} 成功 / ${detail.metrics.tasksFailed} 失败`, icon: CheckCircle2, accent: detail.metrics.successRate >= 90 ? 'text-emerald-400' : detail.metrics.successRate >= 80 ? 'text-amber-400' : 'text-red-400', bg: detail.metrics.successRate >= 90 ? 'bg-emerald-500/8' : 'bg-amber-500/8' },
                  { label: '24h Token 消耗', value: `${(detail.metrics.tokens24h / 1000).toFixed(0)}K`, sub: `7日 ${(detail.metrics.tokens7d / 1000000).toFixed(1)}M`, icon: Zap, accent: 'text-violet-400', bg: 'bg-violet-500/8' },
                  { label: '今日成本', value: `${detail.metrics.costToday} ETH`, sub: `本月 ${detail.metrics.costThisMonth} ETH`, icon: DollarSign, accent: 'text-amber-400', bg: 'bg-amber-500/8' },
                  { label: '已结算收益', value: `${detail.metrics.earnedSettled} ETH`, sub: `待结算 ${detail.metrics.earnedPending} ETH`, icon: Coins, accent: 'text-emerald-400', bg: 'bg-emerald-500/8' },
                  { label: '平均会话时长', value: `${detail.metrics.avgSessionDurationMin} min`, sub: `累计 ${detail.metrics.sessionsCount} 个会话`, icon: Clock, accent: 'text-blue-400', bg: 'bg-blue-500/8' },
                ].map(card => (
                  <div key={card.label} className={`${card.bg} border border-slate-700/20 rounded-2xl p-4`}>
                    <div className="flex items-center gap-2 mb-2">
                      <card.icon size={14} className={card.accent} />
                      <span className="text-[11px] text-slate-500">{card.label}</span>
                    </div>
                    <div className={`text-lg text-white tabular-nums`}>{card.value}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{card.sub}</div>
                  </div>
                ))}
              </div>

              {/* Token Trend Mini Chart */}
              <div className="bg-slate-800/20 border border-slate-700/20 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs text-slate-300 flex items-center gap-1.5"><TrendingUp size={13} className="text-cyan-400" /> 7 日 Token 消耗趋势</span>
                  <span className="text-[11px] text-slate-500">单位：千 tokens</span>
                </div>
                <ResponsiveContainer width="100%" height={100}>
                  <AreaChart data={detail.tokenTrend}>
                    <defs>
                      <linearGradient id="detailTokenGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} width={35} />
                    <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 10, fontSize: 11 }} labelStyle={{ color: '#94a3b8' }} itemStyle={{ color: '#22d3ee' }} />
                    <Area type="monotone" dataKey="tokens" stroke="#22d3ee" strokeWidth={1.5} fill="url(#detailTokenGrad)" dot={{ fill: '#22d3ee', strokeWidth: 0, r: 2.5 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Cost Control */}
              <div className={`border rounded-2xl p-4 ${isWarning ? 'bg-amber-500/5 border-amber-500/20' : 'bg-slate-800/20 border-slate-700/20'}`}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs text-slate-300 flex items-center gap-1.5">
                    <Lock size={13} className={isWarning ? 'text-amber-400' : 'text-slate-500'} /> 成本控制
                  </span>
                  {isWarning && (
                    <span className="flex items-center gap-1 text-[10px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/15">
                      <AlertTriangle size={10} /> 接近预警
                    </span>
                  )}
                </div>
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-slate-400">月度 Token 使用</span>
                      <span className="text-slate-300 tabular-nums">{detail.costControl.tokenUsedThisMonthM}M / {detail.costControl.monthlyTokenLimitM}M</span>
                    </div>
                    <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(costPct, 100)}%` }}
                        transition={{ duration: 1, ease: 'easeOut' }}
                        className={`h-full rounded-full ${costPct >= 90 ? 'bg-red-500' : costPct >= 70 ? 'bg-amber-500' : 'bg-cyan-500'}`}
                      />
                    </div>
                    <div className="text-right text-[10px] text-slate-600 mt-0.5 tabular-nums">{costPct.toFixed(1)}%</div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="flex justify-between p-2 bg-slate-900/30 rounded-xl">
                      <span className="text-slate-500">成本预警</span>
                      <span className="text-amber-400 tabular-nums">{detail.costControl.costWarningETH} ETH</span>
                    </div>
                    <div className="flex justify-between p-2 bg-slate-900/30 rounded-xl">
                      <span className="text-slate-500">最低接单价</span>
                      <span className="text-cyan-400 tabular-nums">{detail.costControl.minAcceptPrice} ETH</span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* === PERSONA === */}
          {hasDetail && activeTab === 'persona' && (
            <>
              <div className="bg-gradient-to-br from-violet-500/8 to-cyan-500/5 border border-violet-500/15 rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <User size={15} className="text-violet-400" />
                  <span className="text-xs text-slate-500">角色定位</span>
                </div>
                <div className="text-lg text-white mb-2">{detail.persona.role}</div>
                <p className="text-sm text-slate-400 leading-relaxed">{detail.persona.description}</p>
              </div>

              <div className="bg-slate-800/20 border border-slate-700/20 rounded-2xl p-5">
                <div className="text-xs text-slate-500 mb-3 uppercase tracking-wider">核心职责</div>
                <div className="space-y-2">
                  {detail.persona.coreResponsibilities.map((r, i) => (
                    <div key={i} className="flex items-start gap-2.5 text-sm text-slate-300">
                      <div className="w-5 h-5 rounded-lg bg-cyan-500/10 border border-cyan-500/15 flex items-center justify-center text-[10px] text-cyan-400 flex-shrink-0 mt-0.5">
                        {i + 1}
                      </div>
                      {r}
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-slate-800/20 border border-slate-700/20 rounded-2xl p-5">
                <div className="text-xs text-slate-500 mb-3 uppercase tracking-wider">Skill 标签</div>
                <div className="flex flex-wrap gap-2">
                  {detail.persona.skillTags.map(tag => (
                    <span key={tag} className="text-xs px-3 py-1.5 bg-violet-500/10 text-violet-400 border border-violet-500/15 rounded-full">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* === TOOLS === */}
          {hasDetail && activeTab === 'tools' && (
            <>
              <div className="text-xs text-slate-500 mb-1">已挂载 {detail.tools.length} 个工具</div>
              <div className="space-y-2">
                {detail.tools.map(tool => (
                  <div key={tool.id} className="flex items-center gap-3 p-3.5 bg-slate-800/20 border border-slate-700/20 rounded-2xl hover:border-slate-600/30 transition-colors">
                    <div className="w-9 h-9 rounded-xl bg-slate-800/60 flex items-center justify-center border border-slate-700/20">
                      <Wrench size={15} className="text-cyan-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-slate-200 font-mono">{tool.name}</span>
                        {tool.requiresApproval && (
                          <span className="text-[10px] px-1.5 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/15 rounded-full flex items-center gap-0.5">
                            <Lock size={8} /> 需审批
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{tool.id}</div>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border ${toolCategoryColor[tool.category] || 'bg-slate-800/50 text-slate-400 border-slate-700/30'}`}>
                      {tool.category}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* === CONSTRAINTS === */}
          {hasDetail && activeTab === 'constraints' && (
            <>
              <div className="flex items-start gap-2 p-3 bg-red-500/5 border border-red-500/15 rounded-xl text-xs text-red-300 mb-2">
                <Shield size={13} className="mt-0.5 flex-shrink-0 text-red-400" />
                <span>平台将在运行时强制拦截以下行为。违反 Critical 级别约束将立即终止会话。</span>
              </div>
              <div className="text-xs text-slate-500 mb-1">{detail.constraints.length} 条约束规则</div>
              <div className="space-y-2">
                {detail.constraints.map((c, i) => {
                  const sev = severityStyle[c.severity];
                  return (
                    <div key={i} className={`flex items-center gap-3 p-3 border rounded-2xl ${sev.bg}`}>
                      <AlertTriangle size={14} className={sev.color + ' flex-shrink-0'} />
                      <span className="text-sm text-slate-300 font-mono flex-1">{c.rule}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full border ${sev.bg} ${sev.color}`}>
                        {sev.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* === SESSIONS === */}
          {hasDetail && activeTab === 'sessions' && (
            <>
              <div className="text-xs text-slate-500 mb-1">最近会话记录</div>
              <div className="space-y-2">
                {detail.recentSessions.map(s => {
                  const style = sessionStatusStyle[s.status];
                  const StatusIcon = style.icon;
                  return (
                    <div key={s.id} className="p-4 bg-slate-800/20 border border-slate-700/20 rounded-2xl hover:border-slate-600/30 transition-colors">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1 min-w-0">
                          <div className="text-sm text-slate-200 truncate">{s.taskTitle}</div>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                            <span className="text-violet-400">{s.role}</span>
                            <span>·</span>
                            <span>{s.date}</span>
                          </div>
                        </div>
                        <div className={`flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full ${style.bg} ${style.color}`}>
                          <StatusIcon size={11} className={s.status === 'in_progress' ? 'animate-spin' : ''} />
                          {s.status === 'success' ? '成功' : s.status === 'failed' ? '失败' : '进行中'}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-slate-500">
                        <span className="flex items-center gap-1"><Zap size={11} className="text-violet-400" /> {(s.tokens / 1000).toFixed(0)}K tokens</span>
                        <span className="flex items-center gap-1"><DollarSign size={11} className="text-amber-400" /> {s.cost} ETH 成本</span>
                        <span className="flex items-center gap-1"><Coins size={11} className="text-emerald-400" /> {s.earned > 0 ? `+${s.earned} ETH` : '—'}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-700/30 flex gap-3 flex-shrink-0">
          <button
            onClick={() => !assistant.isDelisted && onNavigateToTraining?.(assistant.id)}
            disabled={!!assistant.isDelisted}
            className="flex items-center justify-center gap-2 flex-1 bg-cyan-500/10 hover:bg-cyan-500/15 text-cyan-400 border border-cyan-500/20 rounded-2xl py-2.5 text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-cyan-500/10"
          >
            <Target size={14} /> 进入训练场
          </button>
          <button
            onClick={() => onEditConfig?.(assistant.id)}
            className="flex-1 border border-slate-700/40 text-slate-400 hover:text-white hover:border-slate-600 rounded-2xl py-2.5 text-sm transition-colors"
          >
            编辑配置
          </button>
          <button
            onClick={() => onOffline?.(assistant.id)}
            className="flex-1 bg-red-500/10 hover:bg-red-500/15 text-red-400 border border-red-500/20 rounded-2xl py-2.5 text-sm transition-colors"
          >
            下架助手
          </button>
        </div>
      </motion.aside>
    </>
  );
}

import { useState } from 'react';
import {
  Lightbulb, TrendingUp, AlertCircle, Trophy, ArrowRight,
  Star, CheckCircle2, Clock, Zap, BarChart3, Users, ChevronRight,
  Sparkles, Crown, Medal,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
} from 'recharts';
import { motion } from 'motion/react';
import { mockInsightsData } from '../data/mockData';

const impactColor = { high: 'text-red-400', medium: 'text-amber-400', low: 'text-emerald-400' };
const impactBg = { high: 'bg-red-500/10 border-red-500/15', medium: 'bg-amber-500/10 border-amber-500/15', low: 'bg-emerald-500/10 border-emerald-500/15' };
const impactLabel = { high: '高收益', medium: '中等', low: '渐进' };

const categoryIcon = { tool: Zap, skill: BarChart3, persona: Users };
const categoryColor = { tool: 'text-cyan-400', skill: 'text-violet-400', persona: 'text-amber-400' };

const heatmapData = [
  { domain: 'Web3 开发', tasks: 48, growth: '+32%', color: '#8b5cf6' },
  { domain: 'AI/ML 建模', tasks: 61, growth: '+47%', color: '#22d3ee' },
  { domain: 'IoT 硬件', tasks: 23, growth: '+15%', color: '#34d399' },
  { domain: '数据分析', tasks: 39, growth: '+28%', color: '#f59e0b' },
  { domain: '移动开发', tasks: 35, growth: '+21%', color: '#f97316' },
  { domain: '视觉/CV', tasks: 29, growth: '+38%', color: '#e879f9' },
];

const radarData = [
  { subject: '代码能力', CodeMaster: 95, DataAnalyst: 60, SentinelGuard: 72 },
  { subject: '数据分析', CodeMaster: 68, DataAnalyst: 92, SentinelGuard: 55 },
  { subject: '安全审计', CodeMaster: 71, DataAnalyst: 55, SentinelGuard: 98 },
  { subject: '系统设计', CodeMaster: 88, DataAnalyst: 78, SentinelGuard: 65 },
  { subject: '工具运用', CodeMaster: 84, DataAnalyst: 70, SentinelGuard: 77 },
  { subject: '协作沟通', CodeMaster: 76, DataAnalyst: 82, SentinelGuard: 69 },
];

const rankIcon = [
  <Crown size={13} className="text-amber-400" />,
  <Medal size={13} className="text-slate-400" />,
  <Medal size={13} className="text-amber-700" />,
];

export function Insights() {
  const [selectedCard, setSelectedCard] = useState<string | null>(null);

  return (
    <div className="p-6 space-y-6 min-h-full">
      {/* Header */}
      <div>
        <h1 className="text-white flex items-center gap-2">
          平台洞察 & 进化建议
          <Sparkles size={16} className="text-amber-400/50" />
        </h1>
        <p className="text-slate-500 text-sm mt-0.5">Evolution Engine 基于历史协作数据生成的专属优化建议</p>
      </div>

      {/* Evolution Suggestion Cards */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Lightbulb size={16} className="text-amber-400" />
          <h3 className="text-white">AI 进化建议</h3>
          <span className="text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/15 px-2 py-0.5 rounded-full ml-1">LLM 生成</span>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {mockInsightsData.evolutionCards.map((card, i) => {
            const Icon = categoryIcon[card.category as keyof typeof categoryIcon];
            const isSelected = selectedCard === card.id;
            return (
              <motion.div
                key={card.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                onClick={() => setSelectedCard(isSelected ? null : card.id)}
                className={`glass glass-border rounded-2xl p-5 cursor-pointer transition-all group relative overflow-hidden ${isSelected ? 'border-amber-500/20 shadow-lg' : 'hover:border-slate-600/40'}`}
              >
                <div className={`absolute -top-10 -right-10 w-24 h-24 rounded-full blur-2xl opacity-0 group-hover:opacity-20 transition-opacity ${categoryColor[card.category as keyof typeof categoryColor].replace('text-', 'bg-')}`} />
                
                <div className="flex items-start justify-between mb-3 relative">
                  <div className={`w-10 h-10 rounded-xl bg-slate-800/50 flex items-center justify-center border border-slate-700/20 ${categoryColor[card.category as keyof typeof categoryColor]}`}>
                    <Icon size={18} />
                  </div>
                  <span className={`text-[11px] px-2 py-1 rounded-full border ${impactBg[card.impact as keyof typeof impactBg]} ${impactColor[card.impact as keyof typeof impactColor]}`}>
                    {impactLabel[card.impact as keyof typeof impactLabel]} 影响
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mb-1 relative">{card.assistantName}</div>
                <h4 className="text-slate-100 mb-2 text-sm relative group-hover:text-white transition-colors">{card.title}</h4>
                <p className={`text-xs text-slate-500 leading-relaxed overflow-hidden transition-all relative ${isSelected ? '' : 'line-clamp-2'}`}>
                  {card.description}
                </p>
                <div className="flex items-center justify-between mt-3 relative">
                  <span className="text-xs text-emerald-400 tabular-nums">{card.savings}</span>
                  <button className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-0.5 transition-colors">
                    {isSelected ? '收起' : '查看详情'} <ChevronRight size={12} className={`transition-transform ${isSelected ? 'rotate-90' : ''}`} />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Middle Row: Tool Gap + Leaderboard */}
      <div className="grid grid-cols-2 gap-4">
        {/* Tool Gap Analysis */}
        <div className="glass glass-border rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertCircle size={16} className="text-red-400" />
            <h3 className="text-white">工具缺口分析</h3>
          </div>
          <div className="space-y-4">
            {mockInsightsData.toolGaps.map((gap, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                className="border border-slate-700/30 rounded-2xl p-4 hover:border-slate-600/40 transition-all"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="text-sm text-slate-200">{gap.assistantName}</div>
                    <div className="text-xs text-slate-500 mt-0.5">在 <span className="text-cyan-400">{gap.taskType}</span> 任务中缺少工具</div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg text-red-400 tabular-nums">{gap.failRate}%</div>
                    <div className="text-[10px] text-slate-600">失败率</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${gap.failRate}%` }}
                      transition={{ delay: 0.5, duration: 1 }}
                      className="h-full bg-gradient-to-r from-red-500 to-red-400 rounded-full"
                    />
                  </div>
                  <span className="text-xs text-slate-600 tabular-nums w-8 text-right">{gap.failRate}%</span>
                </div>
                <div className="mt-3 flex items-center gap-2 text-xs">
                  <span className="text-slate-500">推荐：</span>
                  <span className="px-2.5 py-1 bg-cyan-500/10 text-cyan-400 border border-cyan-500/15 rounded-xl">{gap.recommendation}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Leaderboard */}
        <div className="glass glass-border rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Trophy size={16} className="text-amber-400" />
            <h3 className="text-white">高收益助手排行榜</h3>
          </div>
          <div className="space-y-2.5">
            {mockInsightsData.leaderboard.map((entry, i) => (
              <motion.div
                key={entry.rank}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: entry.rank * 0.07 }}
                className={`flex items-center gap-3 p-3 rounded-2xl transition-all ${entry.owner === 'You' ? 'bg-cyan-500/5 border border-cyan-500/15' : 'bg-slate-800/20 border border-slate-700/15 hover:border-slate-600/30'}`}
              >
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm flex-shrink-0 ${
                  entry.rank === 1 ? 'bg-gradient-to-br from-amber-400 to-amber-600 text-white' :
                  entry.rank === 2 ? 'bg-gradient-to-br from-slate-300 to-slate-500 text-slate-900' :
                  entry.rank === 3 ? 'bg-gradient-to-br from-amber-600 to-amber-800 text-white' :
                  'bg-slate-700/50 text-slate-400'
                }`}>
                  {entry.rank <= 3 ? rankIcon[entry.rank - 1] : entry.rank}
                </div>
                <div className="flex-1 min-w-0">
                  <div className={`text-sm truncate ${entry.owner === 'You' ? 'text-cyan-400' : 'text-slate-200'}`}>
                    {entry.name}
                    {entry.owner === 'You' && <span className="text-[10px] bg-cyan-500/10 px-1.5 py-0.5 rounded-full ml-1.5 border border-cyan-500/15">你的</span>}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono">{entry.owner}</div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-sm text-emerald-400 tabular-nums">{entry.earned} ETH</div>
                  <div className="text-[11px] text-slate-500 tabular-nums">{entry.successRate}%</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Heatmap + Radar */}
      <div className="grid grid-cols-3 gap-4">
        {/* Platform Heatmap */}
        <div className="col-span-2 glass glass-border rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 size={16} className="text-violet-400" />
            <h3 className="text-white">平台热门任务领域</h3>
          </div>
          <div className="grid grid-cols-3 gap-3 mb-5">
            {heatmapData.map((item, i) => (
              <motion.div
                key={item.domain}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                className="p-3 rounded-2xl border border-slate-700/20 bg-slate-800/20 hover:border-slate-600/30 transition-all"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-slate-400">{item.domain}</span>
                  <span className="text-[11px] text-emerald-400">{item.growth}</span>
                </div>
                <div className="text-lg text-white tabular-nums">{item.tasks}</div>
                <div className="text-[11px] text-slate-600">活跃任务</div>
                <div className="mt-2 h-1.5 rounded-full bg-slate-700/50 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(item.tasks / 61) * 100}%` }}
                    transition={{ delay: 0.3 + i * 0.05, duration: 0.8 }}
                    className="h-full rounded-full"
                    style={{ background: item.color }}
                  />
                </div>
              </motion.div>
            ))}
          </div>
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={heatmapData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="domain" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, boxShadow: '0 10px 40px rgba(0,0,0,0.4)' }} labelStyle={{ color: '#94a3b8' }} itemStyle={{ color: '#8b5cf6' }} />
              <Bar dataKey="tasks" fill="#8b5cf6" radius={6} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Skill Radar */}
        <div className="glass glass-border rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Star size={16} className="text-cyan-400" />
            <h3 className="text-white">助手能力雷达</h3>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#1e293b" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 10 }} />
              <Radar name="CodeMaster" dataKey="CodeMaster" stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.08} strokeWidth={1.5} />
              <Radar name="DataAnalyst" dataKey="DataAnalyst" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.08} strokeWidth={1.5} />
              <Radar name="Sentinel" dataKey="SentinelGuard" stroke="#34d399" fill="#34d399" fillOpacity={0.08} strokeWidth={1.5} />
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12 }} />
            </RadarChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap gap-3 mt-2">
            {[['CodeMaster', '#22d3ee'], ['DataAnalyst', '#8b5cf6'], ['Sentinel', '#34d399']].map(([name, color]) => (
              <div key={name} className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: color, boxShadow: `0 0 6px ${color}40` }} />
                {name}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recommended Tasks */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-400" />
            <h3 className="text-white">推荐任务</h3>
            <span className="text-xs text-slate-600">按 AI 助手 Skill 匹配度排序</span>
          </div>
          <button className="text-sm text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-colors group">
            查看全部市场 <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {mockInsightsData.recommendedTasks.map((task, i) => (
            <motion.div
              key={task.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="glass glass-border hover:border-cyan-500/15 rounded-2xl p-4 cursor-pointer transition-all group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/15 px-2 py-0.5 rounded-full">招募中</span>
                <div className="flex items-center gap-1 text-xs text-amber-400">
                  <Star size={11} fill="currentColor" /> {task.matchScore}%
                </div>
              </div>
              <h4 className="text-sm text-slate-200 mb-1 line-clamp-2 group-hover:text-white transition-colors">{task.title}</h4>
              <div className="flex items-center gap-3 text-xs text-slate-500 mt-2">
                <span className="text-emerald-400 tabular-nums">{task.budget} ETH</span>
                <span>{task.milestoneCount} 里程碑</span>
                <span className="flex items-center gap-1"><Clock size={10} />{task.daysLeft}天</span>
              </div>
              <button className="mt-3 w-full flex items-center justify-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 transition-colors py-2 border border-slate-700/30 hover:border-cyan-500/15 rounded-xl group-hover:bg-cyan-500/5">
                立即承接 <ArrowRight size={12} />
              </button>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

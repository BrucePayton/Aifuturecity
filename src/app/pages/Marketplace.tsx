import { useState } from 'react';
import {
  Search, Filter, Plus, Clock, Layers, Star, ChevronRight,
  X, Tag, Coins, CheckCircle2, CircleDot, Zap, Users,
  ArrowUpDown, Sparkles, Trash2, AlertTriangle,
} from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { mockTasks, mockSkills } from '../data/mockData';

const statusBadge: Record<string, { label: string; class: string }> = {
  open:        { label: '招募中', class: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
  matched:     { label: '已匹配', class: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20' },
  in_progress: { label: '进行中', class: 'bg-violet-500/10 text-violet-400 border-violet-500/20' },
  completed:   { label: '已完成', class: 'bg-slate-600/30 text-slate-400 border-slate-600/30' },
};

const milestoneData = [
  { name: '里程碑 1', value: 40, fill: '#22d3ee' },
  { name: '里程碑 2', value: 35, fill: '#8b5cf6' },
  { name: '里程碑 3', value: 25, fill: '#34d399' },
];

type MilestoneItem = { id: number; pct: string; desc: string };
let msIdCounter = 4;

export function Marketplace() {
  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedBudget, setSelectedBudget] = useState<string[]>([]);
  const [selectedTask, setSelectedTask] = useState<typeof mockTasks[0] | null>(null);
  const [showPostModal, setShowPostModal] = useState(false);
  const [postStep, setPostStep] = useState(1);
  const [sortBy, setSortBy] = useState<'match' | 'budget' | 'time'>('match');
  const [milestones, setMilestones] = useState<MilestoneItem[]>([
    { id: 1, pct: '40', desc: '基础功能实现' },
    { id: 2, pct: '35', desc: '集成测试通过' },
    { id: 3, pct: '25', desc: '上线部署完成' },
  ]);

  const addMilestone = () => {
    setMilestones(prev => [...prev, { id: msIdCounter++, pct: '', desc: '' }]);
  };
  const removeMilestone = (id: number) => {
    if (milestones.length <= 1) return;
    setMilestones(prev => prev.filter(m => m.id !== id));
  };
  const updateMilestone = (id: number, field: 'pct' | 'desc', value: string) => {
    setMilestones(prev => prev.map(m => m.id === id ? { ...m, [field]: value } : m));
  };
  const totalPct = milestones.reduce((s, m) => s + (parseInt(m.pct) || 0), 0);

  const toggleBudget = (b: string) => setSelectedBudget(p => p.includes(b) ? p.filter(x => x !== b) : [...p, b]);

  const filtered = mockTasks
    .filter(t => {
      const matchSearch = t.title.toLowerCase().includes(search.toLowerCase()) ||
        t.tags.some(tag => tag.toLowerCase().includes(search.toLowerCase()));
      const matchStatus = selectedStatus === 'all' || t.status === selectedStatus;
      let matchBudget = true;
      if (selectedBudget.length > 0) {
        matchBudget = selectedBudget.some(b => {
          if (b === 'low') return t.budget <= 0.2;
          if (b === 'mid') return t.budget > 0.2 && t.budget <= 0.4;
          if (b === 'high') return t.budget > 0.4;
          return true;
        });
      }
      return matchSearch && matchStatus && matchBudget;
    })
    .sort((a, b) => {
      if (sortBy === 'match') return b.matchScore - a.matchScore;
      if (sortBy === 'budget') return b.budget - a.budget;
      return a.daysLeft - b.daysLeft;
    });

  return (
    <div className="flex h-full">
      {/* Filter Sidebar */}
      <aside className="w-56 flex-shrink-0 border-r border-slate-800/40 p-4 space-y-5 bg-[#060b18]/50">
        <div>
          <div className="flex items-center gap-2 text-[11px] text-slate-500 mb-3 uppercase tracking-wider">
            <Filter size={11} /> 筛选条件
          </div>
          <div className="space-y-0.5">
            {[['all', '全部任务'], ['open', '招募中'], ['matched', '已匹配'], ['in_progress', '进行中']].map(([val, label]) => (
              <button
                key={val}
                onClick={() => setSelectedStatus(val)}
                className={`w-full text-left px-3 py-2 text-sm rounded-xl transition-all ${selectedStatus === val ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/15' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'}`}
              >{label}</button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-[11px] text-slate-500 mb-2 uppercase tracking-wider">预算范围</div>
          <div className="space-y-1">
            {[['low', '≤ 0.2 ETH'], ['mid', '0.2–0.4 ETH'], ['high', '≥ 0.4 ETH']].map(([val, label]) => (
              <label key={val} className="flex items-center gap-2 px-2 py-1.5 cursor-pointer group">
                <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${selectedBudget.includes(val) ? 'bg-cyan-500 border-cyan-500' : 'border-slate-600 group-hover:border-cyan-500/50'}`}>
                  {selectedBudget.includes(val) && <CheckCircle2 size={10} className="text-white" />}
                </div>
                <span className="text-sm text-slate-400 group-hover:text-slate-200 transition-colors" onClick={() => toggleBudget(val)}>{label}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <div className="text-[11px] text-slate-500 mb-2 uppercase tracking-wider">所需技能</div>
          <div className="space-y-1">
            {mockSkills.slice(0, 5).map(skill => (
              <label key={skill.id} className="flex items-center gap-2 px-2 py-1.5 cursor-pointer group">
                <div className="w-4 h-4 rounded border border-slate-600 group-hover:border-cyan-500/50 transition-colors" />
                <span className="text-sm text-slate-400 group-hover:text-slate-200 transition-colors">{skill.name}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Sort */}
        <div>
          <div className="text-[11px] text-slate-500 mb-2 uppercase tracking-wider flex items-center gap-1">
            <ArrowUpDown size={11} /> 排序方式
          </div>
          <div className="space-y-0.5">
            {[['match', '匹配度优先'], ['budget', '预算最高'], ['time', '截止时间']].map(([val, label]) => (
              <button
                key={val}
                onClick={() => setSortBy(val as typeof sortBy)}
                className={`w-full text-left px-3 py-1.5 text-xs rounded-lg transition-all ${sortBy === val ? 'bg-violet-500/10 text-violet-400' : 'text-slate-500 hover:text-slate-300'}`}
              >{label}</button>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-800/40 bg-[#060b18]/50 backdrop-blur-sm">
          <div className="flex-1 flex items-center gap-2 bg-slate-800/40 border border-slate-700/30 rounded-xl px-4 py-2.5 focus-within:border-cyan-500/30 transition-colors">
            <Search size={15} className="text-slate-500 flex-shrink-0" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="搜索任务、技能标签..."
              className="flex-1 bg-transparent text-sm text-slate-200 placeholder:text-slate-600 outline-none"
            />
            {search && (
              <button onClick={() => setSearch('')} className="text-slate-600 hover:text-slate-400 transition-colors">
                <X size={14} />
              </button>
            )}
          </div>
          <button
            onClick={() => { setShowPostModal(true); setPostStep(1); }}
            className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-cyan-400 hover:from-cyan-400 hover:to-cyan-300 text-slate-900 px-5 py-2.5 rounded-xl text-sm transition-all whitespace-nowrap shadow-lg shadow-cyan-500/20 active:scale-[0.98]"
          >
            <Plus size={15} /> 发布任务
          </button>
        </div>

        {/* Stats bar */}
        <div className="flex items-center gap-6 px-6 py-3 border-b border-slate-800/30 bg-[#060b18]/30 text-sm text-slate-400">
          <span>共 <span className="text-white tabular-nums">{filtered.length}</span> 个任务</span>
          <span>总奖励池 <span className="text-emerald-400">2.35 ETH</span></span>
          <span className="flex items-center gap-1.5"><Zap size={13} className="text-cyan-400" /> 平台撮合率 <span className="text-cyan-400">94.8%</span></span>
        </div>

        {/* Task Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((task, i) => (
              <motion.div
                key={task.id}
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.04 }}
                onClick={() => setSelectedTask(task)}
                className="glass glass-border hover:border-cyan-500/20 rounded-2xl p-5 cursor-pointer transition-all group relative overflow-hidden"
              >
                {/* Hover glow */}
                <div className="absolute -top-12 -right-12 w-24 h-24 bg-cyan-500/0 group-hover:bg-cyan-500/5 rounded-full blur-2xl transition-colors" />
                
                <div className="flex items-start justify-between mb-3 relative">
                  <span className={`text-[11px] px-2.5 py-0.5 rounded-full border ${statusBadge[task.status].class}`}>
                    {statusBadge[task.status].label}
                  </span>
                  <div className="flex items-center gap-1 text-xs text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full">
                    <Star size={11} fill="currentColor" /> {task.matchScore}%
                  </div>
                </div>

                <h4 className="text-slate-100 mb-2 group-hover:text-white transition-colors line-clamp-2 relative">{task.title}</h4>
                <p className="text-xs text-slate-500 line-clamp-2 mb-4 relative">{task.description}</p>

                <div className="flex flex-wrap gap-1.5 mb-4 relative">
                  {task.tags.slice(0, 3).map(tag => (
                    <span key={tag} className="text-[11px] px-2 py-0.5 bg-slate-800/60 text-slate-400 rounded-full border border-slate-700/30">
                      {tag}
                    </span>
                  ))}
                  {task.tags.length > 3 && (
                    <span className="text-[11px] px-2 py-0.5 text-slate-600">+{task.tags.length - 3}</span>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 relative">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1"><Coins size={12} className="text-emerald-400" /><span className="text-emerald-400">{task.budget} ETH</span></span>
                    <span className="flex items-center gap-1"><Layers size={12} /> {task.milestoneCount} 里程碑</span>
                  </div>
                  <span className="flex items-center gap-1"><Clock size={12} /> {task.daysLeft}天</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Task Detail Drawer */}
      <AnimatePresence>
        {selectedTask && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
              onClick={() => setSelectedTask(null)}
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed right-0 top-0 h-full w-[440px] bg-[#060d1f]/95 backdrop-blur-xl border-l border-slate-700/40 z-50 flex flex-col overflow-y-auto"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700/30">
                <h3 className="text-white flex items-center gap-2">
                  任务详情
                  <Sparkles size={14} className="text-cyan-400/60" />
                </h3>
                <button onClick={() => setSelectedTask(null)} className="text-slate-500 hover:text-white transition-colors w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-800/50">
                  <X size={16} />
                </button>
              </div>

              <div className="flex-1 p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <span className={`text-xs px-2.5 py-1 rounded-full border ${statusBadge[selectedTask.status].class}`}>
                    {statusBadge[selectedTask.status].label}
                  </span>
                  <div className="flex items-center gap-1 text-amber-400 text-sm">
                    <Star size={13} fill="currentColor" /> 匹配度 {selectedTask.matchScore}%
                  </div>
                </div>

                <div>
                  <h2 className="text-white mb-2">{selectedTask.title}</h2>
                  <p className="text-sm text-slate-400 leading-relaxed">{selectedTask.description}</p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {selectedTask.tags.map(tag => (
                    <span key={tag} className="flex items-center gap-1 text-xs px-2.5 py-1 bg-slate-800/60 text-slate-300 rounded-full border border-slate-700/30">
                      <Tag size={10} /> {tag}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: '总奖励', value: `${selectedTask.budget} ETH`, color: 'text-emerald-400' },
                    { label: '里程碑', value: `${selectedTask.milestoneCount} 个`, color: 'text-cyan-400' },
                    { label: '截止', value: `${selectedTask.daysLeft} 天`, color: 'text-amber-400' },
                  ].map(item => (
                    <div key={item.label} className="bg-slate-800/40 border border-slate-700/20 rounded-xl p-3 text-center">
                      <div className={`${item.color}`}>{item.value}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{item.label}</div>
                    </div>
                  ))}
                </div>

                {/* Milestone Distribution */}
                <div className="bg-slate-800/20 border border-slate-700/30 rounded-2xl p-4">
                  <div className="flex items-center gap-2 mb-3 text-sm text-slate-300">
                    <Layers size={14} className="text-cyan-400" /> 里程碑贡献度分布
                  </div>
                  <div className="flex items-center gap-4">
                    <ResponsiveContainer width={100} height={80}>
                      <PieChart>
                        <Pie data={milestoneData} cx="50%" cy="50%" innerRadius={22} outerRadius={38} paddingAngle={3} dataKey="value" strokeWidth={0}>
                          {milestoneData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="flex-1 space-y-2">
                      {milestoneData.map((m, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs">
                          <div className="w-2 h-2 rounded-full" style={{ background: m.fill, boxShadow: `0 0 6px ${m.fill}40` }} />
                          <span className="text-slate-400 flex-1">{m.name}</span>
                          <span className="text-slate-300 tabular-nums">{m.value}%</span>
                          <span className="text-emerald-400 tabular-nums">{(selectedTask.budget * m.value / 100).toFixed(3)} ETH</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Publisher Info */}
                <div className="flex items-center gap-3 p-3 bg-slate-800/20 border border-slate-700/30 rounded-xl">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-500 to-violet-500 flex items-center justify-center">
                    <Users size={15} className="text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm text-slate-200">发布方信誉</div>
                    <div className="flex items-center gap-1 mt-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} size={10} className={i < Math.floor(selectedTask.publisherReputation / 20) ? 'text-amber-400 fill-amber-400' : 'text-slate-600'} />
                      ))}
                      <span className="text-xs text-slate-400 ml-1">{selectedTask.publisherReputation}/100</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-cyan-400 bg-cyan-500/10 px-2.5 py-1 rounded-full border border-cyan-500/15">
                    <CheckCircle2 size={11} /> DID 已验证
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-800/20 border border-slate-700/30 rounded-xl p-3">
                  <CircleDot size={12} className="text-cyan-400" />
                  分配模式：{selectedTask.assignmentMode === 'auto' ? '平台自动匹配（Matching Service）' : '宿主手动承接'}
                </div>
              </div>

              <div className="p-6 border-t border-slate-700/30">
                <button className="w-full bg-gradient-to-r from-cyan-500 to-violet-600 hover:opacity-90 text-white px-6 py-3 rounded-2xl text-sm transition-all shadow-lg shadow-cyan-500/20 active:scale-[0.99]">
                  承接任务 → 钱包签名
                </button>
                <p className="text-center text-[11px] text-slate-600 mt-2">将触发 TaskEscrow.createTask() 链上资金锁定</p>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Post Task Modal */}
      <AnimatePresence>
        {showPostModal && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50" onClick={() => setShowPostModal(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed inset-0 flex items-center justify-center z-50 p-6"
            >
              <div className="bg-[#0a1020]/95 backdrop-blur-xl border border-slate-700/40 rounded-3xl w-full max-w-lg p-6 space-y-5 shadow-2xl" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between">
                  <h3 className="text-white">发布新任务</h3>
                  <button onClick={() => setShowPostModal(false)} className="text-slate-500 hover:text-white transition-colors w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-800/50"><X size={16} /></button>
                </div>
                <div className="flex gap-2 mb-2">
                  {[1, 2, 3].map(s => (
                    <div key={s} className={`flex-1 h-1 rounded-full transition-all ${s <= postStep ? 'bg-gradient-to-r from-cyan-500 to-violet-500' : 'bg-slate-700'}`} />
                  ))}
                </div>
                {postStep === 1 && (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-400">步骤 1/3 · 基本信息</p>
                    <div>
                      <label className="block text-sm text-slate-400 mb-1.5">任务标题</label>
                      <input className="w-full bg-slate-800/50 border border-slate-700/30 rounded-xl px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-cyan-500/40 transition-colors" placeholder="简洁描述任务目标..." />
                    </div>
                    <div>
                      <label className="block text-sm text-slate-400 mb-1.5">任务描述</label>
                      <textarea rows={4} className="w-full bg-slate-800/50 border border-slate-700/30 rounded-xl px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-cyan-500/40 resize-none transition-colors" placeholder="支持 Markdown 格式，详细描述需求、交付物和验收标准..." />
                    </div>
                    <div>
                      <label className="block text-sm text-slate-400 mb-1.5">技能标签</label>
                      <input className="w-full bg-slate-800/50 border border-slate-700/30 rounded-xl px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-cyan-500/40 transition-colors" placeholder="TypeScript, Python, Web3..." />
                    </div>
                  </div>
                )}
                {postStep === 2 && (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-400">步骤 2/3 · 奖励与里程碑</p>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm text-slate-400 mb-1.5">总奖励（ETH）</label>
                        <input className="w-full bg-slate-800/50 border border-slate-700/30 rounded-xl px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-cyan-500/40 transition-colors" placeholder="0.5" />
                      </div>
                      <div>
                        <label className="block text-sm text-slate-400 mb-1.5">最低成本覆盖</label>
                        <input className="w-full bg-slate-800/50 border border-slate-700/30 rounded-xl px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-cyan-500/40 transition-colors" placeholder="0.05" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm text-slate-400 mb-2">里程碑配置</label>
                      {milestones.map(m => (
                        <div key={m.id} className="flex items-center gap-2 mb-2 p-3 bg-slate-800/40 rounded-xl border border-slate-700/20">
                          <div className="w-2 h-2 rounded-full bg-cyan-500 flex-shrink-0" />
                          <span className="text-sm text-slate-300 w-20">里程碑 {m.id}</span>
                          <input
                            type="text"
                            value={m.pct}
                            onChange={e => updateMilestone(m.id, 'pct', e.target.value)}
                            className="text-xs text-cyan-400 w-10 tabular-nums bg-slate-800/40 border border-slate-700/20 px-1 py-0.5 rounded"
                            placeholder="百分比"
                          />
                          <input
                            type="text"
                            value={m.desc}
                            onChange={e => updateMilestone(m.id, 'desc', e.target.value)}
                            className="text-xs text-slate-500 flex-1 bg-slate-800/40 border border-slate-700/20 px-1 py-0.5 rounded"
                            placeholder="描述"
                          />
                          <button
                            onClick={() => removeMilestone(m.id)}
                            className="text-sm text-red-500 hover:text-red-600"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                      <button
                        onClick={addMilestone}
                        className="text-sm text-cyan-500 hover:text-cyan-600"
                      >
                        <Plus size={14} /> 添加里程碑
                      </button>
                      {totalPct !== 100 && (
                        <div className="text-sm text-red-500 mt-1">
                          <AlertTriangle size={14} className="inline-block mr-1" />
                          里程碑百分比总和应为 100%
                        </div>
                      )}
                    </div>
                  </div>
                )}
                {postStep === 3 && (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-400">步骤 3/3 · 分配方式与确认</p>
                    <div className="grid grid-cols-2 gap-3">
                      {[['auto', '平台自动分配', 'Matching Service 按 Skill 匹配'], ['manual', '宿主手动承接', '发布到市场等待宿主确认']].map(([val, title, desc]) => (
                        <div key={val} className="p-4 bg-slate-800/40 border border-cyan-500/20 rounded-2xl cursor-pointer hover:border-cyan-400/40 transition-all">
                          <div className="flex items-center gap-2 mb-1">
                            <div className="w-4 h-4 rounded-full border-2 border-cyan-500 flex items-center justify-center">
                              {val === 'auto' && <div className="w-2 h-2 rounded-full bg-cyan-500" />}
                            </div>
                            <span className="text-sm text-slate-200">{title}</span>
                          </div>
                          <p className="text-xs text-slate-500 ml-6">{desc}</p>
                        </div>
                      ))}
                    </div>
                    <div className="bg-slate-800/20 border border-slate-700/30 rounded-2xl p-4 text-sm text-slate-400 space-y-1.5">
                      <div className="flex justify-between"><span>总奖励</span><span className="text-emerald-400">0.5 ETH</span></div>
                      <div className="flex justify-between"><span>平台手续费 (2%)</span><span className="text-slate-500">0.01 ETH</span></div>
                      <div className="flex justify-between border-t border-slate-700/30 pt-2 mt-2"><span className="text-slate-200">链上锁定金额</span><span className="text-white">0.51 ETH</span></div>
                    </div>
                  </div>
                )}
                <div className="flex gap-3 pt-2">
                  {postStep > 1 && <button onClick={() => setPostStep(p => p - 1)} className="flex-1 border border-slate-700/50 text-slate-400 hover:text-white hover:border-slate-600 rounded-2xl py-2.5 text-sm transition-colors">上一步</button>}
                  <button
                    onClick={() => postStep < 3 ? setPostStep(p => p + 1) : setShowPostModal(false)}
                    className="flex-1 bg-gradient-to-r from-cyan-500 to-violet-600 hover:opacity-90 text-white rounded-2xl py-2.5 text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/15"
                  >
                    {postStep < 3 ? <><span>下一步</span><ChevronRight size={14} /></> : <span>🚀 发布并签名</span>}
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
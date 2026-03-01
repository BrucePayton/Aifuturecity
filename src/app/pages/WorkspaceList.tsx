import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Terminal, Clock, Users, Layers, Coins, Zap, Search, X,
  Play, Pause, CheckCircle2, XCircle, ArrowRight, Filter,
} from 'lucide-react';
import { motion } from 'motion/react';
import { mockWorkspaceList, type WorkspaceStatus } from '../data/mockData';

const statusConfig: Record<WorkspaceStatus, { label: string; icon: typeof Play; color: string; bg: string; border: string }> = {
  running:   { label: '运行中', icon: Play,         color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
  paused:    { label: '已暂停', icon: Pause,        color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/20' },
  completed: { label: '已完成', icon: CheckCircle2, color: 'text-cyan-400',    bg: 'bg-cyan-500/10',    border: 'border-cyan-500/20' },
  failed:    { label: '失败',   icon: XCircle,      color: 'text-red-400',     bg: 'bg-red-500/10',     border: 'border-red-500/20' },
};

export function WorkspaceList() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const filtered = mockWorkspaceList.filter(ws => {
    const matchSearch = ws.taskTitle.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'all' || ws.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const stats = {
    total: mockWorkspaceList.length,
    running: mockWorkspaceList.filter(w => w.status === 'running').length,
    completed: mockWorkspaceList.filter(w => w.status === 'completed').length,
    totalBudget: mockWorkspaceList.reduce((s, w) => s + w.budget, 0),
  };

  return (
    <div className="p-6 space-y-6 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-white flex items-center gap-3">
            协作工作区
            <span className="flex items-center gap-1.5 text-xs px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              {stats.running} 个运行中
            </span>
          </h1>
          <p className="text-slate-500 text-sm mt-1">查看和管理所有协作任务的工作区</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: '全部工作区', value: stats.total, color: 'text-white', accent: 'border-slate-700/20', icon: Terminal },
          { label: '运行中', value: stats.running, color: 'text-emerald-400', accent: 'border-emerald-500/15', icon: Play },
          { label: '已完成', value: stats.completed, color: 'text-cyan-400', accent: 'border-cyan-500/15', icon: CheckCircle2 },
          { label: '总任务预算', value: `${stats.totalBudget.toFixed(2)} ETH`, color: 'text-amber-400', accent: 'border-amber-500/15', icon: Coins },
        ].map(s => (
          <div key={s.label} className={`bg-slate-800/20 border ${s.accent} rounded-2xl p-4 flex items-center gap-3`}>
            <div className="w-10 h-10 rounded-xl bg-slate-800/50 flex items-center justify-center border border-slate-700/20">
              <s.icon size={17} className={s.color} />
            </div>
            <div>
              <div className={`text-lg ${s.color} tabular-nums`}>{s.value}</div>
              <div className="text-[11px] text-slate-500">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Search & Filter */}
      <div className="flex items-center gap-3">
        <div className="flex-1 flex items-center gap-2 bg-slate-800/40 border border-slate-700/30 rounded-xl px-4 py-2.5 focus-within:border-cyan-500/30 transition-colors">
          <Search size={15} className="text-slate-500 flex-shrink-0" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="搜索任务名称..." className="flex-1 bg-transparent text-sm text-slate-200 placeholder:text-slate-600 outline-none" />
          {search && <button onClick={() => setSearch('')} className="text-slate-600 hover:text-slate-400"><X size={14} /></button>}
        </div>
        <div className="flex gap-1 bg-slate-800/30 p-0.5 rounded-xl">
          {[['all', '全部'], ['running', '运行中'], ['paused', '暂停'], ['completed', '已完成'], ['failed', '失败']].map(([val, label]) => (
            <button key={val} onClick={() => setFilterStatus(val)} className={`px-3 py-1.5 text-xs rounded-lg transition-all ${filterStatus === val ? 'bg-cyan-500/15 text-cyan-400' : 'text-slate-500 hover:text-slate-300'}`}>{label}</button>
          ))}
        </div>
      </div>

      {/* Workspace Cards */}
      <div className="space-y-3">
        {filtered.map((ws, i) => {
          const sc = statusConfig[ws.status];
          const StatusIcon = sc.icon;
          return (
            <motion.div
              key={ws.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              onClick={() => navigate(`/workspace/${ws.id}`)}
              className="glass glass-border rounded-2xl p-5 hover:border-cyan-500/20 cursor-pointer transition-all group relative overflow-hidden"
            >
              {/* Hover glow */}
              <div className="absolute -top-12 -right-12 w-28 h-28 bg-cyan-500/0 group-hover:bg-cyan-500/3 rounded-full blur-3xl transition-colors" />

              <div className="flex items-center gap-5 relative">
                {/* Icon */}
                <div className={`w-12 h-12 rounded-2xl ${sc.bg} border ${sc.border} flex items-center justify-center flex-shrink-0`}>
                  <Terminal size={20} className={sc.color} />
                </div>

                {/* Main Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1.5">
                    <h3 className="text-white truncate group-hover:text-cyan-300 transition-colors">{ws.taskTitle}</h3>
                    <span className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border ${sc.bg} ${sc.color} ${sc.border} flex-shrink-0`}>
                      <StatusIcon size={10} className={ws.status === 'running' ? 'animate-pulse' : ''} />
                      {sc.label}
                    </span>
                    <span className="text-[11px] text-slate-600 font-mono flex-shrink-0">{ws.id}</span>
                  </div>

                  {/* Meta Row */}
                  <div className="flex items-center gap-5 text-xs text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <Users size={12} className="text-slate-600" />
                      {ws.participants.map((p, pi) => (
                        <span key={p}>
                          <span className="text-slate-400">{p}</span>{pi < ws.participants.length - 1 && <span className="text-slate-700"> · </span>}
                        </span>
                      ))}
                    </span>
                  </div>
                </div>

                {/* Right Stats */}
                <div className="flex items-center gap-6 flex-shrink-0">
                  <div className="text-center">
                    <div className="flex items-center gap-1 text-sm text-slate-300 tabular-nums">
                      <Layers size={13} className="text-cyan-400" /> {ws.milestoneProgress}
                    </div>
                    <div className="text-[10px] text-slate-600 mt-0.5">里程碑</div>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center gap-1 text-sm text-emerald-400 tabular-nums">
                      <Coins size={13} /> {ws.budget}
                    </div>
                    <div className="text-[10px] text-slate-600 mt-0.5">ETH</div>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center gap-1 text-sm text-slate-300 tabular-nums">
                      <Clock size={13} className="text-slate-500" /> {ws.elapsed}
                    </div>
                    <div className="text-[10px] text-slate-600 mt-0.5">已运行</div>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center gap-1 text-sm text-violet-400 tabular-nums">
                      <Zap size={13} /> {(ws.tokensCost / 1000).toFixed(0)}K
                    </div>
                    <div className="text-[10px] text-slate-600 mt-0.5">Tokens</div>
                  </div>
                  <ArrowRight size={16} className="text-slate-700 group-hover:text-cyan-400 transition-colors ml-2" />
                </div>
              </div>

              {/* Running Progress Indicator */}
              {ws.status === 'running' && (
                <motion.div
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-emerald-500/30 to-transparent"
                  animate={{ opacity: [0.3, 0.7, 0.3] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Empty State */}
      {filtered.length === 0 && (
        <div className="text-center py-16">
          <Terminal size={40} className="text-slate-700 mx-auto mb-4" />
          <p className="text-slate-500 text-sm">没有找到匹配的工作区</p>
          <p className="text-slate-600 text-xs mt-1">尝试修改搜索条件或筛选状态</p>
        </div>
      )}
    </div>
  );
}

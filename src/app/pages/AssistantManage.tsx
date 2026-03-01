import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Bot, Plus, Search, Edit3, Trash2, Eye, X, Circle,
  ArrowLeft, AlertTriangle, CheckCircle2, Power, PowerOff,
  Wrench, Shield, Zap, Coins, MoreHorizontal,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { mockAssistants, mockAssistantDetails, DeviceType } from '../data/mockData';
import { AssistantDetailDrawer } from '../components/AssistantDetailDrawer';

const deviceIcon: Record<DeviceType, string> = {
  pc: '💻', mobile: '📱', 'raspberry-pi': '🍓', car: '🚗', camera: '📷', openclaw: '🧩',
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

export function AssistantManage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [selectedAssistantId, setSelectedAssistantId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [actionMenuId, setActionMenuId] = useState<string | null>(null);

  const selectedAssistant = selectedAssistantId ? mockAssistants.find(a => a.id === selectedAssistantId) ?? null : null;
  const selectedDetail = selectedAssistantId ? mockAssistantDetails[selectedAssistantId] ?? null : null;

  const filtered = mockAssistants.filter(a => {
    const matchSearch = a.name.toLowerCase().includes(search.toLowerCase()) || a.did.includes(search);
    const matchStatus = filterStatus === 'all' || a.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const stats = {
    total: mockAssistants.length,
    online: mockAssistants.filter(a => a.status === 'online').length,
    tasking: mockAssistants.filter(a => a.status === 'tasking').length,
    warning: mockAssistants.filter(a => a.status === 'warning').length,
  };

  return (
    <div className="p-6 space-y-6 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/dashboard')} className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-800/50 text-slate-500 hover:text-white transition-colors">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-white flex items-center gap-2">
              AI 助手管理
              <span className="text-xs text-slate-500">{stats.total} 个助手</span>
            </h1>
            <p className="text-slate-500 text-sm mt-0.5">创建、编辑、启停和删除你的 AI 助手</p>
          </div>
        </div>
        <button
          onClick={() => navigate('/dashboard/assistants/new')}
          className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-cyan-400 hover:from-cyan-400 hover:to-cyan-300 text-slate-900 px-5 py-2.5 rounded-xl text-sm transition-all shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 active:scale-[0.98]"
        >
          <Plus size={16} /> 接入新助手
        </button>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: '全部', value: stats.total, color: 'text-white', bg: 'bg-slate-800/30', border: 'border-slate-700/20' },
          { label: '在线', value: stats.online, color: 'text-emerald-400', bg: 'bg-emerald-500/5', border: 'border-emerald-500/15' },
          { label: '任务中', value: stats.tasking, color: 'text-cyan-400', bg: 'bg-cyan-500/5', border: 'border-cyan-500/15' },
          { label: '预警', value: stats.warning, color: 'text-amber-400', bg: 'bg-amber-500/5', border: 'border-amber-500/15' },
        ].map(s => (
          <div key={s.label} className={`${s.bg} border ${s.border} rounded-2xl p-4 text-center`}>
            <div className={`text-2xl ${s.color} tabular-nums`}>{s.value}</div>
            <div className="text-xs text-slate-500 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Search + Filter */}
      <div className="flex items-center gap-3">
        <div className="flex-1 flex items-center gap-2 bg-slate-800/40 border border-slate-700/30 rounded-xl px-4 py-2.5 focus-within:border-cyan-500/30 transition-colors">
          <Search size={15} className="text-slate-500 flex-shrink-0" />
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="搜索助手名称、DID..."
            className="flex-1 bg-transparent text-sm text-slate-200 placeholder:text-slate-600 outline-none"
          />
          {search && <button onClick={() => setSearch('')} className="text-slate-600 hover:text-slate-400"><X size={14} /></button>}
        </div>
        <div className="flex gap-1 bg-slate-800/30 p-0.5 rounded-xl">
          {[['all', '全部'], ['online', '在线'], ['tasking', '任务中'], ['offline', '离线'], ['warning', '预警']].map(([val, label]) => (
            <button key={val} onClick={() => setFilterStatus(val)} className={`px-3 py-1.5 text-xs rounded-lg transition-all ${filterStatus === val ? 'bg-cyan-500/15 text-cyan-400' : 'text-slate-500 hover:text-slate-300'}`}>{label}</button>
          ))}
        </div>
      </div>

      {/* Assistant Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((asst, i) => {
          const detail = mockAssistantDetails[asst.id];
          return (
            <motion.div
              key={asst.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="glass glass-border rounded-2xl p-5 hover:border-slate-600/40 transition-all group relative"
            >
              {/* Action Menu */}
              <div className="absolute top-4 right-4">
                <button
                  onClick={() => setActionMenuId(actionMenuId === asst.id ? null : asst.id)}
                  className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-800/60 text-slate-500 hover:text-white transition-colors"
                >
                  <MoreHorizontal size={16} />
                </button>
                <AnimatePresence>
                  {actionMenuId === asst.id && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: -5 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: -5 }}
                      className="absolute right-0 top-10 w-40 bg-[#0a1020] border border-slate-700/50 rounded-xl shadow-2xl z-20 overflow-hidden"
                    >
                      <button
                        onClick={() => { setSelectedAssistantId(asst.id); setActionMenuId(null); }}
                        className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-slate-300 hover:bg-slate-800/50 hover:text-white transition-colors"
                      >
                        <Eye size={13} /> 查看详情
                      </button>
                      <button
                        onClick={() => { navigate('/dashboard/assistants/new'); setActionMenuId(null); }}
                        className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-slate-300 hover:bg-slate-800/50 hover:text-white transition-colors"
                      >
                        <Edit3 size={13} /> 编辑配置
                      </button>
                      <button className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-slate-300 hover:bg-slate-800/50 hover:text-white transition-colors">
                        {asst.status === 'offline' ? <><Power size={13} className="text-emerald-400" /> 启用助手</> : <><PowerOff size={13} className="text-amber-400" /> 停用助手</>}
                      </button>
                      <div className="border-t border-slate-800/50" />
                      <button
                        onClick={() => { setDeleteConfirmId(asst.id); setActionMenuId(null); }}
                        className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-red-400 hover:bg-red-500/10 transition-colors"
                      >
                        <Trash2 size={13} /> 删除助手
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Header */}
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-slate-800/60 flex items-center justify-center text-xl border border-slate-700/30">
                  {deviceIcon[asst.deviceType]}
                </div>
                <div className="flex-1 min-w-0 pr-8">
                  <div className="text-sm text-white truncate">{asst.name}</div>
                  <div className="text-[11px] text-slate-600 font-mono">{asst.did}</div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border ${statusBg[asst.status]}`}>
                      <Circle size={4} className={`fill-current ${statusColor[asst.status]}`} />
                      {statusLabel[asst.status]}
                    </span>
                    {asst.role !== '-' && (
                      <span className="text-[10px] px-2 py-0.5 bg-violet-500/10 text-violet-400 border border-violet-500/15 rounded-full">{asst.role}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Quick Stats */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="text-center p-2 bg-slate-800/20 rounded-xl">
                  <div className="text-xs text-slate-300 tabular-nums">{asst.sessionsCount}</div>
                  <div className="text-[10px] text-slate-600">会话数</div>
                </div>
                <div className="text-center p-2 bg-slate-800/20 rounded-xl">
                  <div className={`text-xs tabular-nums ${asst.successRate >= 90 ? 'text-emerald-400' : asst.successRate >= 80 ? 'text-amber-400' : 'text-red-400'}`}>{asst.successRate}%</div>
                  <div className="text-[10px] text-slate-600">成功率</div>
                </div>
                <div className="text-center p-2 bg-slate-800/20 rounded-xl">
                  <div className="text-xs text-emerald-400 tabular-nums">{asst.earnedTotal}</div>
                  <div className="text-[10px] text-slate-600">ETH</div>
                </div>
              </div>

              {/* Meta Row */}
              {detail && (
                <div className="flex items-center gap-3 text-[11px] text-slate-500">
                  <span className="flex items-center gap-1"><Wrench size={10} className="text-cyan-400" /> {detail.tools.length} 工具</span>
                  <span className="flex items-center gap-1"><Shield size={10} className="text-red-400" /> {detail.constraints.length} 约束</span>
                  <span className="flex items-center gap-1"><Zap size={10} className="text-violet-400" /> {(asst.tokensUsed24h / 1000).toFixed(0)}K/日</span>
                </div>
              )}

              {/* Warning */}
              {asst.status === 'warning' && (
                <div className="mt-3 flex items-center gap-1.5 text-[11px] text-amber-400 bg-amber-500/5 border border-amber-500/15 rounded-xl px-3 py-2">
                  <AlertTriangle size={12} /> 成本预警：Token 消耗已达阈值
                </div>
              )}

              {/* Quick Actions */}
              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => setSelectedAssistantId(asst.id)}
                  className="flex-1 text-xs text-slate-400 hover:text-cyan-400 bg-slate-800/30 hover:bg-cyan-500/5 border border-slate-700/20 hover:border-cyan-500/20 rounded-xl py-2 transition-colors flex items-center justify-center gap-1"
                >
                  <Eye size={12} /> 详情
                </button>
                <button
                  onClick={() => navigate('/dashboard/assistants/new')}
                  className="flex-1 text-xs text-slate-400 hover:text-white bg-slate-800/30 hover:bg-slate-800/50 border border-slate-700/20 rounded-xl py-2 transition-colors flex items-center justify-center gap-1"
                >
                  <Edit3 size={12} /> 编辑
                </button>
              </div>
            </motion.div>
          );
        })}

        {/* Add New Card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: filtered.length * 0.04 }}
          onClick={() => navigate('/dashboard/assistants/new')}
          className="glass rounded-2xl p-5 border-2 border-dashed border-slate-700/30 hover:border-cyan-500/30 cursor-pointer transition-all flex flex-col items-center justify-center gap-3 min-h-[260px] group"
        >
          <div className="w-14 h-14 rounded-2xl bg-cyan-500/5 border border-cyan-500/15 flex items-center justify-center group-hover:bg-cyan-500/10 transition-colors">
            <Plus size={24} className="text-cyan-400" />
          </div>
          <div className="text-sm text-slate-400 group-hover:text-cyan-400 transition-colors">接入新助手</div>
          <div className="text-xs text-slate-600">支持 PC / 移动端 / 树莓派 / 车载 / 摄像头</div>
        </motion.div>
      </div>

      {/* Delete Confirmation */}
      <AnimatePresence>
        {deleteConfirmId && (() => {
          const asst = mockAssistants.find(a => a.id === deleteConfirmId);
          return (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50" onClick={() => setDeleteConfirmId(null)} />
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="fixed inset-0 flex items-center justify-center z-50 p-6"
              >
                <div className="bg-[#0a1020]/95 backdrop-blur-xl border border-red-500/20 rounded-3xl max-w-sm w-full p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-11 h-11 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                      <Trash2 size={18} className="text-red-400" />
                    </div>
                    <div>
                      <h3 className="text-white">确认删除</h3>
                      <p className="text-xs text-slate-500 mt-0.5">此操作不可撤销</p>
                    </div>
                  </div>
                  <p className="text-sm text-slate-400 mb-5">
                    确定要删除助手 <span className="text-white">{asst?.name}</span> 吗？这将注销其 DID 并清除所有配置数据。进行中的任务将被强制终止。
                  </p>
                  <div className="flex gap-3">
                    <button onClick={() => setDeleteConfirmId(null)} className="flex-1 border border-slate-700/40 text-slate-400 hover:text-white rounded-2xl py-2.5 text-sm transition-colors">取消</button>
                    <button onClick={() => setDeleteConfirmId(null)} className="flex-1 bg-red-500 hover:bg-red-400 text-white rounded-2xl py-2.5 text-sm transition-colors shadow-lg shadow-red-500/20">确认删除</button>
                  </div>
                </div>
              </motion.div>
            </>
          );
        })()}
      </AnimatePresence>

      {/* Detail Drawer */}
      <AnimatePresence>
        {selectedAssistant && selectedDetail && (
          <AssistantDetailDrawer
            assistant={selectedAssistant}
            detail={selectedDetail}
            onClose={() => setSelectedAssistantId(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

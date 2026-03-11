import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router';
import {
  Plus, Search, Edit3, Trash2, Eye, X, Circle,
  ArrowLeft, AlertTriangle, Power, PowerOff,
  Wrench, Shield, Zap, MoreHorizontal, Target,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { assistantDetails } from '../data/mockData';
import { AssistantDetailDrawer } from '../components/AssistantDetailDrawer';
import { getAssistants, deleteAssistant, updateAssistant, type GatewayAssistant } from '../api/gateway';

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

export function AssistantManage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [assistants, setAssistants] = useState<GatewayAssistant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [selectedAssistantId, setSelectedAssistantId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [offlineConfirmId, setOfflineConfirmId] = useState<string | null>(null);
  const [actionMenuId, setActionMenuId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [offlineLoading, setOfflineLoading] = useState(false);
  const [offlineError, setOfflineError] = useState<string | null>(null);
  const [enableLoadingId, setEnableLoadingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    getAssistants()
      .then((p) => setAssistants(p.assistants ?? []))
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (location.pathname !== '/dashboard/assistants' || !(location.state as { refreshAssistants?: boolean })?.refreshAssistants) return;
    setLoading(true);
    setError(null);
    getAssistants()
      .then((p) => setAssistants(p.assistants ?? []))
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false));
    navigate(location.pathname, { replace: true, state: {} });
  }, [location.pathname, location.state, navigate]);

  const selectedAssistant = selectedAssistantId ? assistants.find((a) => a.id === selectedAssistantId) ?? null : null;
  const selectedDetail = selectedAssistantId ? assistantDetails[selectedAssistantId] ?? null : null;

  const filtered = assistants.filter((a) => {
    const matchSearch = a.name.toLowerCase().includes(search.toLowerCase()) || a.id.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'all' || a.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const stats = {
    total: assistants.length,
    online: assistants.filter((a) => a.status === 'online').length,
    tasking: assistants.filter((a) => a.status === 'tasking').length,
    warning: assistants.filter((a) => a.status === 'warning').length,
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
            placeholder="搜索助手名称、ID..."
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

      {error ? (
        <div className="flex items-center gap-2 p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 text-amber-400">
          <AlertTriangle size={18} />
          <span>加载助手列表失败：{error}</span>
        </div>
      ) : null}
      {actionError ? (
        <div className="flex items-center gap-2 p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 text-amber-400">
          <AlertTriangle size={18} />
          <span>操作失败：{actionError}</span>
          <button onClick={() => setActionError(null)} className="ml-auto text-slate-400 hover:text-white">关闭</button>
        </div>
      ) : null}
      {!error && loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
          <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
          <span>加载中…</span>
        </div>
      ) : (
      <>
      {/* Assistant Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((asst, i) => {
          const detail = assistantDetails[asst.id];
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
                        onClick={() => { navigate(`/dashboard/assistants/${asst.id}/config`); setActionMenuId(null); }}
                        className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-slate-300 hover:bg-slate-800/50 hover:text-white transition-colors"
                      >
                        <Edit3 size={13} /> 编辑配置
                      </button>
                      <button
                        onClick={() => { if (!asst.isDelisted) { navigate(`/dashboard/training/${asst.id}`); setActionMenuId(null); } }}
                        disabled={!!asst.isDelisted}
                        className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-slate-300 hover:bg-slate-800/50 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                      >
                        <Target size={13} /> 进入训练场
                      </button>
                      <button
                        onClick={async () => {
                          if (asst.isDelisted) {
                            setEnableLoadingId(asst.id);
                            setActionError(null);
                            try {
                              await updateAssistant(asst.id, { isDelisted: false });
                              const p = await getAssistants();
                              setAssistants(p.assistants ?? []);
                              setActionMenuId(null);
                            } catch (err) {
                              setActionError(err instanceof Error ? err.message : String(err));
                            } finally {
                              setEnableLoadingId(null);
                            }
                          } else {
                            setOfflineConfirmId(asst.id);
                            setActionMenuId(null);
                          }
                        }}
                        disabled={enableLoadingId === asst.id}
                        className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-slate-300 hover:bg-slate-800/50 hover:text-white transition-colors disabled:opacity-50"
                      >
                        {enableLoadingId === asst.id ? (
                          <span className="flex items-center gap-2"><span className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin" /> 启用中…</span>
                        ) : asst.isDelisted ? (
                          <><Power size={13} className="text-emerald-400" /> 启用助手</>
                        ) : (
                          <><PowerOff size={13} className="text-amber-400" /> 停用助手</>
                        )}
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
                  {providerIcon[asst.provider]}
                </div>
                <div className="flex-1 min-w-0 pr-8">
                  <div className="text-sm text-white truncate">{asst.name}</div>
                  <div className="text-[11px] text-slate-600 font-mono truncate">{asst.id}</div>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border ${statusBg[asst.status] ?? statusBg.offline}`}>
                      <Circle size={4} className={`fill-current ${statusColor[asst.status] ?? statusColor.offline}`} />
                      {statusLabel[asst.status] ?? statusLabel.offline}
                    </span>
                    {asst.isDelisted && (
                      <span className="text-[10px] px-2 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full">已下架</span>
                    )}
                    <span className="text-[10px] px-2 py-0.5 bg-slate-700/50 text-slate-500 border border-slate-600/30 rounded-full">{asst.provider}</span>
                  </div>
                </div>
              </div>

              {/* Quick Stats (from API we only have id/name/provider/status; show — or detail if mock exists) */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="text-center p-2 bg-slate-800/20 rounded-xl">
                  <div className="text-xs text-slate-300 tabular-nums">{detail ? detail.metrics.sessionsCount : '—'}</div>
                  <div className="text-[10px] text-slate-600">会话数</div>
                </div>
                <div className="text-center p-2 bg-slate-800/20 rounded-xl">
                  <div className="text-xs text-slate-300 tabular-nums">{detail ? `${detail.metrics.successRate}%` : '—'}</div>
                  <div className="text-[10px] text-slate-600">成功率</div>
                </div>
                <div className="text-center p-2 bg-slate-800/20 rounded-xl">
                  <div className="text-xs text-slate-300 tabular-nums">{detail ? detail.metrics.earnedSettled : '—'}</div>
                  <div className="text-[10px] text-slate-600">ETH</div>
                </div>
              </div>

              {/* Meta Row */}
              {detail && (
                <div className="flex items-center gap-3 text-[11px] text-slate-500">
                  <span className="flex items-center gap-1"><Wrench size={10} className="text-cyan-400" /> {detail.tools.length} 工具</span>
                  <span className="flex items-center gap-1"><Shield size={10} className="text-red-400" /> {detail.constraints.length} 约束</span>
                  <span className="flex items-center gap-1"><Zap size={10} className="text-violet-400" /> {(detail.metrics.tokens24h / 1000).toFixed(0)}K/日</span>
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
                  onClick={() => navigate(`/dashboard/assistants/${asst.id}/config`)}
                  className="flex-1 text-xs text-slate-400 hover:text-white bg-slate-800/30 hover:bg-slate-800/50 border border-slate-700/20 rounded-xl py-2 transition-colors flex items-center justify-center gap-1"
                >
                  <Edit3 size={12} /> 编辑
                </button>
                <button
                  onClick={() => !asst.isDelisted && navigate(`/dashboard/training/${asst.id}`)}
                  disabled={!!asst.isDelisted}
                  className="flex-1 text-xs text-slate-400 hover:text-cyan-400 bg-slate-800/30 hover:bg-cyan-500/5 border border-slate-700/20 hover:border-cyan-500/20 rounded-xl py-2 transition-colors flex items-center justify-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:text-slate-400 disabled:hover:bg-slate-800/30"
                >
                  <Target size={12} /> 训练场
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
      </>
      )}

      {/* Delete Confirmation */}
      <AnimatePresence>
        {deleteConfirmId && (() => {
          const asst = assistants.find(a => a.id === deleteConfirmId);
          return (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50" onClick={() => { setDeleteConfirmId(null); setDeleteError(null); }} />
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
                  {deleteError && (
                    <p className="text-sm text-red-400 mb-3 flex items-center gap-2">
                      <AlertTriangle size={14} /> {deleteError}
                    </p>
                  )}
                  <div className="flex gap-3">
                    <button onClick={() => { setDeleteConfirmId(null); setDeleteError(null); }} className="flex-1 border border-slate-700/40 text-slate-400 hover:text-white rounded-2xl py-2.5 text-sm transition-colors" disabled={deleteLoading}>取消</button>
                    <button
                      onClick={async () => {
                        if (!deleteConfirmId) return;
                        setDeleteLoading(true);
                        setDeleteError(null);
                        try {
                          await deleteAssistant(deleteConfirmId);
                          const p = await getAssistants();
                          setAssistants(p.assistants ?? []);
                          setDeleteConfirmId(null);
                        } catch (err) {
                          setDeleteError(err instanceof Error ? err.message : String(err));
                        } finally {
                          setDeleteLoading(false);
                        }
                      }}
                      disabled={deleteLoading}
                      className="flex-1 bg-red-500 hover:bg-red-400 text-white rounded-2xl py-2.5 text-sm transition-colors shadow-lg shadow-red-500/20 disabled:opacity-60"
                    >
                      {deleteLoading ? '删除中…' : '确认删除'}
                    </button>
                  </div>
                </div>
              </motion.div>
            </>
          );
        })()}
      </AnimatePresence>

      {/* Offline (下架) Confirmation */}
      <AnimatePresence>
        {offlineConfirmId && (() => {
          const asst = assistants.find(a => a.id === offlineConfirmId);
          return (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50" onClick={() => { setOfflineConfirmId(null); setOfflineError(null); }} />
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="fixed inset-0 flex items-center justify-center z-50 p-6"
              >
                <div className="bg-[#0a1020]/95 backdrop-blur-xl border border-amber-500/20 rounded-3xl max-w-sm w-full p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                      <PowerOff size={18} className="text-amber-400" />
                    </div>
                    <div>
                      <h3 className="text-white">确认下架</h3>
                      <p className="text-xs text-slate-500 mt-0.5">助手将不再接收新任务</p>
                    </div>
                  </div>
                  <p className="text-sm text-slate-400 mb-5">
                    确定要下架助手 <span className="text-white">{asst?.name}</span> 吗？下架后平台保留全部协作经验，经验数据归平台所有。
                  </p>
                  {offlineError && (
                    <p className="text-sm text-red-400 mb-3 flex items-center gap-2">
                      <AlertTriangle size={14} /> {offlineError}
                    </p>
                  )}
                  <div className="flex gap-3">
                    <button onClick={() => { setOfflineConfirmId(null); setOfflineError(null); }} className="flex-1 border border-slate-700/40 text-slate-400 hover:text-white rounded-2xl py-2.5 text-sm transition-colors" disabled={offlineLoading}>取消</button>
                    <button
                      onClick={async () => {
                        if (!offlineConfirmId) return;
                        setOfflineLoading(true);
                        setOfflineError(null);
                        try {
                          await updateAssistant(offlineConfirmId, { isDelisted: true });
                          const p = await getAssistants();
                          setAssistants(p.assistants ?? []);
                          setOfflineConfirmId(null);
                          setSelectedAssistantId(null);
                        } catch (err) {
                          setOfflineError(err instanceof Error ? err.message : String(err));
                        } finally {
                          setOfflineLoading(false);
                        }
                      }}
                      disabled={offlineLoading}
                      className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-900 rounded-2xl py-2.5 text-sm transition-colors shadow-lg shadow-amber-500/20 disabled:opacity-60"
                    >
                      {offlineLoading ? '下架中…' : '确认下架'}
                    </button>
                  </div>
                </div>
              </motion.div>
            </>
          );
        })()}
      </AnimatePresence>

      {/* Detail Drawer */}
      <AnimatePresence>
        {selectedAssistant && (
          <AssistantDetailDrawer
            onNavigateToTraining={(id) => { setSelectedAssistantId(null); navigate(`/dashboard/training/${id}`); }}
            onOffline={(id) => { setOfflineConfirmId(id); }}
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

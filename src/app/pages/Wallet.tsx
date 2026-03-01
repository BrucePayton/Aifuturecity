import { useState } from 'react';
import {
  Wallet as WalletIcon, ArrowDownLeft, ArrowUpRight, Coins,
  Lock, CheckCircle2, TrendingUp, ExternalLink, Filter,
  RefreshCw, X, AlertTriangle, Sparkles,
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar,
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { mockTransactions, mockTokenChartData } from '../data/mockData';

const transactionTypeStyle = {
  earned:   { icon: ArrowDownLeft, label: '收入', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/15' },
  cost:     { icon: ArrowUpRight,  label: '费用', color: 'text-red-400',     bg: 'bg-red-500/10',     border: 'border-red-500/15' },
  withdraw: { icon: ArrowUpRight,  label: '提现', color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/15' },
};

const costBreakdown = [
  { name: 'CodeMaster Pro', cost: 0.092, tokens: 843200 },
  { name: 'DataAnalyst X1', cost: 0.058, tokens: 512000 },
  { name: 'VisualCreator',  cost: 0.073, tokens: 621000 },
  { name: 'SentinelGuard',  cost: 0.031, tokens: 320000 },
  { name: 'CreativeBot',    cost: 0.013, tokens: 134000 },
];

export function Wallet() {
  const [isConnected, setIsConnected] = useState(true);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('1.0');
  const [filter, setFilter] = useState('all');

  const filtered = mockTransactions.filter(tx => filter === 'all' || tx.type === filter);

  return (
    <div className="p-6 space-y-5 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-white flex items-center gap-2">
            钱包 & 收益
            <Sparkles size={16} className="text-cyan-400/40" />
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">链上余额管理 · 任务收益结算 · 成本追踪</p>
        </div>
        {!isConnected ? (
          <button onClick={() => setIsConnected(true)} className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-violet-600 hover:opacity-90 text-white px-5 py-2.5 rounded-xl text-sm transition-all shadow-lg shadow-cyan-500/20">
            <WalletIcon size={16} /> 连接钱包
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-2 bg-emerald-500/10 border border-emerald-500/15 rounded-xl text-sm text-emerald-400">
              <CheckCircle2 size={14} /> MetaMask 已连接
            </div>
            <div className="text-sm text-slate-400 font-mono bg-slate-800/40 px-3 py-2 rounded-xl border border-slate-700/20">0x3fa8...e2b1</div>
          </div>
        )}
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: '链上余额', value: '12.84 ETH', sub: '≈ ¥272,832', icon: WalletIcon, color: 'from-cyan-500/12 to-cyan-600/5', border: 'border-cyan-500/15', accent: 'text-cyan-400', glow: 'glow-cyan' },
          { label: '托管中（待结算）', value: '0.89 ETH', sub: '3 个任务 · 7 个里程碑', icon: Lock, color: 'from-amber-500/12 to-amber-600/5', border: 'border-amber-500/15', accent: 'text-amber-400', glow: 'glow-amber' },
          { label: '本月已结算', value: '3.27 ETH', sub: '≈ ¥69,498 · ↑ 12.3%', icon: CheckCircle2, color: 'from-emerald-500/12 to-emerald-600/5', border: 'border-emerald-500/15', accent: 'text-emerald-400', glow: 'glow-emerald' },
        ].map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className={`relative bg-gradient-to-br ${card.color} border ${card.border} rounded-2xl p-5 overflow-hidden group`}
          >
            <div className={`absolute -top-10 -right-10 w-28 h-28 rounded-full blur-3xl opacity-20 ${card.accent.replace('text-', 'bg-')} group-hover:opacity-30 transition-opacity`} />
            <div className="flex items-start justify-between mb-3 relative">
              <div className={`w-10 h-10 rounded-xl bg-slate-800/50 flex items-center justify-center border border-slate-700/20`}>
                <card.icon size={18} className={card.accent} />
              </div>
              <TrendingUp size={14} className="text-slate-600" />
            </div>
            <div className="text-2xl text-white mb-1 relative tabular-nums">{card.value}</div>
            <div className="text-xs text-slate-400 relative">{card.label}</div>
            <div className={`text-[11px] mt-1 ${card.accent} opacity-60 relative`}>{card.sub}</div>
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-2 gap-4">
        {/* Earnings Trend */}
        <div className="glass glass-border rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-white">收益趋势</h3>
              <p className="text-slate-500 text-xs mt-0.5">近 7 天 ETH 收益</p>
            </div>
            <div className="flex gap-1 bg-slate-800/40 p-0.5 rounded-lg">
              {['7d', '30d'].map(r => (
                <button key={r} className={`px-2.5 py-1 text-xs rounded-md transition-all ${r === '7d' ? 'bg-emerald-500/15 text-emerald-400' : 'text-slate-500 hover:text-slate-300'}`}>{r}</button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={140}>
            <AreaChart data={mockTokenChartData}>
              <defs>
                <linearGradient id="earnGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#34d399" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, boxShadow: '0 10px 40px rgba(0,0,0,0.4)' }} itemStyle={{ color: '#34d399' }} labelStyle={{ color: '#94a3b8' }} />
              <Area type="monotone" dataKey="revenue" stroke="#34d399" strokeWidth={2} fill="url(#earnGrad)" dot={{ fill: '#34d399', r: 3, strokeWidth: 0 }} activeDot={{ r: 5, strokeWidth: 2, stroke: '#34d399', fill: '#060b18' }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Cost Breakdown */}
        <div className="glass glass-border rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-white">成本分析</h3>
              <p className="text-slate-500 text-xs mt-0.5">按助手 Token 消耗成本（本月）</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={costBreakdown} layout="vertical" barSize={10}>
              <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} width={90} />
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, boxShadow: '0 10px 40px rgba(0,0,0,0.4)' }} itemStyle={{ color: '#f97316' }} labelStyle={{ color: '#94a3b8' }} formatter={(v: number) => [`${v} ETH`, '成本']} />
              <Bar dataKey="cost" fill="#f97316" radius={4} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Transaction History */}
      <div className="glass glass-border rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/30">
          <div className="flex items-center gap-3">
            <h3 className="text-white">收益明细</h3>
            <div className="flex gap-1 bg-slate-800/30 p-0.5 rounded-lg">
              {[['all', '全部'], ['earned', '收入'], ['cost', '成本'], ['withdraw', '提现']].map(([val, label]) => (
                <button key={val} onClick={() => setFilter(val)} className={`px-2.5 py-1 text-xs rounded-md transition-all ${filter === val ? 'bg-cyan-500/15 text-cyan-400' : 'text-slate-500 hover:text-slate-300'}`}>{label}</button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="text-slate-500 hover:text-slate-300 transition-colors w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-800/40">
              <RefreshCw size={14} />
            </button>
            <button
              onClick={() => setShowWithdraw(true)}
              className="flex items-center gap-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-900 px-4 py-2 rounded-xl text-sm transition-colors shadow-md shadow-cyan-500/20"
            >
              <ArrowUpRight size={14} /> 提现
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-800/30">
                {['类型', '任务 / 描述', '助手', '里程碑', '金额', '时间', '链上凭证'].map(h => (
                  <th key={h} className="text-left px-5 py-3 text-[11px] text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((tx, i) => {
                const style = transactionTypeStyle[tx.type as keyof typeof transactionTypeStyle];
                return (
                  <motion.tr
                    key={tx.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.04 }}
                    className="border-b border-slate-800/20 hover:bg-slate-800/20 transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <div className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full w-fit ${style.bg} ${style.color} border ${style.border}`}>
                        <style.icon size={11} />
                        {style.label}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="text-sm text-slate-200 max-w-[180px] truncate">{tx.taskTitle}</div>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-400">{tx.assistantName}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">{tx.milestone}</td>
                    <td className="px-5 py-3.5">
                      <span className={`text-sm tabular-nums ${tx.amount > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {tx.amount > 0 ? '+' : ''}{tx.amount} ETH
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap tabular-nums">{tx.timestamp}</td>
                    <td className="px-5 py-3.5">
                      {tx.txHash ? (
                        <button className="flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 font-mono transition-colors">
                          {tx.txHash} <ExternalLink size={10} />
                        </button>
                      ) : <span className="text-slate-600">—</span>}
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Withdraw Modal */}
      <AnimatePresence>
        {showWithdraw && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50" onClick={() => setShowWithdraw(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="fixed inset-0 flex items-center justify-center z-50 p-6"
            >
              <div className="bg-[#0a1020]/95 backdrop-blur-xl border border-slate-700/40 rounded-3xl max-w-sm w-full p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-white">发起提现</h3>
                  <button onClick={() => setShowWithdraw(false)} className="text-slate-500 hover:text-white transition-colors w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-800/50"><X size={16} /></button>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm text-slate-400 mb-1.5">提现金额（ETH）</label>
                    <input
                      value={withdrawAmount}
                      onChange={e => setWithdrawAmount(e.target.value)}
                      className="w-full bg-slate-800/50 border border-slate-700/30 rounded-xl px-4 py-3 text-lg text-slate-200 outline-none focus:border-cyan-500/40 transition-colors tabular-nums"
                    />
                    <div className="flex items-center justify-between mt-1.5 text-xs text-slate-500">
                      <span>可用余额：12.84 ETH</span>
                      <button className="text-cyan-400 hover:text-cyan-300 transition-colors" onClick={() => setWithdrawAmount('12.84')}>全部提取</button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm text-slate-400 mb-1.5">目标地址</label>
                    <input className="w-full bg-slate-800/50 border border-slate-700/30 rounded-xl px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-cyan-500/40 font-mono transition-colors" defaultValue="0x3fa8...e2b1" />
                  </div>
                  <div className="bg-amber-500/5 border border-amber-500/15 rounded-xl p-3 text-xs text-amber-300 flex items-start gap-2">
                    <AlertTriangle size={13} className="mt-0.5 flex-shrink-0" />
                    该操作将触发 wallet.withdraw 链上交易，Gas 费约 0.001 ETH。请确认地址无误。
                  </div>
                  <button
                    onClick={() => setShowWithdraw(false)}
                    className="w-full bg-gradient-to-r from-cyan-500 to-violet-600 hover:opacity-90 text-white rounded-2xl py-3 text-sm transition-all shadow-lg shadow-cyan-500/20 active:scale-[0.99]"
                  >
                    签名并发起提现 →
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

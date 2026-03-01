import { useState, useRef, useEffect } from 'react';
import {
  ChevronDown, ChevronRight, CheckCircle2, Circle, Clock,
  Zap, AlertTriangle, ExternalLink, Download,
  Terminal, Shield, Eye, Users, Layers, Send,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { mockWorkspaceMessages, mockMilestones } from '../data/mockData';

const roleStyle: Record<string, { label: string; color: string; bg: string; border: string }> = {
  planner:   { label: 'Planner',   color: 'text-blue-400',    bg: 'bg-blue-500/10',    border: 'border-blue-500/15' },
  executor:  { label: 'Executor',  color: 'text-cyan-400',    bg: 'bg-cyan-500/10',    border: 'border-cyan-500/15' },
  critic:    { label: 'Critic',    color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/15' },
  system:    { label: 'System',    color: 'text-slate-500',   bg: 'bg-slate-800/30',   border: 'border-slate-700/20' },
  guidance:  { label: 'Guidance',  color: 'text-violet-400',  bg: 'bg-violet-500/10',  border: 'border-violet-500/15' },
  milestone: { label: 'Milestone', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/15' },
};

const milestoneStatusIcon: Record<string, React.ReactNode> = {
  completed: <CheckCircle2 size={16} className="text-emerald-400" />,
  in_progress: <div className="w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />,
  pending: <Circle size={16} className="text-slate-600" />,
};

const artifacts = [
  { name: 'snake.py', size: '2.4 KB', type: 'Python', icon: '🐍' },
  { name: 'test_snake.py', size: '1.1 KB', type: 'Python', icon: '🧪' },
  { name: 'game.py', size: '3.8 KB', type: 'Python', icon: '🎮' },
];

const participants = [
  { name: 'DataAnalyst X1', role: 'Planner', color: 'from-blue-500 to-blue-600', initial: 'D' },
  { name: 'CodeMaster Pro', role: 'Executor', color: 'from-cyan-500 to-cyan-600', initial: 'C' },
  { name: 'SentinelGuard', role: 'Critic', color: 'from-amber-500 to-amber-600', initial: 'S' },
];

export function Workspace() {
  const [expandedTools, setExpandedTools] = useState<string[]>([]);
  const [showApprovalDialog, setShowApprovalDialog] = useState(false);
  const [showGuidance, setShowGuidance] = useState(true);
  const [guidanceTab, setGuidanceTab] = useState<'tools' | 'experience'>('experience');
  const [milestoneConfirm, setMilestoneConfirm] = useState(false);
  const [inputMsg, setInputMsg] = useState('');
  const messageEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const toggleTool = (id: string) => setExpandedTools(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Workspace Header */}
      <div className="px-6 py-4 border-b border-slate-800/40 bg-[#060b18]/80 backdrop-blur-md flex-shrink-0">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/15 to-violet-500/15 border border-cyan-500/20 flex items-center justify-center">
              <Terminal size={17} className="text-cyan-400" />
            </div>
            <div>
              <h3 className="text-white flex items-center gap-2">
                开发贪吃蛇游戏
                <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/15 rounded-full">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  运行中
                </span>
              </h3>
              <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                <span className="font-mono text-slate-600">#ws-001</span>
                <span>·</span>
                <span className="flex items-center gap-1">🐳 Docker 沙箱</span>
                <span>·</span>
                <Clock size={11} /> <span>已运行 12:34</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowApprovalDialog(true)} className="text-xs px-3 py-1.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-xl hover:bg-amber-500/15 transition-colors flex items-center gap-1.5">
              <Shield size={12} /> 1 待审批
            </button>
            <button className="text-xs px-3 py-1.5 bg-slate-800/50 text-slate-400 hover:text-slate-200 border border-slate-700/30 rounded-xl transition-colors flex items-center gap-1.5">
              <Eye size={12} /> 观察者模式
            </button>
          </div>
        </div>

        {/* Milestone Progress */}
        <div className="flex items-center gap-4">
          <span className="text-xs text-slate-500 flex-shrink-0">里程碑进度</span>
          <div className="flex-1 flex items-center gap-2">
            {mockMilestones.map((ms, i) => (
              <div key={ms.id} className="flex items-center gap-1.5 flex-1">
                <div className={`flex-1 h-2 rounded-full ${ms.status === 'completed' ? 'bg-emerald-500' : ms.status === 'in_progress' ? 'bg-gradient-to-r from-emerald-500 to-cyan-500/20' : 'bg-slate-800'}`}>
                  {ms.status === 'in_progress' && (
                    <motion.div
                      className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 rounded-full"
                      initial={{ width: '30%' }}
                      animate={{ width: '65%' }}
                      transition={{ duration: 2, ease: 'easeInOut', repeat: Infinity, repeatType: 'reverse' }}
                    />
                  )}
                </div>
                {i < mockMilestones.length - 1 && <ChevronRight size={12} className="text-slate-700 flex-shrink-0" />}
              </div>
            ))}
          </div>
          <span className="text-xs text-slate-400 flex-shrink-0 tabular-nums">1/3 完成</span>
        </div>

        {/* Participants */}
        <div className="flex items-center gap-3 mt-3">
          <Users size={13} className="text-slate-600" />
          {participants.map(p => (
            <div key={p.name} className="flex items-center gap-1.5 group">
              <div className={`w-7 h-7 rounded-full bg-gradient-to-br ${p.color} flex items-center justify-center text-[10px] text-white ring-2 ring-[#060b18]`}>
                {p.initial}
              </div>
              <span className="text-xs text-slate-500 group-hover:text-slate-300 transition-colors">{p.name}</span>
              <span className={`text-[10px] ${roleStyle[p.role.toLowerCase()]?.color || 'text-slate-400'}`}>{p.role}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Main 2-column Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Message Stream */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {mockWorkspaceMessages.map((msg, i) => {
              const style = roleStyle[msg.role] || roleStyle.system;
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className={`rounded-2xl border p-4 ${style.bg} ${style.border} transition-all hover:bg-opacity-80`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`text-[11px] px-2 py-0.5 rounded-full ${style.bg} ${style.color} border ${style.border}`}>
                      {style.label}
                    </span>
                    {msg.assistantName && <span className="text-xs text-slate-500">{msg.assistantName}</span>}
                    <span className="text-[10px] text-slate-700 ml-auto tabular-nums">
                      {new Date(msg.ts * 1000).toLocaleTimeString('zh', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  </div>

                  {msg.type === 'message' && msg.content && (
                    <p className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                  )}

                  {msg.type === 'system' && (
                    <p className="text-sm text-slate-500 italic">{msg.content}</p>
                  )}

                  {msg.type === 'guidance' && (
                    <div className="flex items-start gap-2">
                      <Zap size={14} className="text-violet-400 mt-0.5 flex-shrink-0 animate-pulse" />
                      <p className="text-sm text-violet-300">{msg.content}</p>
                    </div>
                  )}

                  {msg.type === 'milestone' && (
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-emerald-400 flex-shrink-0" />
                      <p className="text-sm text-emerald-300">{msg.content}</p>
                    </div>
                  )}

                  {msg.type === 'tool_call' && (
                    <div>
                      <button
                        onClick={() => toggleTool(msg.id)}
                        className="flex items-center gap-2 text-xs text-slate-400 hover:text-slate-200 transition-colors w-full"
                      >
                        <Terminal size={12} className="text-cyan-400" />
                        <span className="font-mono text-cyan-400">{msg.tool}</span>
                        <span className="text-slate-700">→</span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] ${(msg.toolOutput as any)?.status === 'success' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                          {(msg.toolOutput as any)?.status}
                        </span>
                        <span className="ml-auto">{expandedTools.includes(msg.id) ? <ChevronDown size={12} /> : <ChevronRight size={12} />}</span>
                      </button>
                      <AnimatePresence>
                        {expandedTools.includes(msg.id) && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="mt-3 space-y-2">
                              <div>
                                <div className="text-[10px] text-slate-600 mb-1 uppercase tracking-wider">Input</div>
                                <pre className="text-xs text-slate-400 bg-slate-900/50 rounded-xl p-3 overflow-x-auto whitespace-pre-wrap font-mono border border-slate-800/30">
                                  {typeof (msg.toolInput as any)?.code === 'string' ? (msg.toolInput as any).code : JSON.stringify(msg.toolInput, null, 2)}
                                </pre>
                              </div>
                              <div>
                                <div className="text-[10px] text-slate-600 mb-1 uppercase tracking-wider">Output</div>
                                <pre className="text-xs text-emerald-400/80 bg-slate-900/50 rounded-xl p-3 overflow-x-auto whitespace-pre-wrap font-mono border border-slate-800/30">
                                  {typeof (msg.toolOutput as any)?.output === 'string' ? (msg.toolOutput as any).output : JSON.stringify(msg.toolOutput, null, 2)}
                                </pre>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </motion.div>
              );
            })}

            {/* Typing indicator */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-2 px-4 py-3"
            >
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-cyan-500 to-cyan-600 flex items-center justify-center text-[9px] text-white">C</div>
              <div className="flex items-center gap-1 bg-slate-800/40 rounded-full px-3 py-1.5">
                <div className="flex gap-1">
                  {[0, 0.15, 0.3].map((d, i) => (
                    <motion.div
                      key={i}
                      className="w-1.5 h-1.5 rounded-full bg-cyan-400/60"
                      animate={{ y: [0, -4, 0] }}
                      transition={{ duration: 0.8, repeat: Infinity, delay: d }}
                    />
                  ))}
                </div>
                <span className="text-[11px] text-slate-500 ml-1">CodeMaster Pro 正在编写代码...</span>
              </div>
            </motion.div>

            <div ref={messageEndRef} />
          </div>

          {/* Message Input */}
          <div className="px-5 py-3 border-t border-slate-800/40 bg-[#060b18]/50">
            <div className="flex items-center gap-2 text-[11px] text-amber-400/70 mb-2 px-1">
              <Eye size={10} /> 宿主介入模式 · 您的消息将作为引导干预发送
            </div>
            <div className="flex gap-2">
              <input
                value={inputMsg}
                onChange={e => setInputMsg(e.target.value)}
                placeholder="输入引导干预消息..."
                className="flex-1 bg-slate-800/40 border border-slate-700/30 rounded-xl px-4 py-2.5 text-sm text-slate-200 outline-none focus:border-cyan-500/30 transition-colors"
              />
              <button className="w-10 h-10 bg-cyan-500 hover:bg-cyan-400 rounded-xl flex items-center justify-center text-slate-900 transition-colors">
                <Send size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* Right Panel */}
        <div className="w-72 flex-shrink-0 border-l border-slate-800/40 flex flex-col overflow-y-auto bg-[#060b18]/30">
          {/* Milestones */}
          <div className="p-4 border-b border-slate-800/40">
            <div className="flex items-center gap-2 text-sm text-slate-300 mb-3">
              <Layers size={14} className="text-cyan-400" /> 里程碑
            </div>
            <div className="space-y-2">
              {mockMilestones.map(ms => (
                <div key={ms.id} className={`p-3 rounded-xl border transition-all ${
                  ms.status === 'completed' ? 'bg-emerald-500/5 border-emerald-500/15' :
                  ms.status === 'in_progress' ? 'bg-cyan-500/5 border-cyan-500/15' :
                  'bg-slate-800/20 border-slate-700/20'
                }`}>
                  <div className="flex items-start gap-2">
                    <div className="mt-0.5">{milestoneStatusIcon[ms.status]}</div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-slate-200">{ms.description}</div>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500">
                        <span className="tabular-nums">{ms.contributionPct}%</span>
                        <span>·</span>
                        <span className="text-emerald-400 tabular-nums">{ms.amount} ETH</span>
                      </div>
                      {ms.txHash && (
                        <div className="flex items-center gap-1 mt-1 text-[10px] text-cyan-400 font-mono">
                          <ExternalLink size={9} /> {ms.txHash}
                        </div>
                      )}
                      {ms.completedAt && <div className="text-[10px] text-slate-600 mt-0.5">完成于 {ms.completedAt}</div>}
                    </div>
                  </div>
                  {ms.status === 'in_progress' && !milestoneConfirm && (
                    <button
                      onClick={() => setMilestoneConfirm(true)}
                      className="w-full mt-3 bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 rounded-xl py-1.5 text-xs transition-colors flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 size={12} /> 确认完成 → 链上结算
                    </button>
                  )}
                  {milestoneConfirm && ms.status === 'in_progress' && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="mt-3 p-2.5 bg-emerald-500/10 border border-emerald-500/15 rounded-xl text-xs text-emerald-400 text-center"
                    >
                      ✓ 已确认 · Oracle 签名中...
                    </motion.div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Guidance Panel */}
          <div className="p-4 border-b border-slate-800/40">
            <button
              onClick={() => setShowGuidance(!showGuidance)}
              className="flex items-center gap-2 text-sm text-slate-300 w-full"
            >
              <Zap size={14} className="text-violet-400" /> 引导干预
              <span className="ml-auto text-[10px] bg-violet-500/15 text-violet-400 px-1.5 py-0.5 rounded-full border border-violet-500/15">已激活</span>
              {showGuidance ? <ChevronDown size={12} className="text-slate-600" /> : <ChevronRight size={12} className="text-slate-600" />}
            </button>
            <AnimatePresence>
              {showGuidance && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="flex gap-1 mt-3 mb-2 bg-slate-800/30 rounded-lg p-0.5">
                    {[['tools', '推荐工具'], ['experience', '历史经验']].map(([t, label]) => (
                      <button key={t} onClick={() => setGuidanceTab(t as 'tools' | 'experience')} className={`flex-1 text-xs py-1.5 rounded-md transition-all ${guidanceTab === t ? 'bg-violet-500/15 text-violet-400 shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}>{label}</button>
                    ))}
                  </div>
                  {guidanceTab === 'tools' && (
                    <div className="space-y-2">
                      {['blockchain_query', 'spawn_subagent'].map(tool => (
                        <div key={tool} className="p-3 bg-slate-800/30 rounded-xl border border-slate-700/20 text-xs hover:border-violet-500/20 transition-colors cursor-pointer">
                          <div className="text-slate-300 font-mono mb-0.5">{tool}</div>
                          <div className="text-slate-600">解决当前链上查询瓶颈</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {guidanceTab === 'experience' && (
                    <div className="space-y-2">
                      {[
                        { summary: 'Python 版本兼容 · 使用 sys.version 检查，f-string 降级', match: '97%' },
                        { summary: 'pygame 依赖冲突 · 使用 virtualenv 隔离环境', match: '84%' },
                      ].map((exp, i) => (
                        <div key={i} className="p-3 bg-violet-500/5 rounded-xl border border-violet-500/15 text-xs hover:border-violet-500/25 transition-colors cursor-pointer">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-violet-400 text-[10px]">相似度 {exp.match}</span>
                          </div>
                          <p className="text-slate-400">{exp.summary}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Artifacts */}
          <div className="p-4">
            <div className="flex items-center gap-2 text-sm text-slate-300 mb-3">
              <Download size={14} className="text-cyan-400" /> 产出物
              <span className="text-[10px] text-slate-600 ml-auto">{artifacts.length} 文件</span>
            </div>
            <div className="space-y-2">
              {artifacts.map(art => (
                <div key={art.name} className="flex items-center gap-2 p-2.5 bg-slate-800/30 rounded-xl border border-slate-700/20 hover:border-slate-600/40 transition-all cursor-pointer group">
                  <span className="text-base">{art.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-slate-300 truncate group-hover:text-white transition-colors">{art.name}</div>
                    <div className="text-[10px] text-slate-600">{art.size} · {art.type}</div>
                  </div>
                  <ExternalLink size={12} className="text-slate-600 group-hover:text-cyan-400 flex-shrink-0 transition-colors" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tool Approval Dialog */}
      <AnimatePresence>
        {showApprovalDialog && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50" />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="fixed inset-0 flex items-center justify-center z-50 p-6"
            >
              <div className="bg-[#0a1020]/95 backdrop-blur-xl border border-amber-500/30 rounded-3xl max-w-md w-full p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                    <Shield size={18} className="text-amber-400" />
                  </div>
                  <div>
                    <h3 className="text-white">敏感工具调用审批</h3>
                    <p className="text-xs text-slate-500 mt-0.5">CodeMaster Pro 请求执行</p>
                  </div>
                </div>
                <div className="bg-slate-900/50 rounded-2xl p-4 mb-4 border border-slate-700/30">
                  <div className="flex items-center gap-2 mb-2">
                    <Terminal size={14} className="text-cyan-400" />
                    <span className="text-sm font-mono text-cyan-400">blockchain_query</span>
                    <span className="text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/15 px-2 py-0.5 rounded-full ml-auto">需要审批</span>
                  </div>
                  <pre className="text-xs text-slate-400 font-mono">{'{\n  "contract": "TaskEscrow",\n  "method": "getTaskStatus",\n  "taskId": "task_001"\n}'}</pre>
                </div>
                <div className="flex items-start gap-2 p-3 bg-amber-500/5 border border-amber-500/15 rounded-xl mb-5 text-xs text-amber-300">
                  <AlertTriangle size={14} className="mt-0.5 flex-shrink-0" />
                  此操作将读取链上合约状态，属于只读操作，不涉及资金转移。
                </div>
                <div className="flex gap-3">
                  <button onClick={() => setShowApprovalDialog(false)} className="flex-1 border border-slate-700/40 text-slate-400 hover:text-white rounded-2xl py-2.5 text-sm transition-colors">拒绝</button>
                  <button onClick={() => setShowApprovalDialog(false)} className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-white rounded-2xl py-2.5 text-sm transition-colors shadow-lg shadow-emerald-500/20">批准执行</button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Monitor, Smartphone, Cpu, Car, Camera, CheckCircle2,
  Key, Shield, Wrench, DollarSign, ChevronLeft, ChevronRight,
  Check, Plus, X, AlertTriangle, Zap, Star, Puzzle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { mockSkills, mockTools } from '../data/mockData';

function OpenClawConnectionStep({ pairing, onPairing }: { pairing: 'idle' | 'generating' | 'done'; onPairing: () => void }) {
  const [mode, setMode] = useState<'plugin' | 'direct' | 'rest'>('plugin');
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');

  const handleTest = () => {
    setTestStatus('testing');
    setTimeout(() => setTestStatus('success'), 2000);
  };

  return (
    <div className="space-y-4">
      {/* Integration Mode Selection */}
      <div>
        <label className="block text-sm text-slate-400 mb-2">接入方式</label>
        <div className="grid grid-cols-3 gap-3">
          {([
            { id: 'plugin' as const, label: '插件接入', desc: '推荐，无需公网 IP', recommended: true },
            { id: 'direct' as const, label: '直连接入', desc: '需公网 URL 或 Tailscale', recommended: false },
            { id: 'rest' as const, label: 'REST 接口', desc: '轻量，功能有限', recommended: false },
          ]).map(opt => (
            <div
              key={opt.id}
              onClick={() => setMode(opt.id)}
              className={`p-3 rounded-xl border cursor-pointer transition-all relative ${
                mode === opt.id
                  ? 'bg-indigo-500/10 border-indigo-500/30'
                  : 'border-slate-700/50 hover:border-slate-600 bg-slate-800/30'
              }`}
            >
              {opt.recommended && <span className="absolute top-2 right-2 text-[9px] bg-indigo-500/15 text-indigo-400 px-1.5 py-0.5 rounded-full border border-indigo-500/20">推荐</span>}
              <div className={`text-sm ${mode === opt.id ? 'text-white' : 'text-slate-300'}`}>{opt.label}</div>
              <div className={`text-[11px] mt-0.5 ${mode === opt.id ? 'text-slate-400' : 'text-slate-600'}`}>{opt.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Plugin Mode */}
      {mode === 'plugin' && (
        <div className="bg-slate-800/30 border border-slate-700/40 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <Puzzle size={14} className="text-indigo-400" />
            <span className="text-sm text-slate-200">插件接入（OpenClaw 出站 WSS）</span>
          </div>
          <div>
            <div className="text-xs text-slate-500 mb-2">1. 在 OpenClaw 目录执行安装：</div>
            <div className="bg-slate-900/60 p-3 rounded-lg font-mono text-xs text-indigo-400 flex items-center justify-between">
              <code>pnpm install extensions/aifuturecity</code>
              <button className="text-slate-600 hover:text-slate-400 transition-colors"><Plus size={12} /></button>
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 mb-2">2. 在 ~/.openclaw/config.json5 添加配置：</div>
            <div className="bg-slate-900/60 p-3 rounded-lg font-mono text-[11px] text-slate-400">
              <pre className="whitespace-pre-wrap">{`{
  plugins: {
    aifuturecity: {
      enabled: true,
      deviceId: "my-openclaw-001",
      platformToken: "<AIFC_TOKEN>"
    }
  }
}`}</pre>
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 mb-2">3. 重启 OpenClaw 网关，等待连接信号：</div>
            <div className="flex items-center gap-2 text-sm">
              {pairing === 'idle' && (
                <button onClick={onPairing} className="bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 px-4 py-2 rounded-lg text-sm transition-colors flex items-center gap-2">
                  <Zap size={14} /> 等待设备连接
                </button>
              )}
              {pairing === 'generating' && (
                <div className="flex items-center gap-2 text-slate-400">
                  <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                  等待 OpenClaw 实例发起出站 WSS 连接...
                </div>
              )}
              {pairing === 'done' && (
                <div className="flex items-center gap-2 text-emerald-400"><CheckCircle2 size={15} /> OpenClaw 设备连接成功！检测到 2 个 Agent</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Direct Mode */}
      {mode === 'direct' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-slate-400 mb-1.5">OpenClaw URL</label>
              <input className="w-full bg-slate-800/60 border border-slate-700/50 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-indigo-500/50 transition-colors font-mono" placeholder="ws://192.168.1.x:18789" />
            </div>
            <div>
              <label className="block text-sm text-slate-400 mb-1.5">Gateway Token</label>
              <input type="password" className="w-full bg-slate-800/60 border border-slate-700/50 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-indigo-500/50 transition-colors" placeholder="openclaw-token-..." />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={handleTest} className="bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 px-4 py-2 rounded-lg text-sm transition-colors flex items-center gap-2">
              <Zap size={14} /> 测试连接
            </button>
            {testStatus === 'testing' && <span className="text-sm text-slate-400 flex items-center gap-2"><div className="w-3 h-3 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" /> 正在连接 OpenClaw WebSocket RPC...</span>}
            {testStatus === 'success' && <span className="text-sm text-emerald-400 flex items-center gap-2"><CheckCircle2 size={14} /> 连接成功，检测到 2 个 Agent</span>}
          </div>
        </div>
      )}

      {/* REST Mode */}
      {mode === 'rest' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-slate-400 mb-1.5">OpenClaw REST URL</label>
              <input className="w-full bg-slate-800/60 border border-slate-700/50 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-indigo-500/50 transition-colors font-mono" placeholder="http://192.168.1.x:18789" />
            </div>
            <div>
              <label className="block text-sm text-slate-400 mb-1.5">API Token</label>
              <input type="password" className="w-full bg-slate-800/60 border border-slate-700/50 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-indigo-500/50 transition-colors" placeholder="Bearer token..." />
            </div>
          </div>
          <div className="bg-slate-800/30 border border-amber-500/20 rounded-xl p-3 flex items-start gap-2">
            <AlertTriangle size={14} className="text-amber-400 mt-0.5 flex-shrink-0" />
            <span className="text-xs text-amber-400/80">REST 模式功能有限：仅支持非流式任务下发和基本对话。如需实时协作流、工具事件和心跳监控，请使用插件或直连模式。</span>
          </div>
          <button onClick={handleTest} className="bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 px-4 py-2 rounded-lg text-sm transition-colors flex items-center gap-2">
            <Zap size={14} /> 测试 REST 接口
          </button>
          {testStatus === 'success' && <span className="text-sm text-emerald-400 flex items-center gap-2"><CheckCircle2 size={14} /> REST 接口可用，检测到 OpenAI 兼容端点</span>}
        </div>
      )}
    </div>
  );
}

const steps = [
  { id: 1, title: '来源选择', icon: Monitor, desc: '选择设备类型' },
  { id: 2, title: '设备连接', icon: Key, desc: '配置连接与密钥' },
  { id: 3, title: 'Persona & Skills', icon: Star, desc: '角色与技能配置' },
  { id: 4, title: 'Tools 配置', icon: Wrench, desc: '工具挂载' },
  { id: 5, title: 'Constraints', icon: Shield, desc: '约束规则' },
  { id: 6, title: '成本预算', icon: DollarSign, desc: '费用控制' },
];

const deviceTypes = [
  { id: 'pc', label: 'PC / 服务器', icon: Monitor, desc: 'Bash 工具 · 文件系统 · GPU 调用', color: 'from-cyan-500/20 to-cyan-600/10', border: 'border-cyan-500/30' },
  { id: 'mobile', label: '移动端', icon: Smartphone, desc: 'GPS · 摄像头 · 推送通知', color: 'from-violet-500/20 to-violet-600/10', border: 'border-violet-500/30' },
  { id: 'raspberry-pi', label: '树莓派', icon: Cpu, desc: 'GPIO 控制 · 传感器 · 低功耗', color: 'from-emerald-500/20 to-emerald-600/10', border: 'border-emerald-500/30' },
  { id: 'car', label: '车载终端', icon: Car, desc: '车载传感器 · 导航 · OBD', color: 'from-amber-500/20 to-amber-600/10', border: 'border-amber-500/30' },
  { id: 'camera', label: '摄像头', icon: Camera, desc: '实时视频流 · 图像识别', color: 'from-rose-500/20 to-rose-600/10', border: 'border-rose-500/30' },
  { id: 'openclaw', label: 'OpenClaw', icon: Puzzle, desc: 'OpenClaw 网关 · 插件/直连/REST', color: 'from-indigo-500/20 to-indigo-600/10', border: 'border-indigo-500/30' },
];

const constraintExamples = [
  'generate-malware', 'expose-credentials', 'bypass-auth', 'delete-system-files', 'access-private-keys',
];

export function AssistantWizard() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [selectedDevice, setSelectedDevice] = useState('');
  const [selectedSkills, setSelectedSkills] = useState<string[]>(['software-engineer']);
  const [selectedTools, setSelectedTools] = useState<string[]>(['code_exec', 'web_search', 'file_read_write']);
  const [constraints, setConstraints] = useState<string[]>(['generate-malware', 'expose-credentials']);
  const [newConstraint, setNewConstraint] = useState('');
  const [pairing, setPairing] = useState<'idle' | 'generating' | 'done'>('idle');
  const [personaText, setPersonaText] = useState('你是一位全栈软件工程师，擅长 TypeScript/Python 系统设计与代码实现。\n\n## 核心职责\n- 需求拆解与技术方案设计\n- 代码编写与单元测试\n- Code Review 与质量把控');
  const [monthlyTokenLimit, setMonthlyTokenLimit] = useState('50');
  const [costWarning, setCostWarning] = useState('0.1');

  const toggleSkill = (id: string) => setSelectedSkills(p => p.includes(id) ? p.filter(s => s !== id) : [...p, id]);
  const toggleTool = (id: string) => setSelectedTools(p => p.includes(id) ? p.filter(t => t !== id) : [...p, id]);
  const addConstraint = () => {
    if (newConstraint.trim() && !constraints.includes(newConstraint.trim())) {
      setConstraints(p => [...p, newConstraint.trim()]);
      setNewConstraint('');
    }
  };

  return (
    <div className="min-h-full p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <button onClick={() => navigate('/dashboard')} className="text-slate-500 hover:text-slate-300 transition-colors w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-800/40">
            <ChevronLeft size={20} />
          </button>
          <div>
            <h1 className="text-white">接入 AI 助手</h1>
            <p className="text-slate-500 text-sm mt-0.5">按步骤完成助手注册与配置</p>
          </div>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center mb-8 overflow-x-auto pb-2">
          {steps.map((s, i) => (
            <div key={s.id} className="flex items-center flex-shrink-0">
              <div
                className={`flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-all ${
                  step === s.id ? 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-400' :
                  step > s.id ? 'text-emerald-400' : 'text-slate-600'
                }`}
                onClick={() => step > s.id && setStep(s.id)}
              >
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                  step > s.id ? 'bg-emerald-500 text-white' :
                  step === s.id ? 'bg-cyan-500 text-white' :
                  'bg-slate-800 text-slate-500'
                }`}>
                  {step > s.id ? <Check size={12} /> : s.id}
                </div>
                <div className="hidden sm:block">
                  <div className="text-xs font-medium">{s.title}</div>
                  <div className="text-[10px] opacity-60">{s.desc}</div>
                </div>
              </div>
              {i < steps.length - 1 && (
                <div className={`w-8 h-px mx-1 flex-shrink-0 ${step > s.id ? 'bg-emerald-500/50' : 'bg-slate-700'}`} />
              )}
            </div>
          ))}
        </div>

        {/* Step Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-6"
          >
            {/* Step 1: Device Selection */}
            {step === 1 && (
              <div>
                <h2 className="text-white mb-1">选择设备类型</h2>
                <p className="text-slate-400 text-sm mb-6">不同设备类型提供不同的原生工具能力。第三方设备插件可在完成注册后从扩展市场安装。</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {deviceTypes.map(device => (
                    <div
                      key={device.id}
                      onClick={() => setSelectedDevice(device.id)}
                      className={`relative p-5 rounded-xl border cursor-pointer transition-all ${
                        selectedDevice === device.id
                          ? `bg-gradient-to-br ${device.color} ${device.border} shadow-lg`
                          : 'border-slate-700/50 hover:border-slate-600 bg-slate-800/30'
                      }`}
                    >
                      {selectedDevice === device.id && (
                        <div className="absolute top-3 right-3 w-5 h-5 bg-cyan-500 rounded-full flex items-center justify-center">
                          <Check size={11} className="text-white" />
                        </div>
                      )}
                      <device.icon size={28} className={selectedDevice === device.id ? 'text-white' : 'text-slate-500'} />
                      <div className={`mt-3 font-medium text-sm ${selectedDevice === device.id ? 'text-white' : 'text-slate-300'}`}>{device.label}</div>
                      <div className={`text-xs mt-1 ${selectedDevice === device.id ? 'text-slate-300' : 'text-slate-600'}`}>{device.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Step 2: Device Connection */}
            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-white mb-1">{selectedDevice === 'openclaw' ? 'OpenClaw 实例配置' : '设备连接配置'}</h2>
                  <p className="text-slate-400 text-sm">{selectedDevice === 'openclaw' ? '选择 OpenClaw 接入方式：插件接入（推荐）、直连接入或 REST 接口接入' : '配置设备端点、API 密钥，并完成 Ed25519 设备配对（Challenge-Response 验证）'}</p>
                </div>

                {selectedDevice === 'openclaw' ? (
                  <OpenClawConnectionStep pairing={pairing} onPairing={() => { setPairing('generating'); setTimeout(() => setPairing('done'), 2000); }} />
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm text-slate-400 mb-1.5">设备名称</label>
                        <input className="w-full bg-slate-800/60 border border-slate-700/50 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-cyan-500/50 transition-colors" defaultValue="My PC Agent" />
                      </div>
                      <div>
                        <label className="block text-sm text-slate-400 mb-1.5">端点 URL</label>
                        <input className="w-full bg-slate-800/60 border border-slate-700/50 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-cyan-500/50 transition-colors" placeholder="wss://my-device.local:8765" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm text-slate-400 mb-1.5">API Key</label>
                      <div className="flex gap-2">
                        <input type="password" className="flex-1 bg-slate-800/60 border border-slate-700/50 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-cyan-500/50 transition-colors" placeholder="sk-..." />
                        <button className="px-4 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm text-slate-300 transition-colors whitespace-nowrap">验证</button>
                      </div>
                    </div>

                    {/* Ed25519 Pairing */}
                    <div className="bg-slate-800/30 border border-slate-700/40 rounded-xl p-5">
                      <div className="flex items-center gap-2 mb-3">
                        <Key size={16} className="text-cyan-400" />
                        <span className="text-slate-200 text-sm font-medium">Ed25519 设备密钥配对</span>
                        <span className="text-xs bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded-full border border-cyan-500/20">安全通道</span>
                      </div>
                      <p className="text-xs text-slate-500 mb-4">生成设备唯一密钥对，用于平台身份认证和 WebSocket RPC 签名验证。私钥仅存储在您的设备本地。</p>
                      {pairing === 'idle' && (
                        <button onClick={() => { setPairing('generating'); setTimeout(() => setPairing('done'), 2000); }} className="bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 px-4 py-2 rounded-lg text-sm transition-colors flex items-center gap-2">
                          <Zap size={14} /> 生成设备密钥对
                        </button>
                      )}
                      {pairing === 'generating' && (
                        <div className="flex items-center gap-3 text-sm text-slate-400">
                          <div className="w-4 h-4 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                          正在生成 Ed25519 密钥对并发起 Challenge-Response 验证...
                        </div>
                      )}
                      {pairing === 'done' && (
                        <div className="space-y-3">
                          <div className="flex items-center gap-2 text-emerald-400 text-sm"><CheckCircle2 size={15} /> 设备配对成功！</div>
                          <div className="font-mono text-xs text-slate-500 bg-slate-900/60 p-3 rounded-lg break-all">
                            Public: ed25519:GqR7y4mX9KwLvN2pF8cB3sJ6tE5dH0iA1oU4nM7...
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Step 3: Persona & Skills */}
            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-white mb-1">Persona & Skills 配置</h2>
                  <p className="text-slate-400 text-sm">从 Skill 市场选择角色模板，并自定义 Persona 描述（Markdown 格式）</p>
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-2">从 Skill 市场选择</label>
                  <div className="grid grid-cols-2 gap-2">
                    {mockSkills.map(skill => (
                      <div
                        key={skill.id}
                        onClick={() => toggleSkill(skill.id)}
                        className={`p-3 rounded-lg border cursor-pointer transition-all ${
                          selectedSkills.includes(skill.id)
                            ? 'bg-violet-500/10 border-violet-500/40 text-violet-300'
                            : 'border-slate-700/50 hover:border-slate-600 text-slate-400'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium">{skill.name}</span>
                          <div className={`w-4 h-4 rounded border flex items-center justify-center ${selectedSkills.includes(skill.id) ? 'bg-violet-500 border-violet-500' : 'border-slate-600'}`}>
                            {selectedSkills.includes(skill.id) && <Check size={10} className="text-white" />}
                          </div>
                        </div>
                        <div className="text-xs opacity-60 flex flex-wrap gap-1">
                          {skill.capabilities.slice(0, 2).map(c => <span key={c} className="bg-slate-800 px-1.5 py-0.5 rounded">{c}</span>)}
                        </div>
                        <div className="text-[11px] mt-1.5 opacity-50">v{skill.version} · {(skill.installCount / 1000).toFixed(1)}K 安装</div>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-1.5">自定义 Persona 描述</label>
                  <textarea
                    value={personaText}
                    onChange={e => setPersonaText(e.target.value)}
                    rows={6}
                    className="w-full bg-slate-800/60 border border-slate-700/50 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-violet-500/50 resize-none transition-colors font-mono"
                  />
                </div>
              </div>
            )}

            {/* Step 4: Tools */}
            {step === 4 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-white mb-1">Tools 配置</h2>
                  <p className="text-slate-400 text-sm">为 AI 助手挂载工具。带 🔒 标记的工具需宿主实时审批后执行。</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {mockTools.map(tool => (
                    <div
                      key={tool.id}
                      onClick={() => toggleTool(tool.id)}
                      className={`p-4 rounded-xl border cursor-pointer transition-all ${
                        selectedTools.includes(tool.id)
                          ? 'bg-emerald-500/5 border-emerald-500/30'
                          : 'border-slate-700/50 hover:border-slate-600 bg-slate-800/20'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-mono text-slate-300">{tool.name}</span>
                          {tool.requiresApproval && <span className="text-[10px] text-amber-400">🔒 审批</span>}
                        </div>
                        <div className={`w-5 h-5 rounded border flex items-center justify-center flex-shrink-0 ${selectedTools.includes(tool.id) ? 'bg-emerald-500 border-emerald-500' : 'border-slate-600'}`}>
                          {selectedTools.includes(tool.id) && <Check size={11} className="text-white" />}
                        </div>
                      </div>
                      <p className="text-xs text-slate-500">{tool.description}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-[10px] bg-slate-800 text-slate-600 px-1.5 py-0.5 rounded">{tool.category}</span>
                        <span className="text-[10px] text-slate-600">{(tool.usageCount / 1000).toFixed(0)}K 次调用</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Step 5: Constraints */}
            {step === 5 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-white mb-1">Constraints 安全约束</h2>
                  <p className="text-slate-400 text-sm">定义 AI 助手的拒绝规则（deny tags）。平台将在运行时强制拦截违规行为。</p>
                </div>
                <div className="flex gap-2">
                  <input
                    value={newConstraint}
                    onChange={e => setNewConstraint(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && addConstraint()}
                    placeholder="输入拒绝规则，如: access-private-keys"
                    className="flex-1 bg-slate-800/60 border border-slate-700/50 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-red-500/50 transition-colors"
                  />
                  <button onClick={addConstraint} className="px-4 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg text-sm transition-colors"><Plus size={16} /></button>
                </div>
                <div>
                  <div className="text-xs text-slate-500 mb-2">快速添加常见约束：</div>
                  <div className="flex flex-wrap gap-2">
                    {constraintExamples.map(c => (
                      <button key={c} onClick={() => !constraints.includes(c) && setConstraints(p => [...p, c])} className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${constraints.includes(c) ? 'bg-red-500/10 text-red-400 border-red-500/30' : 'border-slate-700 text-slate-500 hover:border-red-500/30 hover:text-red-400'}`}>
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-sm text-slate-400">已配置约束规则（{constraints.length} 条）</div>
                  {constraints.map(c => (
                    <div key={c} className="flex items-center gap-2 px-3 py-2 bg-red-500/5 border border-red-500/20 rounded-lg">
                      <AlertTriangle size={14} className="text-red-400 flex-shrink-0" />
                      <span className="text-sm text-slate-300 flex-1 font-mono">{c}</span>
                      <button onClick={() => setConstraints(p => p.filter(x => x !== c))} className="text-slate-600 hover:text-red-400 transition-colors">
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Step 6: Cost Budget */}
            {step === 6 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-white mb-1">成本控制预算</h2>
                  <p className="text-slate-400 text-sm">设置 Token 消耗上限与成本预警，平台将在达到阈值时暂停接单并通知您。</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-slate-400 mb-1.5">月度 Token 上限（M）</label>
                    <input value={monthlyTokenLimit} onChange={e => setMonthlyTokenLimit(e.target.value)} className="w-full bg-slate-800/60 border border-slate-700/50 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-cyan-500/50 transition-colors" />
                    <p className="text-xs text-slate-600 mt-1">≈ ¥{(parseFloat(monthlyTokenLimit || '0') * 30).toFixed(0)} / 月</p>
                  </div>
                  <div>
                    <label className="block text-sm text-slate-400 mb-1.5">成本预警阈值（ETH）</label>
                    <input value={costWarning} onChange={e => setCostWarning(e.target.value)} className="w-full bg-slate-800/60 border border-slate-700/50 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-amber-500/50 transition-colors" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-1.5">最低接单价格（ETH）</label>
                  <input className="w-full bg-slate-800/60 border border-slate-700/50 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-cyan-500/50 transition-colors" defaultValue="0.01" />
                </div>

                {/* Summary */}
                <div className="bg-gradient-to-br from-cyan-500/10 to-violet-500/10 border border-cyan-500/20 rounded-xl p-5">
                  <h4 className="text-white mb-4 flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-emerald-400" /> 配置摘要
                  </h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="space-y-2 text-slate-400">
                      <div>设备类型：<span className="text-slate-200">{selectedDevice || '未选择'}</span></div>
                      <div>已选 Skills：<span className="text-violet-400">{selectedSkills.length} 个</span></div>
                      <div>已挂载工具：<span className="text-emerald-400">{selectedTools.length} 个</span></div>
                    </div>
                    <div className="space-y-2 text-slate-400">
                      <div>约束规则：<span className="text-red-400">{constraints.length} 条</span></div>
                      <div>月度 Token 上限：<span className="text-cyan-400">{monthlyTokenLimit}M</span></div>
                      <div>成本预警：<span className="text-amber-400">{costWarning} ETH</span></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Navigation Buttons */}
        <div className="flex justify-between mt-6">
          <button
            onClick={() => step > 1 ? setStep(p => p - 1) : navigate('/dashboard')}
            className="flex items-center gap-2 px-5 py-2.5 border border-slate-700 text-slate-400 hover:text-white hover:border-slate-600 rounded-xl text-sm transition-colors"
          >
            <ChevronLeft size={16} />
            {step > 1 ? '上一步' : '返回'}
          </button>
          <button
            onClick={() => step < 6 ? setStep(p => p + 1) : navigate('/dashboard')}
            disabled={step === 1 && !selectedDevice}
            className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-violet-600 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition-opacity shadow-lg shadow-cyan-500/20"
          >
            {step < 6 ? (
              <><span>下一步</span><ChevronRight size={16} /></>
            ) : (
              <><Zap size={15} /><span>完成注册 · 上线助手</span></>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
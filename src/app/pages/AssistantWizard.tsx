import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Monitor, Server, Cloud,
  Key, Shield, Wrench, Gauge, ChevronLeft, ChevronRight,
  Check, Zap, Star, Puzzle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAssistantAssets } from '../hooks/useAssistantAssets';
import { providerByDevice, type DeviceType } from '../types/assistant';
import { GATEWAY_WS_URL, registerAssistant, updateAssistantConfig } from '../api/gateway';
import {
  PersonaSkillsForm,
  ToolsForm,
  ConstraintsForm,
  CostControlForm,
  type PersonaSkillsValue,
  type CostControlValue,
} from '../components/assistant-config';

const steps = [
  { id: 1, title: '来源选择', icon: Monitor, desc: '选择设备类型' },
  { id: 2, title: '设备登记', icon: Key, desc: '登记助手身份' },
  { id: 3, title: 'Persona & Skills', icon: Star, desc: '角色与技能配置' },
  { id: 4, title: 'Tools 配置', icon: Wrench, desc: '工具挂载' },
  { id: 5, title: 'Constraints', icon: Shield, desc: '约束规则' },
  { id: 6, title: 'Token 预算', icon: Gauge, desc: '月度用量上限' },
];

const deviceTypes = [
  { id: 'workstation', label: '研发工作站', icon: Monitor, desc: '本地开发与调试', color: 'from-cyan-500/20 to-cyan-600/10', border: 'border-cyan-500/30' },
  { id: 'dev-server', label: '开发服务器', icon: Server, desc: '共享构建与测试', color: 'from-violet-500/20 to-violet-600/10', border: 'border-violet-500/30' },
  { id: 'cloud-runner', label: '云端执行器', icon: Cloud, desc: '云端隔离执行', color: 'from-emerald-500/20 to-emerald-600/10', border: 'border-emerald-500/30' },
  { id: 'openclaw', label: 'OpenClaw', icon: Puzzle, desc: 'OpenClaw 网关 · 插件/直连/REST', color: 'from-indigo-500/20 to-indigo-600/10', border: 'border-indigo-500/30' },
] as const;

export function AssistantWizard() {
  const navigate = useNavigate();
  const { skills, tools, skillStatus, toolStatus } = useAssistantAssets();

  const [step, setStep] = useState(1);
  const [selectedDevice, setSelectedDevice] = useState<DeviceType | ''>('');
  const [personaSkills, setPersonaSkills] = useState<PersonaSkillsValue>({
    selectedSkills: [],
    personaText: '',
  });
  const [selectedTools, setSelectedTools] = useState<string[]>([]);
  const [constraints, setConstraints] = useState<string[]>(['generate-malware', 'expose-credentials']);
  const [costControl, setCostControl] = useState<CostControlValue>({
    monthlyTokenLimit: '50',
  });
  const [registeredId, setRegisteredId] = useState<string>();
  const [assistantId, setAssistantId] = useState('');
  const [assistantName, setAssistantName] = useState('');
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [registering, setRegistering] = useState(false);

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
                onClick={() => !registering && step > s.id && setStep(s.id)}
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
                <p className="text-slate-400 text-sm mb-6">选择助手所在的研发终端，后续可挂载团队共享技能和工具。</p>
                <div className="grid grid-cols-2 sm:grid-cols-2 gap-4">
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
                  <h2 className="text-white mb-1">{selectedDevice === 'openclaw' ? 'OpenClaw 实例配置' : '设备登记配置'}</h2>
                  <p className="text-slate-400 text-sm">请使用终端接入时的助手 ID。登记后，在线状态以网关连接为准。</p>
                  <p className="text-slate-500 text-xs mt-2 font-mono">平台 WebSocket（当前环境）：{GATEWAY_WS_URL}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-slate-400 mb-1.5">助手 ID（必填）</label>
                    <input
                      value={assistantId}
                      onChange={e => setAssistantId(e.target.value)}
                      className="w-full bg-slate-800/60 border border-slate-700/50 rounded-lg px-3 py-2.5 text-sm font-mono text-slate-200 outline-none focus:border-indigo-500/50 transition-colors"
                      placeholder="assistant-id"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-slate-400 mb-1.5">设备名称</label>
                    <input
                      value={assistantName}
                      onChange={e => setAssistantName(e.target.value)}
                      className="w-full bg-slate-800/60 border border-slate-700/50 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-indigo-500/50 transition-colors"
                      placeholder="助手名称"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Persona & Skills */}
            {step === 3 && (
              <>
                {skillStatus && <p className="text-sm text-amber-400">{skillStatus}</p>}
                <PersonaSkillsForm skills={skills} value={personaSkills} onChange={setPersonaSkills} />
              </>
            )}

            {/* Step 4: Tools */}
            {step === 4 && (
              <>
                {toolStatus && <p className="text-sm text-amber-400">{toolStatus}</p>}
                <ToolsForm tools={tools} selectedTools={selectedTools} onChange={setSelectedTools} />
              </>
            )}

            {/* Step 5: Constraints */}
            {step === 5 && (
              <ConstraintsForm constraints={constraints} onChange={setConstraints} />
            )}

            {/* Step 6: Cost Budget */}
            {step === 6 && (
              <CostControlForm
                value={costControl}
                onChange={setCostControl}
                error={registerError}
              />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Navigation Buttons */}
        <div className="flex justify-between mt-6">
          <button
            disabled={registering}
            onClick={() => step > 1 ? setStep(p => p - 1) : navigate('/dashboard')}
            className="flex items-center gap-2 px-5 py-2.5 border border-slate-700 text-slate-400 hover:text-white hover:border-slate-600 rounded-xl text-sm transition-colors"
          >
            <ChevronLeft size={16} />
            {step > 1 ? '上一步' : '返回'}
          </button>
          <button
            onClick={async () => {
              if (step < 6) {
                setRegisterError(null);
                setStep(p => p + 1);
                return;
              }
              const id = assistantId.trim();
              if (!id) {
                setRegisterError('请填写助手 ID（步骤 2）');
                return;
              }
              setRegisterError(null);
              setRegistering(true);
              try {
                if (!selectedDevice) return;
                if (registeredId !== id) {
                  await registerAssistant({ id, name: assistantName.trim() || undefined, kind: providerByDevice[selectedDevice] });
                  setRegisteredId(id);
                }
                try {
                  await updateAssistantConfig(id, {
                    name: assistantName.trim() || undefined,
                    persona: { description: personaSkills.personaText, skillTags: personaSkills.selectedSkills },
                    tools: selectedTools.map(id => ({ id })),
                    constraints: constraints.map(rule => ({ rule })),
                    costControl: { monthlyTokenLimitM: costControl.monthlyTokenLimit ? Number(costControl.monthlyTokenLimit) : undefined },
                  });
                } catch (error) {
                  throw new Error('助手已登记，配置保存失败，请重试：' + String(error));
                }
                navigate('/dashboard', { state: { refreshAssistants: true } });
              } catch (err) {
                setRegisterError(err instanceof Error ? err.message : String(err));
              } finally {
                setRegistering(false);
              }
            }}
            disabled={(step === 1 && !selectedDevice) || (step === 2 && !assistantId.trim()) || registering}
            className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-violet-600 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition-opacity shadow-lg shadow-cyan-500/20"
          >
            {step < 6 ? (
              <><span>下一步</span><ChevronRight size={16} /></>
            ) : registering ? (
              <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /><span>提交中…</span></>
            ) : (
              <><Zap size={15} /><span>登记并保存配置</span></>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
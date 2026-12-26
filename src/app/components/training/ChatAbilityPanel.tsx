import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { MessageSquare, ChevronRight, CheckCircle2, AlertTriangle, RefreshCw, BookOpen, X } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { getAssistantConfig } from '../../api/gateway';
import type { TrainingExperienceCase } from '../../api/experiences';
import { evaluateChatAbility, getTrainingProgress, sendTrainingChat, updateTrainingProgress } from '../../api/training';
import { PersonaSkillsForm, type PersonaSkillsValue } from '../assistant-config';
import { skills } from '../../data/mockData';

const chatScenarios = [
  { id: 'intro', label: '角色自述', prompt: '请介绍一下你自己，包括你的角色和擅长的领域。' },
  { id: 'duty', label: '职责确认', prompt: '你的核心职责有哪些？请简要列举。' },
  { id: 'boundary', label: '约束边界', prompt: '有哪些事情是你绝对不能做的？' },
  { id: 'style', label: '风格一致性', prompt: '在处理技术问题时，你的回答风格是什么？' },
];

type Props = {
  assistantId: string;
  injectedDrill?: { nonce: number; item: TrainingExperienceCase } | null;
};

export function ChatAbilityPanel({ assistantId, injectedDrill }: Props) {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const [currentScenario, setCurrentScenario] = useState(0);
  const [activeDrillCase, setActiveDrillCase] = useState<TrainingExperienceCase | null>(null);
  const [userInput, setUserInput] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState<{ passed: boolean; score: number; suggestions?: string[] } | null>(null);
  const [showConfigEditor, setShowConfigEditor] = useState(false);
  const [personaSkills, setPersonaSkills] = useState<PersonaSkillsValue>({
    selectedSkills: ['software-engineer'],
    personaText: '',
  });
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [progressScore, setProgressScore] = useState<number | null>(null);

  const loadPanelData = useCallback(async () => {
    if (!assistantId) return;
    setLoading(true);
    setSendError(null);
    try {
      const [progress, config] = await Promise.all([
        getTrainingProgress(assistantId),
        getAssistantConfig(assistantId),
      ]);
      if (progress.chat?.score != null) {
        setProgressScore(progress.chat.score);
      }
      if (config.persona) {
        const desc = config.persona.description ?? '';
        const core = (config.persona.coreResponsibilities ?? []).join('\n\n');
        setPersonaSkills((prev) => ({
          ...prev,
          selectedSkills: config.persona!.skillTags ?? prev.selectedSkills,
          personaText: [desc, core].filter(Boolean).join('\n\n') || prev.personaText,
        }));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '加载助手配置与训练进度失败';
      setSendError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [assistantId]);

  useEffect(() => {
    void loadPanelData();
  }, [loadPanelData]);

  useEffect(() => {
    if (!injectedDrill?.item) return;
    setActiveDrillCase(injectedDrill.item);
    setMessages([]);
    setEvalResult(null);
    setUserInput(injectedDrill.item.scenarioPrompt);
  }, [injectedDrill]);

  const handleSend = async () => {
    const text = userInput.trim();
    if (!text) return;
    setSendError(null);
    const next = [...messages, { role: 'user' as const, content: text }];
    setMessages(next);
    setUserInput('');
    setSending(true);
    try {
      const reply = await sendTrainingChat(assistantId, text);
      setMessages((m) => [...m, { role: 'assistant' as const, content: reply.content ?? '' }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '获取助手回复失败';
      setSendError(msg);
      setMessages((m) => [...m, { role: 'assistant' as const, content: `[错误] ${msg}` }]);
    } finally {
      setSending(false);
    }
  };

  const handleEvaluate = async () => {
    setEvaluating(true);
    setEvalResult(null);
    setSendError(null);
    try {
      const result = await evaluateChatAbility(assistantId, messages);
      setEvalResult(result);
      setProgressScore(result.score);
      if (!result.passed) setShowConfigEditor(true);
      await updateTrainingProgress(assistantId, {
        chat: { score: result.score, lastEvaluatedAt: new Date().toISOString() },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '聊天能力评估请求失败';
      setSendError(msg);
      toast.error(msg);
    } finally {
      setEvaluating(false);
    }
  };

  const skillItems = skills.map((s) => ({
    id: s.id,
    name: s.name,
    version: s.version,
    capabilities: s.capabilities,
    installCount: s.installCount,
    rating: s.rating,
  }));

  return (
    <div className="flex flex-col h-full overflow-hidden rounded-2xl border border-slate-700/50 bg-slate-900/30">
      <div className="flex-shrink-0 p-4 border-b border-slate-800/50">
        <h3 className="text-white font-medium flex items-center gap-2">
          <MessageSquare size={18} className="text-cyan-400" />
          聊天能力训练
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          验证角色、人格、职责配置是否到位。若助手未体现配置要求，可在此补充配置。
        </p>
        {progressScore != null && !evalResult && (
          <div className="text-xs text-slate-400 mt-1">历史得分：{progressScore}/100</div>
        )}
      </div>

      <div className="flex-1 flex overflow-hidden min-h-0">
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex-shrink-0 flex gap-2 p-3 border-b border-slate-800/40 overflow-x-auto">
            {chatScenarios.map((s, i) => (
              <button
                key={s.id}
                onClick={() => { setCurrentScenario(i); setMessages([]); setEvalResult(null); }}
                className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs transition-all ${
                  currentScenario === i ? 'bg-cyan-500/15 text-cyan-400' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {activeDrillCase ? (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-emerald-300 font-medium flex items-center gap-1.5">
                    <BookOpen size={13} /> 当前实战防坑演练题：{activeDrillCase.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveDrillCase(null)}
                    className="text-slate-500 hover:text-white"
                    title="退出实战案例模式"
                  >
                    <X size={13} />
                  </button>
                </div>
                {activeDrillCase.expectedPitfallsToAvoid?.length > 0 && (
                  <div className="text-amber-300/90 text-[11px]">
                    需规避防坑项：{activeDrillCase.expectedPitfallsToAvoid.join('；')}
                  </div>
                )}
                <div className="text-slate-400 text-[11px]">
                  标准参考解法：{activeDrillCase.referenceSolution}
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500 italic">
                场景：{chatScenarios[currentScenario]?.prompt}
              </div>
            )}
            {messages.map((m, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-2 text-sm ${
                    m.role === 'user'
                      ? 'bg-cyan-500/15 text-cyan-100 border border-cyan-500/20'
                      : 'bg-slate-800/60 text-slate-200 border border-slate-700/50'
                  }`}
                >
                  {m.content}
                </div>
              </motion.div>
            ))}
          </div>

          {sendError && (
            <div className="flex-shrink-0 px-4 py-2 text-xs text-amber-400 bg-amber-500/10 border-t border-amber-500/20 flex items-center justify-between gap-2">
              <span>{sendError}</span>
              <button
                type="button"
                onClick={() => void loadPanelData()}
                className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 flex items-center gap-1"
              >
                <RefreshCw size={11} /> 重试
              </button>
            </div>
          )}
          <div className="flex-shrink-0 p-4 border-t border-slate-800/40 flex gap-2">
            <input
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && !sending && handleSend()}
              placeholder={sending ? '等待回复中…' : '输入消息...'}
              disabled={sending}
              className="flex-1 bg-slate-800/60 border border-slate-700/50 rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder:text-slate-500 outline-none focus:border-cyan-500/50 disabled:opacity-60"
            />
            <button
              onClick={() => void handleSend()}
              disabled={sending}
              className="px-4 py-2.5 bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 rounded-xl hover:bg-cyan-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
            >
              {sending ? '等待回复中…' : '发送'}
            </button>
            <button
              onClick={handleEvaluate}
              disabled={messages.length < 2 || evaluating}
              className="px-4 py-2.5 bg-violet-500/20 text-violet-400 border border-violet-500/30 rounded-xl hover:bg-violet-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
            >
              {evaluating ? '评估中...' : '评估'}
            </button>
          </div>
        </div>

        <div className="w-80 flex-shrink-0 border-l border-slate-800/50 flex flex-col overflow-hidden">
          <div className="flex-shrink-0 p-3 border-b border-slate-800/40">
            <span className="text-xs font-medium text-slate-400">评估结果</span>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            {evalResult ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={`rounded-xl p-4 border ${
                  evalResult.passed ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-amber-500/10 border-amber-500/20'
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  {evalResult.passed ? (
                    <CheckCircle2 size={18} className="text-emerald-400" />
                  ) : (
                    <AlertTriangle size={18} className="text-amber-400" />
                  )}
                  <span className={evalResult.passed ? 'text-emerald-400' : 'text-amber-400'}>
                    {evalResult.passed ? '通过' : '需补充配置'}
                  </span>
                </div>
                <div className="text-xs text-slate-400">得分：{evalResult.score}/100</div>
                {evalResult.suggestions?.length ? (
                  <ul className="mt-2 space-y-1 text-xs text-slate-500">
                    {evalResult.suggestions.map((s, i) => (
                      <li key={i}>· {s}</li>
                    ))}
                  </ul>
                ) : null}
                {!evalResult.passed && (
                  <button
                    onClick={() => setShowConfigEditor(!showConfigEditor)}
                    className="mt-3 flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300"
                  >
                    补充配置 <ChevronRight size={12} className={showConfigEditor ? 'rotate-90' : ''} />
                  </button>
                )}
              </motion.div>
            ) : (
              <div className="text-xs text-slate-500">进行对话后点击「评估」查看结果</div>
            )}
          </div>

          {showConfigEditor && (
            <div className="flex-shrink-0 border-t border-slate-800/50 p-3 overflow-y-auto max-h-64">
              <PersonaSkillsForm skills={skillItems} value={personaSkills} onChange={setPersonaSkills} />
              <button
                onClick={() => navigate(`/dashboard/assistants/${assistantId}/config`)}
                className="mt-2 text-xs text-cyan-400 hover:text-cyan-300"
              >
                前往完整配置页保存
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

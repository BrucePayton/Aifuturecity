import React from 'react';
import { useParams, useNavigate } from 'react-router';
import { useState, useEffect } from 'react';
import { ArrowLeft, Target, Wrench, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { getAssistants, getAssistantConfig } from '../api/gateway';
import { assistantDetails } from '../data/mockData';
import { ChatAbilityPanel, ExecutionAbilityPanel, TaskCompletionPanel } from '../components/training';

type TabId = 'chat' | 'exec' | 'task';

const tabs: { id: TabId; label: string; icon: typeof Target }[] = [
  { id: 'chat', label: '聊天能力', icon: Target },
  { id: 'exec', label: '执行能力', icon: Wrench },
  { id: 'task', label: '任务完成能力', icon: Zap },
];

export function TrainingSession() {
  const { assistantId } = useParams<{ assistantId: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabId>('chat');
  const [assistantName, setAssistantName] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [assistantValid, setAssistantValid] = useState<boolean | null>(null);

  useEffect(() => {
    if (!assistantId) return;
    setLoading(true);
    setError(null);
    setAssistantValid(null);
    Promise.all([getAssistants(), getAssistantConfig(assistantId)])
      .then(([assistantsRes, config]) => {
        const a = assistantsRes.assistants?.find((x) => x.id === assistantId);
        setAssistantValid(!!a);
        setAssistantName(a?.name ?? config.name ?? assistantId);
        setLoading(false);
      })
      .catch(() => {
        const detail = assistantDetails[assistantId ?? ''];
        setAssistantName(detail?.persona?.role ?? assistantId ?? '');
        setAssistantValid(detail != null);
        setLoading(false);
      });
  }, [assistantId]);

  if (!assistantId) return null;

  return (
    <div className="p-6 space-y-6 min-h-full flex flex-col">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/dashboard/training')}
          className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-800/50 text-slate-500 hover:text-white transition-colors"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-white flex items-center gap-2">
            {loading ? '加载中...' : assistantName}
            <span className="text-xs text-slate-500 font-normal">· 训练场</span>
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">聊天 / 执行 / 任务 三大板块训练</p>
        </div>
      </div>

      <div className="flex gap-1 bg-slate-800/40 p-1 rounded-xl w-fit">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all ${
              activeTab === t.id ? 'bg-cyan-500/15 text-cyan-400' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <t.icon size={16} />
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0">
        {!loading && assistantValid === false && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-center">
            <p className="text-amber-400">该助手不存在或未在网关中注册，请返回选择其他助手。</p>
            <button
              onClick={() => navigate('/dashboard/training')}
              className="mt-3 px-4 py-2 bg-amber-500/20 text-amber-400 rounded-xl hover:bg-amber-500/30 transition-colors"
            >
              返回训练场
            </button>
          </div>
        )}
        {assistantValid !== false && (
          <>
            {activeTab === 'chat' && <ChatAbilityPanel assistantId={assistantId} />}
            {activeTab === 'exec' && <ExecutionAbilityPanel assistantId={assistantId} />}
            {activeTab === 'task' && <TaskCompletionPanel assistantId={assistantId} />}
          </>
        )}
      </div>
    </div>
  );
}

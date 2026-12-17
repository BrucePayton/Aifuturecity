import { useParams, useNavigate } from 'react-router';
import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Target, Wrench, Zap, AlertTriangle, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { getAssistants, getAssistantConfig } from '../api/gateway';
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

  const loadSessionMeta = useCallback(async () => {
    if (!assistantId) return;
    setLoading(true);
    setError(null);
    setAssistantValid(null);
    try {
      const [assistantsRes, config] = await Promise.all([
        getAssistants(),
        getAssistantConfig(assistantId),
      ]);
      const found = assistantsRes.assistants?.find((x) => x.id === assistantId);
      setAssistantValid(Boolean(found));
      setAssistantName(found?.name ?? config.name ?? assistantId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '无法加载助手训练会话信息';
      setError(msg);
      setAssistantName(assistantId);
      toast.error(`训练场加载失败: ${msg}`);
    } finally {
      setLoading(false);
    }
  }, [assistantId]);

  useEffect(() => {
    void loadSessionMeta();
  }, [loadSessionMeta]);

  if (!assistantId) return null;

  return (
    <div className="p-6 space-y-6 min-h-full flex flex-col">
      <div className="flex items-center justify-between">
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
        <button
          onClick={() => void loadSessionMeta()}
          className="px-3 py-1.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-slate-300 border border-slate-700/40 text-xs flex items-center gap-1.5"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          刷新
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-sm text-red-300">
            <AlertTriangle size={16} className="text-red-400 flex-shrink-0" />
            <span>网关训练场接口异常：{error}</span>
          </div>
          <button
            onClick={() => void loadSessionMeta()}
            className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-200 rounded-xl text-xs flex items-center gap-1"
          >
            <RefreshCw size={12} />
            重试
          </button>
        </div>
      )}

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
        {!loading && !error && assistantValid === false && (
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
        {!error && assistantValid !== false && (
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

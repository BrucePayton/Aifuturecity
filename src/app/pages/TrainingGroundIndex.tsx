import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft, Target, Zap, Wrench, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';
import { getAssistants, type GatewayAssistant } from '../api/gateway';

const providerIcon: Record<GatewayAssistant['provider'], string> = {
  openclaw: '🧩', sdk: '💻', pc: '💻', custom: '🔧',
};
const statusColor: Record<string, string> = {
  online: 'text-emerald-400', offline: 'text-slate-500', tasking: 'text-cyan-400', warning: 'text-amber-400',
};
const statusBg: Record<string, string> = {
  online: 'bg-emerald-400/10 border-emerald-500/20',
  offline: 'bg-slate-700/50 border-slate-600/20',
  tasking: 'bg-cyan-400/10 border-cyan-500/20',
  warning: 'bg-amber-400/10 border-amber-500/20',
};

const trainingModules = [
  {
    id: 'chat',
    label: '聊天能力',
    desc: '验证角色、人格、职责配置是否到位',
    icon: Target,
    color: 'from-cyan-500/15 to-cyan-600/5',
    border: 'border-cyan-500/20',
  },
  {
    id: 'exec',
    label: '执行能力',
    desc: '验证工具、MCP、Skills 调用成功率',
    icon: Wrench,
    color: 'from-violet-500/15 to-violet-600/5',
    border: 'border-violet-500/20',
  },
  {
    id: 'task',
    label: '任务完成能力',
    desc: '验证任务理解、拆解、工具调用链',
    icon: Zap,
    color: 'from-amber-500/15 to-amber-600/5',
    border: 'border-amber-500/20',
  },
];

export function TrainingGroundIndex() {
  const navigate = useNavigate();
  const [assistants, setAssistants] = useState<GatewayAssistant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    getAssistants()
      .then((p) => setAssistants(p.assistants ?? []))
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleSelectAssistant = (id: string) => {
    navigate(`/dashboard/training/${id}`);
  };

  return (
    <div className="p-6 space-y-6 min-h-full">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/dashboard')}
          className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-800/50 text-slate-500 hover:text-white transition-colors"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-white flex items-center gap-2">训练场</h1>
          <p className="text-slate-500 text-sm mt-0.5">选择助手进入训练，提升聊天、执行与任务完成能力</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {trainingModules.map((m) => (
          <motion.div
            key={m.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-2xl border p-4 bg-gradient-to-br ${m.color} ${m.border}`}
          >
            <div className="flex items-center gap-2 mb-2">
              <m.icon size={20} className="text-slate-400" />
              <span className="text-sm font-medium text-white">{m.label}</span>
            </div>
            <p className="text-xs text-slate-500">{m.desc}</p>
          </motion.div>
        ))}
      </div>

      <div>
        <h2 className="text-sm font-medium text-slate-400 mb-3">选择已接入的 AI 助手</h2>
        {loading ? (
          <div className="text-slate-500 text-sm">加载中...</div>
        ) : error ? (
          <div className="text-amber-400 text-sm">{error}</div>
        ) : assistants.length === 0 ? (
          <div className="text-slate-500 text-sm">暂无已接入的助手</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {assistants.map((a) => (
              <motion.button
                key={a.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => handleSelectAssistant(a.id)}
                className="flex items-center gap-4 p-4 rounded-xl border border-slate-700/50 bg-slate-800/30 hover:bg-slate-800/50 hover:border-cyan-500/30 transition-all text-left group"
              >
                <div className="w-10 h-10 rounded-xl bg-slate-700/50 flex items-center justify-center text-lg flex-shrink-0">
                  {providerIcon[a.provider]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-white truncate">{a.name}</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${statusBg[a.status] ?? statusBg.offline}`}>
                      <span className={statusColor[a.status] ?? statusColor.offline}>{a.status === 'online' ? '在线' : a.status === 'offline' ? '离线' : a.status === 'tasking' ? '任务中' : '预警'}</span>
                    </span>
                  </div>
                </div>
                <CheckCircle2 size={18} className="text-slate-600 group-hover:text-cyan-400 transition-colors flex-shrink-0" />
              </motion.button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

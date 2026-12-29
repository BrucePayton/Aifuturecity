import { useEffect, useState } from 'react';
import { X, Circle, Target } from 'lucide-react';
import { motion } from 'motion/react';
import { getAssistantConfig, type GatewayAssistant } from '../api/gateway';
import type { AssistantDetail } from '../types/assistant';

const statusBg: Record<string, string> = {
  online: 'bg-emerald-400/10 text-emerald-400 border-emerald-400/20',
  offline: 'bg-slate-700/50 text-slate-500 border-slate-600/20',
  tasking: 'bg-cyan-400/10 text-cyan-400 border-cyan-400/20',
  warning: 'bg-amber-400/10 text-amber-400 border-amber-400/20',
};
const statusLabel: Record<string, string> = { online: '在线', offline: '离线', tasking: '任务中', warning: '警告' };
const statusDot: Record<string, string> = { online: 'fill-emerald-400 text-emerald-400', offline: 'fill-slate-500 text-slate-500', tasking: 'fill-cyan-400 text-cyan-400', warning: 'fill-amber-400 text-amber-400' };

type Props = {
  assistant: GatewayAssistant;
  onClose: () => void;
  onEditConfig?: (assistantId: string) => void;
  onOffline?: (assistantId: string) => void;
  onNavigateToTraining?: (assistantId: string) => void;
};

export function AssistantDetailDrawer({ assistant, onClose, onEditConfig, onOffline, onNavigateToTraining }: Props) {
  const [detail, setDetail] = useState<AssistantDetail>();
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    getAssistantConfig(assistant.id).then(config => {
      if (active) setDetail(config);
    }).catch(error => {
      if (active) setError('详情加载失败：' + String(error));
    });
    return () => { active = false; };
  }, [assistant.id]);

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
        onClick={onClose}
      />
      {/* Drawer */}
      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="fixed right-0 top-0 h-full w-[520px] max-w-full bg-[#060d1f]/95 backdrop-blur-xl border-l border-slate-700/40 z-50 flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center gap-4 px-6 py-5 border-b border-slate-700/30 flex-shrink-0">
          <div className="w-12 h-12 rounded-2xl bg-slate-800/60 flex items-center justify-center text-xl border border-slate-700/30">
            {assistant.provider === 'openclaw' ? '🧩' : '💻'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-white truncate">{assistant.name}</h3>
              <span className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border ${statusBg[assistant.status]}`}>
                <Circle size={5} className={`fill-current ${statusDot[assistant.status]}`} />
                {statusLabel[assistant.status]}
              </span>
              {assistant.isDelisted && (
                <span className="text-[11px] px-2 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full">已下架</span>
              )}
            </div>
            <div className="flex items-center gap-3 mt-0.5 text-xs text-slate-500">
              <span className="font-mono">{assistant.id}</span>
              <span>·</span>
              <span>{assistant.provider}</span>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-800/50 text-slate-500 hover:text-white transition-colors flex-shrink-0">
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm text-slate-300 break-words">
          {error && <p role="alert" className="text-red-400">{error}</p>}
          {!detail && !error && <p>正在加载配置…</p>}
          {detail && <>
            <section>
              <h4 className="text-cyan-400 mb-2">角色与职责</h4>
              <p>{detail.persona?.role}</p>
              <p className="whitespace-pre-wrap">{detail.persona?.description || '暂无描述'}</p>
              {detail.persona?.coreResponsibilities?.map(rule => <p key={rule}>{rule}</p>)}
            </section>
            <section>
              <h4 className="text-cyan-400 mb-2">技能</h4>
              {detail.persona?.skillTags?.join('、') || '未配置'}
            </section>
            <section>
              <h4 className="text-cyan-400 mb-2">工具</h4>
              {detail.tools?.length ? detail.tools.map(tool => (
                <p key={tool.id}>{tool.name || tool.id}{tool.requiresApproval && ' · 需要审批'}</p>
              )) : '未配置'}
            </section>
            <section>
              <h4 className="text-cyan-400 mb-2">约束</h4>
              {detail.constraints?.length ? detail.constraints.map(item => (
                <p key={item.rule}>{item.rule} {item.severity}</p>
              )) : '未配置'}
            </section>
            <p>月度 Token 上限（M） · {detail.costControl?.monthlyTokenLimitM ?? '未设置'}</p>
          </>}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-700/30 flex gap-3 flex-shrink-0">
          <button
            onClick={() => !assistant.isDelisted && onNavigateToTraining?.(assistant.id)}
            disabled={!!assistant.isDelisted}
            className="flex items-center justify-center gap-2 flex-1 bg-cyan-500/10 hover:bg-cyan-500/15 text-cyan-400 border border-cyan-500/20 rounded-2xl py-2.5 text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-cyan-500/10"
          >
            <Target size={14} /> 进入训练场
          </button>
          <button
            onClick={() => onEditConfig?.(assistant.id)}
            className="flex-1 border border-slate-700/40 text-slate-400 hover:text-white hover:border-slate-600 rounded-2xl py-2.5 text-sm transition-colors"
          >
            编辑配置
          </button>
          {onOffline && !assistant.isDelisted && <button
            onClick={() => onOffline?.(assistant.id)}
            className="flex-1 bg-red-500/10 hover:bg-red-500/15 text-red-400 border border-red-500/20 rounded-2xl py-2.5 text-sm transition-colors"
          >
            下架助手
          </button>}
        </div>
      </motion.aside>
    </>
  );
}

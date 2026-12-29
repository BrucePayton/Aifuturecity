import { CheckCircle2 } from 'lucide-react';

export type CostControlValue = {
  monthlyTokenLimit: string;
};

type Props = {
  value: CostControlValue;
  onChange: (value: CostControlValue) => void;
  /** Optional error message to show above summary */
  error?: string | null;
};

export function CostControlForm({ value, onChange, error }: Props) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-white mb-1">Token 预算</h2>
        <p className="text-slate-400 text-sm">按百万 Token 设置助手的月度用量上限。</p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-slate-400 mb-1.5">月度 Token 上限（M）</label>
          <input
            type="number" min="0" step="any"
            value={value.monthlyTokenLimit}
            onChange={e => onChange({ ...value, monthlyTokenLimit: e.target.value })}
            className="w-full bg-slate-800/60 border border-slate-700/50 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-cyan-500/50 transition-colors"
          />
        </div>
      </div>
      <div className="bg-gradient-to-br from-cyan-500/10 to-violet-500/10 border border-cyan-500/20 rounded-xl p-5">
        <h4 className="text-white mb-4 flex items-center gap-2">
          <CheckCircle2 size={16} className="text-emerald-400" /> 配置摘要
        </h4>
        {error && (
          <div className="mb-4 flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {error}
          </div>
        )}
        <div className="grid grid-cols-2 gap-4 text-sm text-slate-400">
          <div>月度 Token 上限：<span className="text-cyan-400">{value.monthlyTokenLimit}M</span></div>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Plus, X, AlertTriangle } from 'lucide-react';

const CONSTRAINT_EXAMPLES = [
  'generate-malware', 'expose-credentials', 'bypass-auth', 'delete-system-files', 'access-private-keys',
];

type Props = {
  constraints: string[];
  onChange: (constraints: string[]) => void;
};

export function ConstraintsForm({ constraints, onChange }: Props) {
  const [newConstraint, setNewConstraint] = useState('');

  const addConstraint = () => {
    const v = newConstraint.trim();
    if (v && !constraints.includes(v)) {
      onChange([...constraints, v]);
      setNewConstraint('');
    }
  };

  return (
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
          {CONSTRAINT_EXAMPLES.map(c => (
            <button
              key={c}
              onClick={() => !constraints.includes(c) && onChange([...constraints, c])}
              className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${constraints.includes(c) ? 'bg-red-500/10 text-red-400 border-red-500/30' : 'border-slate-700 text-slate-500 hover:border-red-500/30 hover:text-red-400'}`}
            >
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
            <button onClick={() => onChange(constraints.filter(x => x !== c))} className="text-slate-600 hover:text-red-400 transition-colors">
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

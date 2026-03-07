import { Check } from 'lucide-react';

export type ToolItem = {
  id: string;
  name: string;
  category: string;
  description: string;
  requiresApproval?: boolean;
  usageCount?: number;
};

type Props = {
  tools: ToolItem[];
  selectedTools: string[];
  onChange: (selectedTools: string[]) => void;
};

export function ToolsForm({ tools, selectedTools, onChange }: Props) {
  const toggleTool = (id: string) => {
    onChange(
      selectedTools.includes(id)
        ? selectedTools.filter(t => t !== id)
        : [...selectedTools, id]
    );
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-white mb-1">Tools 配置</h2>
        <p className="text-slate-400 text-sm">为 AI 助手挂载工具。带 🔒 标记的工具需宿主实时审批后执行。</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {tools.map(tool => (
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
              {typeof tool.usageCount === 'number' && (
                <span className="text-[10px] text-slate-600">{(tool.usageCount / 1000).toFixed(0)}K 次调用</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

import { Check } from 'lucide-react';

export type SkillItem = {
  id: string;
  name: string;
  version: string;
  capabilities: string[];
  installCount: number;
  rating?: number;
};

export type PersonaSkillsValue = {
  selectedSkills: string[];
  personaText: string;
};

type Props = {
  skills: SkillItem[];
  value: PersonaSkillsValue;
  onChange: (value: PersonaSkillsValue) => void;
};

export function PersonaSkillsForm({ skills, value, onChange }: Props) {
  const toggleSkill = (id: string) => {
    const next = value.selectedSkills.includes(id)
      ? value.selectedSkills.filter(s => s !== id)
      : [...value.selectedSkills, id];
    onChange({ ...value, selectedSkills: next });
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-white mb-1">Persona & Skills 配置</h2>
        <p className="text-slate-400 text-sm">从 Skill 市场选择角色模板，并自定义 Persona 描述（Markdown 格式）</p>
      </div>
      <div>
        <label className="block text-sm text-slate-400 mb-2">从 Skill 市场选择</label>
        <div className="grid grid-cols-2 gap-2">
          {skills.map(skill => (
            <div
              key={skill.id}
              onClick={() => toggleSkill(skill.id)}
              className={`p-3 rounded-lg border cursor-pointer transition-all ${
                value.selectedSkills.includes(skill.id)
                  ? 'bg-violet-500/10 border-violet-500/40 text-violet-300'
                  : 'border-slate-700/50 hover:border-slate-600 text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium">{skill.name}</span>
                <div className={`w-4 h-4 rounded border flex items-center justify-center ${value.selectedSkills.includes(skill.id) ? 'bg-violet-500 border-violet-500' : 'border-slate-600'}`}>
                  {value.selectedSkills.includes(skill.id) && <Check size={10} className="text-white" />}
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
          value={value.personaText}
          onChange={e => onChange({ ...value, personaText: e.target.value })}
          rows={6}
          className="w-full bg-slate-800/60 border border-slate-700/50 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-violet-500/50 resize-none transition-colors font-mono"
        />
      </div>
    </div>
  );
}

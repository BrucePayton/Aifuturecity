import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ChevronLeft, Zap } from 'lucide-react';
import { skills, tools, assistantDetails } from '../data/mockData';
import { getAssistantConfig, updateAssistantConfig } from '../api/gateway';
import {
  PersonaSkillsForm,
  ToolsForm,
  ConstraintsForm,
  CostControlForm,
  type PersonaSkillsValue,
  type CostControlValue,
} from '../components/assistant-config';

export function AssistantConfigPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [personaSkills, setPersonaSkills] = useState<PersonaSkillsValue>({
    selectedSkills: ['software-engineer'],
    personaText: '你是一位全栈软件工程师，擅长 TypeScript/Python 系统设计与代码实现。\n\n## 核心职责\n- 需求拆解与技术方案设计\n- 代码编写与单元测试\n- Code Review 与质量把控',
  });
  const [selectedTools, setSelectedTools] = useState<string[]>(['code_exec', 'web_search', 'file_read_write']);
  const [constraints, setConstraints] = useState<string[]>(['generate-malware', 'expose-credentials']);
  const [costControl, setCostControl] = useState<CostControlValue>({
    monthlyTokenLimit: '50',
    costWarning: '0.1',
    minAcceptPrice: '0.01',
  });
  const [assistantName, setAssistantName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    setSaveError(null);
    getAssistantConfig(id)
      .then(config => {
        if (cancelled) return;
        if (config.name) setAssistantName(config.name);
        if (config.persona) {
          const desc = config.persona.description ?? '';
          const core = (config.persona.coreResponsibilities ?? []).join('\n\n');
          setPersonaSkills(prev => ({
            ...prev,
            selectedSkills: config.persona!.skillTags ?? prev.selectedSkills,
            personaText: [desc, core].filter(Boolean).join('\n\n') || prev.personaText,
          }));
        }
        if (config.tools?.length) setSelectedTools(config.tools.map(t => t.id));
        if (config.constraints?.length) setConstraints(config.constraints.map(c => c.rule));
        if (config.costControl) {
          setCostControl(prev => ({
            monthlyTokenLimit: config.costControl!.monthlyTokenLimitM != null ? String(config.costControl!.monthlyTokenLimitM) : prev.monthlyTokenLimit,
            costWarning: config.costControl!.costWarningETH != null ? String(config.costControl!.costWarningETH) : prev.costWarning,
            minAcceptPrice: config.costControl!.minAcceptPrice != null ? String(config.costControl!.minAcceptPrice) : prev.minAcceptPrice,
          }));
        }
      })
      .catch(() => {
        if (cancelled) return;
        const detail = assistantDetails[id];
        if (detail) {
          setAssistantName(detail.persona.role || id);
          setPersonaSkills(prev => ({
            ...prev,
            selectedSkills: detail.persona.skillTags ?? prev.selectedSkills,
            personaText: [detail.persona.description, ...(detail.persona.coreResponsibilities ?? [])].join('\n\n') || prev.personaText,
          }));
          setSelectedTools(detail.tools.map(t => t.id));
          setConstraints(detail.constraints.map(c => c.rule));
          setCostControl({
            monthlyTokenLimit: String(detail.costControl.monthlyTokenLimitM),
            costWarning: String(detail.costControl.costWarningETH),
            minAcceptPrice: String(detail.costControl.minAcceptPrice),
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [id]);

  const handleSave = async () => {
    if (!id) return;
    setSaveError(null);
    setSaving(true);
    try {
      await updateAssistantConfig(id, {
        name: assistantName.trim() || undefined,
        persona: {
          description: personaSkills.personaText.trim() || undefined,
          skillTags: personaSkills.selectedSkills,
        },
        tools: selectedTools.map(tid => ({ id: tid })),
        constraints: constraints.map(rule => ({ rule })),
        costControl: {
          monthlyTokenLimitM: parseFloat(costControl.monthlyTokenLimit) || undefined,
          costWarningETH: parseFloat(costControl.costWarning) || undefined,
          minAcceptPrice: parseFloat(costControl.minAcceptPrice) || undefined,
        },
      });
      navigate('/dashboard/assistants');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const displayName = assistantName || id || '助手配置';

  if (!id) {
    return (
      <div className="min-h-full p-6">
        <p className="text-slate-400">缺少助手 ID</p>
        <button onClick={() => navigate('/dashboard/assistants')} className="mt-4 text-cyan-400 hover:underline">返回列表</button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-full p-6 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-full p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <button
            onClick={() => navigate('/dashboard/assistants')}
            className="text-slate-500 hover:text-slate-300 transition-colors w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-800/40"
          >
            <ChevronLeft size={20} />
          </button>
          <div>
            <h1 className="text-white">编辑配置：{displayName}</h1>
            <p className="text-slate-500 text-sm mt-0.5">{id} · 助手配置</p>
          </div>
        </div>

        <div className="space-y-8">
          <section className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-6">
            <div className="mb-6">
              <label className="block text-sm text-slate-400 mb-1.5">助手名称</label>
              <input
                value={assistantName}
                onChange={e => setAssistantName(e.target.value)}
                className="w-full max-w-md bg-slate-800/60 border border-slate-700/50 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-violet-500/50 transition-colors"
                placeholder="显示名称"
              />
            </div>
            <PersonaSkillsForm skills={skills} value={personaSkills} onChange={setPersonaSkills} />
          </section>
          <section className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-6">
            <ToolsForm tools={tools} selectedTools={selectedTools} onChange={setSelectedTools} />
          </section>
          <section className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-6">
            <ConstraintsForm constraints={constraints} onChange={setConstraints} />
          </section>
          <section className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-6">
            <CostControlForm value={costControl} onChange={setCostControl} error={saveError} />
          </section>
        </div>

        <div className="mt-8 flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-violet-600 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition-opacity shadow-lg shadow-cyan-500/20"
          >
            {saving ? (
              <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /><span>保存中…</span></>
            ) : (
              <><Zap size={15} /><span>保存配置</span></>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

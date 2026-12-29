import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { listExpertBots, type ExpertBot } from '../api/bots';
import {
  crystallizeExperienceToSkill,
  type ExperienceEntry,
  type CrystallizeSkillResponse,
} from '../api/experiences';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from './ui/dialog';

export function CrystallizeDialog({
  entry,
  close,
}: {
  entry: ExperienceEntry;
  close: () => void;
}) {
  const [bots, setBots] = useState<ExpertBot[]>();
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CrystallizeSkillResponse>();
  useEffect(() => {
    let active = true;
    listExpertBots()
      .then(({ bots }) => {
        if (active) setBots(bots);
      })
      .catch((e) => {
        if (active)
          setLoadError(e instanceof Error ? e.message : '无法加载专家');
      });
    return () => {
      active = false;
    };
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const value = (name: string) =>
      String(data.get(name) ?? '').trim() || undefined;
    setBusy(true);
    setError('');
    try {
      setResult(
        await crystallizeExperienceToSkill(entry.id, {
          name: value('name'),
          namespace: value('namespace'),
          version: value('version'),
          autoBindBotIds: data.getAll('autoBindBotIds').map(String),
        }),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : '结晶失败');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-auto bg-slate-900 border-slate-700 text-slate-100 text-sm">
        <DialogTitle>结晶为 Skill 资产</DialogTitle>
        <DialogDescription className="text-slate-400">
          {entry.title}
        </DialogDescription>
        {result ? (
          <>
            <strong className="break-all">
              {result.skill.namespace}/{result.skill.name} · v
              {result.skill.version}
            </strong>
            <p>已绑定 {result.boundBotIds.length} 位专家 · 后续派单生效</p>
            <h3>SKILL.md</h3>
            <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-slate-950 p-3">
              {result.skill.contentMd}
            </pre>
            <Link
              className="text-cyan-300"
              to={'/ecosystem?skill=' + encodeURIComponent(result.skill.name)}
            >
              在资产库查看该技能 →
            </Link>
          </>
        ) : (
          <form onSubmit={submit}>
            <fieldset disabled={busy} className="grid gap-3">
              <p className="text-slate-400">留空的字段由网关生成。</p>
              {(
                [
                  ['name', '技能名称'],
                  ['namespace', '命名空间'],
                  ['version', 'SemVer 版本'],
                ] as const
              ).map(([name, label]) => (
                <label key={name}>
                  {label}
                  <input
                    name={name}
                    placeholder={name === 'version' ? '1.0.0' : undefined}
                    className="mt-1 w-full rounded-lg bg-slate-950 p-2"
                  />
                </label>
              ))}
              <div className="max-h-40 overflow-auto space-y-2">
                <p>自动装配到专家 Bot（可多选）</p>
                {loadError ? (
                  <p role="alert" className="text-red-300">
                    {loadError}
                  </p>
                ) : !bots ? (
                  '加载中…'
                ) : !bots.length ? (
                  '暂无专家'
                ) : (
                  bots.map((bot) => (
                    <label key={bot.botId} className="flex gap-2">
                      <input
                        type="checkbox"
                        name="autoBindBotIds"
                        value={bot.botId}
                      />
                      {bot.name} · @bot:{bot.slug}
                    </label>
                  ))
                )}
              </div>
              {error && (
                <p role="alert" className="text-red-300">
                  {error}
                </p>
              )}
              <button className="rounded-lg bg-cyan-400 p-2 text-slate-950 disabled:opacity-50">
                {busy ? '生成中…' : '生成 Skill'}
              </button>
            </fieldset>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

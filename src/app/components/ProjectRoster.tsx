import { useState } from 'react';
import { Crown } from 'lucide-react';
import {
  bindProjectBot,
  unbindProjectBot,
  botRoles,
  type ExpertBotRole,
} from '../api/bots';
import { useProjectRoster, useExpertBots } from '../hooks/useProjectRoster';
import type { ProjectSpace } from '../api/projects';
import { Button } from './ui/button';
import { Sheet, SheetTitle, SheetDescription, SheetContent } from './ui/sheet';

export function ProjectRoster({
  project,
  close,
}: {
  project: ProjectSpace;
  close: () => void;
}) {
  const id = project.projectId;
  const roster = useProjectRoster(id);
  const bots = useExpertBots();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const candidates = bots.items?.filter(
    (b) => !roster.items?.some((m) => m.botId === b.botId),
  );
  async function change(request: () => Promise<unknown>) {
    setBusy(true);
    setError('');
    try {
      await request();
      roster.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : '编队更新失败');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
    >
      <SheetContent className="w-full sm:max-w-xl overflow-auto bg-slate-900 border-slate-700 text-slate-100 p-6 text-sm">
        <SheetTitle className="text-white">Agent Team 编队与花名册</SheetTitle>
        <SheetDescription>
          {project.name} · 指定新主控或主审会自动替换原人选。
        </SheetDescription>
        {(error || roster.error || bots.error) && (
          <p role="alert" className="text-red-300">
            {error || roster.error || bots.error}{' '}
            <button
              onClick={() => {
                roster.reload();
                bots.reload();
                setError('');
              }}
            >
              刷新
            </button>
          </p>
        )}
        <fieldset
          disabled={busy || project.status === 'archived'}
          className="space-y-3 min-w-0"
        >
          {!roster.items && !roster.error && '正在读取花名册…'}
          {roster.items?.length === 0 && '尚未绑定专家'}
          {roster.items?.map((m) => {
            const superRole = m.teamRole === 'super_agent';
            const primary = m.isPrimarySuperAgent || m.isPrimaryQaReviewer;
            return (
              <article
                key={m.botId}
                className="p-4 bg-slate-950/60 rounded-xl space-y-2 break-all"
              >
                <div className="flex flex-wrap gap-2 items-center">
                  {m.name} <code className="text-cyan-300">@{m.address}</code>
                  {primary && (
                    <span className="flex items-center gap-1 text-amber-300">
                      <Crown size={16} />
                      {superRole ? '主控' : '主审'}
                    </span>
                  )}
                </div>
                <p className="text-slate-400">
                  {botRoles[m.role]} · {m.paused ? '已暂停 · ' : ''}
                  {m.activeTargetNodeId || '无可用终端'} · {m.availability}
                </p>
                <div className="flex items-center gap-2 flex-wrap">
                  <select
                    className="bg-slate-800 p-2 rounded-lg"
                    aria-label={m.name + ' 团队角色'}
                    value={m.teamRole}
                    onChange={(e) => {
                      const teamRole = e.target.value as ExpertBotRole;
                      void change(() =>
                        bindProjectBot(id, {
                          botId: m.botId,
                          teamRole,
                          isPrimarySuperAgent: false,
                          isPrimaryQaReviewer: false,
                        }),
                      );
                    }}
                  >
                    {Object.entries(botRoles).map(([key, label]) => (
                      <option value={key} key={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                  {(superRole || m.teamRole === 'qa_reviewer') && (
                    <Button
                      variant="ghost"
                      className="text-amber-300"
                      onClick={() =>
                        change(() =>
                          bindProjectBot(id, {
                            botId: m.botId,
                            ...(superRole
                              ? { isPrimarySuperAgent: !primary }
                              : { isPrimaryQaReviewer: !primary }),
                          }),
                        )
                      }
                    >
                      {primary ? '取消' : '设为'}
                      {superRole ? '主控' : '主审'}
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    className="ml-auto text-red-300"
                    onClick={() => change(() => unbindProjectBot(id, m.botId))}
                  >
                    移除
                  </Button>
                </div>
              </article>
            );
          })}
          {roster.items && project.status === 'active' && (
            <>
              <h3 className="pt-4 font-medium">添加项目专家</h3>
              {candidates?.length === 0 && <p>暂无可添加的专家</p>}
              {candidates?.map((b) => (
                <div
                  className="flex items-center gap-2 break-all"
                  key={b.botId}
                >
                  @bot:{b.slug} · {botRoles[b.role]}
                  <Button
                    variant="ghost"
                    className="ml-auto text-cyan-300"
                    onClick={() =>
                      change(() => bindProjectBot(id, { botId: b.botId }))
                    }
                  >
                    添加
                  </Button>
                </div>
              ))}
            </>
          )}
        </fieldset>
      </SheetContent>
    </Sheet>
  );
}

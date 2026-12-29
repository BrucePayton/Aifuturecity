import { toast } from 'sonner';
import { useEffect, useState } from 'react';
import {
  BOT_TOPIC_NAME_RE,
  BOT_MEMORY_INDEX_LINE_CAP,
  extractBotSpecialty,
  loadedBotMemoryLines,
  syncBotHomeCas,
  getBotHome,
  tidyUpBotMemory,
  type BotMemoryTidyUpResult,
  type BotHomeBundle,
  type BotHomeCasSyncInput,
  type BotHomeCasSyncResult,
} from '../api/bots';
import { Button } from './ui/button';

const soul = 'SOUL.md',
  memory = 'MEMORY.md';
const topicPath = (name: string) => 'memory/' + name + '.md';
function documents({ bot, topics }: BotHomeBundle) {
  return new Map([
    [soul, bot.soulMd],
    [memory, bot.memoryMd],
    ...topics.map((t) => [topicPath(t.topic), t.contentMd] as const),
  ] as const);
}
export function BotHomeEditor({
  initial,
  reload,
  onDirtyChange,
}: {
  initial: BotHomeBundle;
  reload: () => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const [base, setBase] = useState(initial);
  const [draft, setDraft] = useState(new Map<string, string>());
  const [tab, setTab] = useState(soul);
  const [topic, setTopic] = useState('');
  const [conflict, setConflict] = useState<BotHomeCasSyncResult>();
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<{
    dryRun: boolean;
    result: BotMemoryTidyUpResult;
  }>();
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    onDirtyChange(draft.size > 0);
  }, [draft.size, onDirtyChange]);
  const original = documents(base);
  const files = new Map([...original, ...draft]);
  const lines = draft.has(memory)
    ? loadedBotMemoryLines(files.get(memory)!).totalLines
    : base.bot.memoryLineCount;
  const over = lines > BOT_MEMORY_INDEX_LINE_CAP;
  function edit(path: string, body: string) {
    const next = new Map(draft);
    if (original.get(path) === body) next.delete(path);
    else next.set(path, body);
    setReport(undefined);
    setDraft(next);
    setNotice('');
  }
  function add() {
    if (!BOT_TOPIC_NAME_RE.test(topic) || files.has(topicPath(topic))) {
      setError(
        '专题名需为 1–40 位小写字母、数字或连字符，不能以连字符开头或与已有专题重名',
      );
      return;
    }
    edit(topicPath(topic), '');
    setTab(topicPath(topic));
    setTopic('');
    setError('');
  }
  async function tidy(dryRun: boolean) {
    setBusy(true);
    setError('');
    setNotice('');
    setReport(undefined);
    try {
      const result = await tidyUpBotMemory(base.bot.botId, {
        lineCap: BOT_MEMORY_INDEX_LINE_CAP,
        dryRun,
      });
      setReport({ dryRun, result });
      if (dryRun) return;
      setBase({
        ...base,
        bot: {
          ...base.bot,
          memoryMd: result.memoryMd,
          memoryRevision: result.memoryRevision,
          memoryLineCount: result.afterLines,
        },
      });
      toast.success('记忆已整理，索引已更新');
      reload();
      try {
        const { bundle } = await getBotHome(base.bot.botId);
        if (bundle.bot.memoryRevision >= result.memoryRevision) {
          setBase(bundle);
        } else {
          setError('索引已整理，专题版本尚未同步，请稍后重新打开 Bot Home。');
        }
      } catch (e) {
        setError(
          '整理已保存，专题刷新失败，请重新打开 Bot Home。' +
            (e instanceof Error ? e.message : ''),
        );
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : '整理记忆失败';
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    setError('');
    setBusy(true);
    const input: BotHomeCasSyncInput = {};
    for (const [path, body] of draft) {
      if (path === soul) {
        input.soulMd = body;
        input.expectedSoulRevision = base.bot.soulRevision;
      } else if (path === memory) {
        input.memoryMd = body;
        input.expectedMemoryRevision = base.bot.memoryRevision;
      } else {
        const name = path.slice('memory/'.length, -3);
        const revision =
          base.topics.find((t) => t.topic === name)?.revision ?? 0;
        (input.topics ??= []).push({
          topic: name,
          contentMd: body,
          expectedRevision: revision,
        });
      }
    }
    try {
      const result = await syncBotHomeCas(base.bot.botId, input);
      if (result.conflict) {
        setConflict(result);
        return;
      }
      if (!result.ok) throw new Error('同步失败');
      setBase(result.bundle);
      setDraft(new Map());
      setNotice('已保存全部修改');
      reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败');
    } finally {
      setBusy(false);
    }
  }
  return (
    <fieldset disabled={busy} className="space-y-4 min-w-0">
      <div className="flex gap-2 flex-wrap">
        {[...files.keys()].map((path) => (
          <button
            key={path}
            aria-pressed={tab === path}
            className="break-all rounded-lg px-3 py-2 bg-slate-800 aria-pressed:bg-cyan-400/15 aria-pressed:text-cyan-300"
            onClick={() => setTab(path)}
          >
            {path}
            {draft.has(path) && ' *'}
          </button>
        ))}
      </div>
      {tab === soul ? (
        <div className="rounded-xl bg-slate-800 p-3 break-words">
          <p className="mb-1 text-xs text-cyan-300">
            专长预览 · 首段最多 120 字
          </p>
          {extractBotSpecialty(files.get(soul)) ||
            '请在标题下描述专长、职责与工作方式'}
        </div>
      ) : (
        <>
          {tab === memory && (
            <div className={over ? 'text-amber-300' : 'text-cyan-300'}>
              <strong>
                索引行数　{lines} / {BOT_MEMORY_INDEX_LINE_CAP} · v
                {base.bot.memoryRevision}
              </strong>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  variant="ghost"
                  disabled={!!draft.size || !!conflict}
                  onClick={() => tidy(true)}
                >
                  预览整理
                </Button>
                <Button
                  className="bg-cyan-400 text-slate-950 hover:bg-cyan-300"
                  disabled={!!draft.size || !!conflict}
                  onClick={() => tidy(false)}
                >
                  智能整理记忆 (Tidy-up ≤ 200 行)
                </Button>
              </div>
              {(!!draft.size || conflict) && (
                <p>{conflict ? '请先处理版本冲突。' : '请先保存修改，再整理记忆。'}</p>
              )}
              {report && (
                <section
                  role="status"
                  className="my-2 rounded-lg bg-slate-950 p-3 text-slate-200"
                >
                  {report.dryRun ? '预览 · 未写入' : '整理完成'} ·{' '}
                  {report.result.beforeLines} → {report.result.afterLines} 行 ·
                  去重 {report.result.deduplicatedCount} 条
                  {report.result.archivedTopics.map(({ topic, count }) => (
                    <p key={topic}>
                      归档至 {topicPath(topic)} · {count} 条
                    </p>
                  ))}
                  {report.dryRun && (
                    <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-all">
                      {report.result.memoryMd}
                    </pre>
                  )}
                </section>
              )}
              <div className="my-2 h-2 rounded-full bg-slate-700 overflow-hidden">
                <div
                  className="bg-current h-full"
                  style={{
                    width:
                      Math.min(100, (lines * 100) / BOT_MEMORY_INDEX_LINE_CAP) +
                      '%',
                  }}
                />
              </div>
              <p>
                {over && '已超出索引上限。'}仅前 200
                行自动注入会话，长笔记建议移入 memory/&lt;topic&gt;.md。
              </p>
            </div>
          )}
          <p className="text-slate-400">每行一条，新记录置顶。请勿写入凭证。</p>
        </>
      )}
      <textarea
        aria-label={tab}
        className="w-full rounded-xl p-4 bg-slate-950 font-mono leading-6 border border-slate-700"
        rows={14}
        value={files.get(tab) ?? ''}
        onChange={(e) => edit(tab, e.target.value)}
      />
      <div className="flex gap-2">
        <input
          className="flex-1 min-w-0 p-2 bg-slate-950 rounded-lg"
          aria-label="专题名"
          placeholder="专题名，如 deployment"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
        />
        <Button variant="ghost" onClick={add}>
          新增专题
        </Button>
      </div>
      {conflict && (
        <section
          role="alert"
          className="p-3 border border-amber-500/50 rounded-xl space-y-3"
        >
          <p className="text-amber-300">
            版本冲突，本次未写入。对照服务器内容，在上方编辑本地稿后再确认合并。
          </p>
          {conflict.conflictFields?.map((key) => {
            const path =
              key === 'soulMd'
                ? soul
                : key === 'memoryMd'
                  ? memory
                  : topicPath(key.slice(7));
            return (
              <div key={key}>
                <button className="text-cyan-300" onClick={() => setTab(path)}>
                  查看本地稿 · {path}
                </button>
                <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all bg-slate-950 p-2">
                  服务器版本{'\n'}
                  {documents(conflict.bundle).get(path)}
                </pre>
              </div>
            );
          })}
          <Button
            variant="ghost"
            onClick={() => {
              setBase(conflict.bundle);
              setConflict(undefined);
              setNotice('已更新版本，请核对本地稿并重新保存');
            }}
          >
            保留本地稿并采用最新版本号
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setBase(conflict.bundle);
              setDraft(new Map());
              setTab(soul);
              setConflict(undefined);
            }}
          >
            放弃全部本地稿
          </Button>
        </section>
      )}
      {error && (
        <p role="alert" className="text-red-300">
          {error}
        </p>
      )}
      <Button
        className="bg-cyan-400 text-slate-950 hover:bg-cyan-300"
        disabled={!draft.size || !!conflict}
        onClick={save}
      >
        {busy ? '保存中…' : '保存文档'}
      </Button>{' '}
      <span role="status">{notice}</span>
    </fieldset>
  );
}

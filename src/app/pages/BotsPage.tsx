import { useState, type FormEvent } from 'react';
import { Bot, Plus, RefreshCw, Server, Trash2 } from 'lucide-react';
import {
  BOT_SLUG_RE,
  botRoles,
  createExpertBot,
  deleteExpertBot,
  getBotHome,
  updateExpertBot,
  type ExpertBot,
  type ExpertBotRole,
  type BotHomeBundle,
} from '../api/bots';
import {
  fetchExecutionNodes,
  type AgentDialectId,
  type NodeSummary,
} from '../api/orchestration';
import { listMcpAssets, listSkillAssets } from '../api/assets';
import { useExpertBots } from '../hooks/useProjectRoster';
import { useGatewayList } from '../hooks/useGatewayList';
import { AssetChoices } from '../components/AssetChoices';
import { BotHomeEditor } from '../components/BotHomeEditor';
import { Button } from '../components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '../components/ui/sheet';

const field =
  'block w-full mt-1 rounded-lg bg-slate-950 p-2.5 border border-slate-700 focus:border-cyan-400';
const primary = 'bg-cyan-400 hover:bg-cyan-300 text-slate-950';
const loadNodes = () => fetchExecutionNodes();
const loadMcp = async () => (await listMcpAssets({ status: 'active' })).items;
const loadSkills = async () =>
  (await listSkillAssets({ status: 'active' })).items;
const nodeLabel = (nodes: NodeSummary[], id: string) => {
  const n = nodes.find((item) => item.nodeId === id);
  return (
    id +
    ' · ' +
    (n?.credentialRevoked
      ? '凭证已撤销'
      : (n?.availability ?? n?.status ?? '状态未知'))
  );
};

function Settings({
  bot,
  nodes,
  saved,
}: {
  bot?: ExpertBot;
  nodes: NodeSummary[];
  saved: (bot: ExpertBot) => void;
}) {
  const mcp = useGatewayList(loadMcp, 'mcp');
  const skills = useGatewayList(loadSkills, 'skills');
  const [node, setNode] = useState(bot?.primaryNodeId ?? '');
  const [backups, setBackups] = useState(bot?.backupNodeIds ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const ids = new Set([...nodes.map((n) => n.nodeId), ...backups]);
  if (node) ids.add(node);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const value = (name: string) => String(data.get(name) ?? '').trim();
    const settings = {
      name: value('name'),
      role: value('role') as ExpertBotRole,
      dialect: value('dialect') as AgentDialectId,
      model: value('model') || undefined,
      primaryNodeId: node || undefined,
      backupNodeIds: backups,
      mcpIds: data.getAll('mcp').map(String),
      skillIds: data.getAll('skill').map(String),
    };
    setBusy(true);
    setError('');
    try {
      if (!settings.name) throw new Error('请填写专家名称');
      const result = bot
        ? await updateExpertBot(bot.botId, settings)
        : await createExpertBot({ ...settings, slug: value('slug') });
      saved(result.bot);
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败');
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <fieldset disabled={busy} className="space-y-4 min-w-0">
        {!bot && (
          <label className="block">
            地址 · @bot:&lt;slug&gt;（创建后固定）
            <input
              required
              name="slug"
              pattern={BOT_SLUG_RE.source}
              className={field}
              placeholder="csv-review"
              title="2–48 位小写字母、数字或连字符，首位不能是连字符"
            />
          </label>
        )}
        <div className="grid sm:grid-cols-2 gap-3">
          <label>
            专家名称
            <input
              required
              name="name"
              defaultValue={bot?.name}
              className={field}
            />
          </label>
          <label>
            角色
            <select
              name="role"
              defaultValue={bot?.role ?? 'specialist'}
              className={field}
            >
              {Object.entries(botRoles).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            执行方言
            <select
              name="dialect"
              defaultValue={bot?.dialect ?? 'codex'}
              className={field}
            >
              {[
                'openclaw',
                'claude-code',
                'codex',
                'gemini',
                'deepseek-harness',
              ].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            模型
            <input
              className={field}
              name="model"
              required={!!bot?.model}
              defaultValue={bot?.model}
              placeholder="默认模型"
            />
          </label>
        </div>
        <h3 className="text-cyan-300 border-t border-slate-700 pt-4">
          终端算力与工具装备
        </h3>
        <label className="block">
          主节点
          <select
            className={field}
            value={node}
            onChange={(e) => {
              setNode(e.target.value);
              setBackups(backups.filter((id) => id !== e.target.value));
            }}
          >
            {!bot?.primaryNodeId && <option value="">暂未配置</option>}
            {[...ids].map((id) => (
              <option key={id} value={id}>
                {nodeLabel(nodes, id)}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="space-y-2 max-h-48 overflow-auto">
          <legend className="mb-2">备用节点 · 按勾选顺序漂移</legend>
          {[...ids]
            .filter((id) => id !== node)
            .map((id) => (
              <label key={id} className="flex gap-2 break-all">
                <input
                  type="checkbox"
                  checked={backups.includes(id)}
                  onChange={(e) =>
                    setBackups(
                      e.target.checked
                        ? [...backups, id]
                        : backups.filter((item) => item !== id),
                    )
                  }
                />
                {backups.includes(id) && '#' + (backups.indexOf(id) + 1)}{' '}
                {nodeLabel(nodes, id)}
              </label>
            ))}
          {ids.size === (node ? 1 : 0) && (
            <p className="text-slate-400">暂无其他节点</p>
          )}
        </fieldset>
        <div className="grid sm:grid-cols-2 gap-3">
          {mcp.items && (
            <AssetChoices
              items={mcp.items}
              name="mcp"
              title="专属 MCP"
              selected={bot?.mcpIds}
            />
          )}
          {skills.items && (
            <AssetChoices
              items={skills.items}
              name="skill"
              title="专属 Skills"
              selected={bot?.skillIds}
            />
          )}
        </div>
        {(mcp.error || skills.error) && (
          <button
            type="button"
            className="text-red-300"
            onClick={() => {
              mcp.reload();
              skills.reload();
            }}
          >
            装备加载失败 · {mcp.error || skills.error} · 重试
          </button>
        )}
        {error && (
          <p role="alert" className="text-red-300">
            {error}
          </p>
        )}
        <Button
          className={primary}
          disabled={!mcp.items || !skills.items}
          type="submit"
        >
          {bot ? '保存配置' : '创建专家'}
        </Button>
      </fieldset>
    </form>
  );
}

export function BotsPage() {
  const bots = useExpertBots();
  const nodes = useGatewayList(loadNodes, 'nodes', 10000);
  const [dirty, setDirty] = useState(false);
  const [home, setHome] = useState<BotHomeBundle>();
  const [panel, setPanel] = useState<'create' | 'home' | 'settings'>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  function refresh() {
    bots.reload();
    nodes.reload();
    setError('');
  }
  async function run(request: () => Promise<unknown>) {
    setBusy(true);
    setError('');
    try {
      await request();
      bots.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="p-6 space-y-6 text-slate-200 text-sm">
      <header className="flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <h1 className="text-xl font-semibold">专家 Bot 中心</h1>
          <p className="mt-1 text-slate-400">
            配置专家的人格、记忆与终端，在项目空间组建 Agent Team。
          </p>
        </div>
        <Button variant="ghost" onClick={refresh}>
          <RefreshCw />
          刷新
        </Button>
        <Button
          className={primary}
          onClick={() => {
            setHome(undefined);
            setPanel('create');
          }}
          disabled={busy}
        >
          <Plus />
          新增专家
        </Button>
      </header>
      {[
        error,
        bots.error,
        nodes.error && '终端状态加载失败 · ' + nodes.error,
      ].map(
        (msg, i) =>
          msg && (
            <p key={i} role="alert" className="text-red-300">
              {msg}
            </p>
          ),
      )}
      {!bots.error && !bots.items && '正在加载专家…'}
      {bots.items?.length === 0 && (
        <p className="rounded-xl border border-dashed border-slate-700 p-12 text-center text-slate-400">
          暂无专家。新增专家后即可编辑 Bot Home。
        </p>
      )}
      <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
        {bots.items?.map((b) => (
          <article
            key={b.botId}
            className="flex flex-col gap-4 min-w-0 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 break-words"
          >
            <header className="flex items-center gap-3 flex-wrap">
              <Bot className="text-cyan-300" />
              <div className="mr-auto min-w-0">
                <h2 className="text-base font-medium text-white">{b.name}</h2>
                <code className="text-cyan-300">@bot:{b.slug}</code>
              </div>
              <span className="rounded-md px-2 py-1 text-xs bg-indigo-400/15 text-indigo-200">
                {botRoles[b.role]}
              </span>
            </header>
            <p className="text-slate-300">{b.specialty || '尚未填写专长'}</p>
            <div className="mt-auto space-y-2 bg-slate-950/60 p-3 rounded-xl text-xs break-all">
              <p>
                {b.dialect} · {b.model || '默认模型'}　MCP {b.mcpIds.length} ·
                Skills {b.skillIds.length}
              </p>
              <p className="flex gap-2 text-cyan-300">
                <Server size={14} />
                主节点　
                {b.primaryNodeId
                  ? nodeLabel(nodes.items ?? [], b.primaryNodeId)
                  : '未配置'}
              </p>
              <p className="text-slate-400">
                备用　
                {b.backupNodeIds
                  .map((id) => nodeLabel(nodes.items ?? [], id))
                  .join(' → ') || '未配置'}
              </p>
            </div>
            <footer className="flex flex-wrap items-center gap-2">
              <Button
                className="mr-auto bg-cyan-400/10 text-cyan-300 hover:bg-cyan-400/20"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    setHome((await getBotHome(b.botId)).bundle);
                    setPanel('home');
                  })
                }
              >
                Bot Home
              </Button>
              <Button
                role="switch"
                aria-checked={!b.paused}
                className={b.paused ? 'text-amber-300' : 'text-emerald-300'}
                variant="ghost"
                disabled={busy}
                onClick={() =>
                  run(() => updateExpertBot(b.botId, { paused: !b.paused }))
                }
              >
                {b.paused ? '已暂停 · 恢复' : '已启用 · 暂停'}
              </Button>
              <Button
                aria-label={'删除 ' + b.name}
                variant="ghost"
                disabled={busy}
                onClick={() => {
                  if (confirm('确认删除 @bot:' + b.slug + ' 及其记忆？'))
                    void run(() => deleteExpertBot(b.botId));
                }}
              >
                <Trash2 />
              </Button>
            </footer>
          </article>
        ))}
      </div>
      {panel && (
        <Sheet
          open
          onOpenChange={(open) => {
            if (!open && (!dirty || confirm('放弃尚未保存的文档修改？'))) {
              setDirty(false);
              setPanel(undefined);
            }
          }}
        >
          <SheetContent className="w-full sm:max-w-2xl overflow-auto bg-slate-900 text-slate-100 border-slate-700 p-6 text-sm">
            <SheetTitle className="text-white">
              {home ? 'Bot Home · ' + home.bot.name : '新增专家'}
            </SheetTitle>
            <SheetDescription className="text-slate-400">
              {home
                ? '@bot:' + home.bot.slug
                : '创建后可在 Bot Home 编辑人格和记忆。'}
            </SheetDescription>
            {home && (
              <>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    aria-pressed={panel === 'home'}
                    className="aria-pressed:text-cyan-300"
                    onClick={() => setPanel('home')}
                  >
                    人格与记忆
                  </Button>
                  <Button
                    variant="ghost"
                    aria-pressed={panel === 'settings'}
                    className="aria-pressed:text-cyan-300"
                    onClick={() => setPanel('settings')}
                  >
                    终端与装备
                  </Button>
                </div>
                <div hidden={panel !== 'home'}>
                  <BotHomeEditor
                    key={home.bot.botId}
                    onDirtyChange={setDirty}
                    initial={home}
                    reload={bots.reload}
                  />
                </div>
              </>
            )}
            <div hidden={panel === 'home'}>
              {nodes.error && (
                <button className="text-red-300" onClick={nodes.reload}>
                  终端加载失败 · {nodes.error} · 重试
                </button>
              )}
              <Settings
                bot={home?.bot}
                nodes={nodes.items ?? []}
                saved={(bot) => {
                  bots.reload();
                  if (home) {
                    setHome({ ...home, bot });
                    setPanel('home');
                  } else setPanel(undefined);
                }}
              />
            </div>
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}

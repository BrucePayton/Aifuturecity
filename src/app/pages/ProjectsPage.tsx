import { useAuth } from '../context/AuthContext';
import { AssetChoices, type Asset } from '../components/AssetChoices';
import { ProjectRoster } from '../components/ProjectRoster';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import {
  Archive,
  FolderGit2,
  GitBranch,
  Pencil,
  Play,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { listMcpAssets, listSkillAssets } from '../api/assets';
import {
  archiveProjectSpace,
  createProjectSpace,
  updateProjectSpace,
  type ProjectAccessPolicy,
  type GitProviderKind,
  type ProjectSpace,
} from '../api/projects';
import { useProjectSpaces } from '../hooks/useProjectSpaces';
import { Button } from '../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '../components/ui/dialog';

const policies = {
  tenant_open: '租户开放',
  team_only: '仅限团队',
  allowlist: '节点白名单',
};
const field =
  'block w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 mt-1 text-sm text-slate-100 focus:border-cyan-400';
const primary = 'bg-cyan-400 text-slate-950 hover:bg-cyan-300';
type Action =
  | { kind: 'create'; project?: undefined }
  | { kind: 'edit' | 'archive'; project: ProjectSpace };
function ProjectDialog({
  action,
  close,
}: {
  action: Action;
  close: (saved: boolean) => void;
}) {
  const p = action.project;
  const archive = action.kind === 'archive';
  const [assets, setAssets] = useState<{ mcp: Asset[]; skills: Asset[] }>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (archive) return;
    let current = true;
    Promise.all([
      listMcpAssets({ status: 'active' }),
      listSkillAssets({ status: 'active' }),
    ])
      .then(([mcp, skills]) => {
        if (current) setAssets({ mcp: mcp.items, skills: skills.items });
      })
      .catch((err) => {
        if (current) setError('资产加载失败，请重新打开。' + err.message);
      });
    return () => {
      current = false;
    };
  }, [archive]);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const value = (key: string) => String(data.get(key) ?? '').trim();
    setBusy(true);
    setError('');
    try {
      if (action.kind === 'archive')
        await archiveProjectSpace(action.project.projectId);
      else {
        const input = {
          name: value('name'),
          slug: value('slug'),
          repoUrl: value('repoUrl'),
          gitProvider: value('gitProvider') as GitProviderKind,
          gitApiBaseUrl: value('gitApiBaseUrl'),
          gitRepoPath: value('gitRepoPath'),
          workspaceMode: value('workspaceMode') as ProjectSpace['workspaceMode'],
          outboundAllowedDomains: [...new Set(value('outboundAllowedDomains').toLowerCase().split(/[,，\s]+/).filter(Boolean))],
          dailyTokenBudget: value('dailyTokenBudget') ? Number(value('dailyTokenBudget')) : null,
          gitTokenEnvRef: value('gitTokenEnvRef'),
          autoCreatePr: data.has('autoCreatePr'),
          description: value('description'),
          defaultBranch: value('defaultBranch') || 'main',
          defaultGateCommand: value('defaultGateCommand'),
          publishPrBranchPrefix: value('publishPrBranchPrefix') || 'aifc/',
          accessPolicy: value('accessPolicy') as ProjectAccessPolicy,
          allowedNodeIds: [
            ...new Set(
              value('allowedNodeIds')
                .split(/[,，\s]+/)
                .filter(Boolean),
            ),
          ],
          requireQaReview: data.has('requireQaReview'),
          allowAutoMerge: data.has('allowAutoMerge'),
          contextDocMd: String(data.get('contextDocMd') ?? ''),
          defaultMcpIds: data.getAll('mcp').map(String),
          defaultSkillIds: data.getAll('skills').map(String),
        };
        if (input.outboundAllowedDomains.some(domain => !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(domain)))
          throw new Error('白名单仅填写域名，请去掉协议、端口和路径');
        if (!input.name || !input.slug || !input.repoUrl)
          throw new Error('名称、slug 和仓库地址不能为空');
        if (/^\w+:\/\/[^/]*@/.test(input.repoUrl))
          throw new Error('仓库地址禁止内嵌凭证');
        const {
          gitProvider,
          gitApiBaseUrl,
          gitRepoPath,
          gitTokenEnvRef,
          autoCreatePr,
        } = input;
        if (
          gitTokenEnvRef &&
          (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(gitTokenEnvRef) ||
            /^(gh[pousr]_|github_pat_|glpat-|[a-f0-9]{32,}$)/i.test(
              gitTokenEnvRef,
            ))
        )
          throw new Error('只允许填写网关批准的环境变量名，禁止明文密钥');
        if (gitApiBaseUrl) {
          if (
            !/^https:\/\//i.test(gitApiBaseUrl) ||
            /[?#\\\s@]/.test(gitApiBaseUrl)
          )
            throw new Error('请填写不带凭证和查询参数的 HTTPS API 根地址');
          const url = new URL(gitApiBaseUrl);
          if (
            url.protocol !== 'https:' ||
            url.username ||
            url.password ||
            url.search ||
            url.hash
          )
            throw new Error('请填写不带凭证和查询参数的 HTTPS API 根地址');
        }
        if (
          gitRepoPath &&
          (!/^[\w.-]+(?:\/[\w.-]+)+$/.test(gitRepoPath) ||
            gitRepoPath
              .split('/')
              .some((part) => part === '.' || part === '..'))
        )
          throw new Error('仓库路径需包含命名空间，例如 org/repo');
        if (
          autoCreatePr &&
          (gitProvider === 'none' ||
            !gitApiBaseUrl ||
            !gitRepoPath ||
            !gitTokenEnvRef)
        )
          throw new Error('自动提单需要提供方、API 根地址、仓库路径和凭证引用');
        if (p) await updateProjectSpace(p.projectId, input);
        else await createProjectSpace(input);
      }
      close(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败');
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) close(false);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto bg-slate-900 text-slate-100 border-slate-700 sm:max-w-2xl">
        <DialogTitle>
          {archive ? '归档' : p ? '编辑' : '创建'}项目空间
        </DialogTitle>
        <DialogDescription className="text-slate-400">
          {archive
            ? '归档「' + p?.name + '」后保留历史 Run，停止新建、拆单与派单。'
            : '新 Run 将继承仓库、门禁、默认资产和共享上下文。'}
        </DialogDescription>
        <form onSubmit={save} className="space-y-4 text-sm">
          {!archive && (
            <div className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  ['name', '项目名称 *'],
                  ['slug', 'Slug *'],
                  ['description', '项目描述'],
                  ['repoUrl', '逻辑仓库地址 *（禁止内嵌凭证）'],
                  ['defaultBranch', '默认分支', 'main'],
                  ['publishPrBranchPrefix', '特性分支前缀', 'aifc/'],
                  ['defaultGateCommand', '默认质检门禁', ''],
                ] as const
              ).map(([key, label, fallback]) => (
                <label
                  key={key}
                  className={
                    ['description', 'repoUrl', 'defaultGateCommand'].includes(
                      key,
                    )
                      ? 'sm:col-span-2'
                      : ''
                  }
                >
                  {label}
                  <input
                    className={field}
                    name={key}
                    required={label.includes('*')}
                    defaultValue={p?.[key] ?? fallback}
                    placeholder={
                      key === 'defaultGateCommand'
                        ? '留空沿用平台门禁'
                        : undefined
                    }
                  />
                </label>
              ))}
              <label>工作区协同模式
                <select name="workspaceMode" className={field} defaultValue={p?.workspaceMode ?? 'hybrid'}>
                  <option value="hybrid">混合双模 (hybrid)</option>
                  <option value="endpoint_mirror">终端临时镜像 (endpoint_mirror)</option>
                  <option value="hosted_mcp">云端源码不落地 (hosted_mcp)</option>
                </select>
              </label>
              <label>单日 Token 预算熔断阈值
                <input type="number" min="1" max={Number.MAX_SAFE_INTEGER} name="dailyTokenBudget" className={field} defaultValue={p?.dailyTokenBudget ?? ''} placeholder="沿用租户预算" />
              </label>
              <label className="sm:col-span-2">出站域名白名单（逗号分隔）
                <input name="outboundAllowedDomains" className={field} defaultValue={p?.outboundAllowedDomains?.join(', ')} placeholder="github.com, registry.npmjs.org" />
              </label>
              <label>
                准入策略
                <select
                  name="accessPolicy"
                  className={field}
                  defaultValue={p?.accessPolicy}
                >
                  {Object.entries(policies).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v} · {k}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                白名单节点 ID
                <input
                  className={field}
                  name="allowedNodeIds"
                  defaultValue={p?.allowedNodeIds.join(', ')}
                  placeholder="多个 ID 用逗号分隔"
                />
              </label>
              <label className="sm:col-span-2 flex items-center gap-2">
                <input
                  type="checkbox"
                  name="allowAutoMerge"
                  defaultChecked={p?.allowAutoMerge}
                />
                允许 Run 开启自动合并
              </label>
              <label className="sm:col-span-2 flex items-center gap-2">
                <input type="checkbox" name="requireQaReview" defaultChecked={p?.requireQaReview} />
                开启异构 QA 专家交叉 Code Review 门禁
              </label>
              <fieldset className="sm:col-span-2 grid gap-3 sm:grid-cols-2 rounded-xl border border-slate-700 p-4">
                <legend className="text-cyan-300 px-2">
                  Git Provider · 自动提 MR/PR
                </legend>
                <label>
                  提供方
                  <select
                    className={field}
                    name="gitProvider"
                    defaultValue={p?.gitProvider ?? 'none'}
                  >
                    {['none', 'github', 'gitlab', 'gitea'].map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                </label>
                <label>
                  HTTPS API 根地址
                  <input
                    className={field}
                    name="gitApiBaseUrl"
                    type="url"
                    defaultValue={p?.gitApiBaseUrl}
                    placeholder="https://api.github.com"
                  />
                </label>
                <label>
                  仓库路径
                  <input
                    className={field}
                    name="gitRepoPath"
                    defaultValue={p?.gitRepoPath}
                    placeholder="org/repo"
                  />
                </label>
                <label>
                  私有仓凭证环境变量引用（严禁明文密钥）
                  <input
                    className={field}
                    name="gitTokenEnvRef"
                    autoComplete="off"
                    defaultValue={p?.gitTokenEnvRef}
                    placeholder="GITHUB_PAT"
                  />
                </label>
                <label className="sm:col-span-2 flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="autoCreatePr"
                    defaultChecked={p?.autoCreatePr}
                  />
                  门禁通过并成功发布分支后自动创建 MR/PR
                </label>
              </fieldset>
              {assets ? (
                <>
                  <AssetChoices
                    name="mcp"
                    title="默认 MCP"
                    items={assets.mcp}
                    selected={p?.defaultMcpIds}
                  />
                  <AssetChoices
                    name="skills"
                    title="默认 Skills"
                    items={assets.skills}
                    selected={p?.defaultSkillIds}
                  />
                </>
              ) : (
                !error && '加载资产中…'
              )}
              <label className="sm:col-span-2">
                项目共享上下文（Markdown）
                <textarea
                  className={field}
                  name="contextDocMd"
                  rows={4}
                  defaultValue={p?.contextDocMd}
                />
              </label>
            </div>
          )}
          {error && (
            <p role="alert" className="text-red-300">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() => close(false)}
            >
              取消
            </Button>
            <Button
              type="submit"
              disabled={busy || (!archive && !assets)}
              className={archive ? 'bg-red-600 text-white' : primary}
            >
              {archive ? '确认归档' : p ? '保存修改' : '创建项目空间'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ProjectsPage() {
  const { hasPermission } = useAuth();
  const write = hasPermission('project:write');
  const remove = hasPermission('project:delete');
  const reason = '当前角色无权执行此操作，请联系项目负责人或组织管理员';
  const { projects, loading, error, reload } = useProjectSpaces();
  const [team, setTeam] = useState<ProjectSpace>();
  const [action, setAction] = useState<Action>();
  return (
    <div className="p-6 space-y-6 text-slate-200">
      <header className="flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <h1 className="text-xl font-semibold">项目空间</h1>
          <p className="mt-1 text-sm text-slate-400">
            管理共享仓库、执行规范与终端准入权限
          </p>
        </div>
        <Button variant="ghost" onClick={reload}>
          <RefreshCw />
          刷新
        </Button>
        <Button
          className={primary}
          disabled={!write} title={!write ? reason : undefined}
          onClick={() => setAction({ kind: 'create' })}
        >
          <Plus />
          新建项目空间
        </Button>
      </header>
      {(!write || !remove) && <p className="text-sm text-amber-300">RBAC · 当前角色缺少 { [!write && 'project:write（创建、编辑）', !remove && 'project:delete（归档）'].filter(Boolean).join('、') } 权限</p>}
      {error ? (
        <p role="alert" className="text-red-300">
          {error}
        </p>
      ) : loading ? (
        '正在加载项目空间…'
      ) : (
        !projects.length && (
          <p className="rounded-xl border border-dashed border-slate-700 p-12 text-center text-slate-400">
            当前租户暂无项目空间。创建空间后即可发起协作。
          </p>
        )
      )}
      <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
        {projects.map((p) => (
          <article
            key={p.projectId}
            className="flex flex-col gap-4 min-w-0 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-sm break-words"
          >
            <header className="flex items-center gap-3">
              <FolderGit2 className="text-cyan-300 shrink-0" />
              <div className="min-w-0 mr-auto">
                <h2 className="font-medium text-base text-white">{p.name}</h2>
                <code className="text-xs text-slate-400">{p.slug}</code>
              </div>
              <span
                className="rounded-md bg-cyan-400/10 text-cyan-300 px-2 py-1 text-xs"
                title={policies[p.accessPolicy]}
              >
                {p.accessPolicy}
              </span>
            </header>
            {p.description && <p className="text-slate-400">{p.description}</p>}
            <div className="rounded-lg bg-slate-950/60 p-3 font-mono text-xs break-all">
              {p.repoUrl}
              <div className="flex gap-2 items-center text-cyan-300 mt-2">
                <GitBranch size={14} />
                {p.defaultBranch} · 前缀 {p.publishPrBranchPrefix}
              </div>
            </div>
            <p>
              质检门禁　<code>{p.defaultGateCommand || '平台默认'}</code>
            </p>
            <p className="text-slate-400">
              MCP {p.defaultMcpIds.length}　Skills {p.defaultSkillIds.length}　
              {p.requireQaReview && (
                <span className="mr-2 rounded bg-violet-400/15 px-2 py-1 text-xs text-violet-300">QA 交叉评审</span>
              )}
              {p.allowAutoMerge ? '允许' : '禁止'}自动合并
            </p>
            <Button
              className="bg-slate-800 text-cyan-300 hover:bg-slate-700"
              onClick={() => setTeam(p)}
            >
              Agent Team 编队与花名册
            </Button>
            <footer className="flex flex-wrap items-center mt-auto pt-4 border-t border-slate-800">
              {p.status === 'archived' ? (
                <span>已归档</span>
              ) : (
                <>
                  <Button
                    asChild
                    className="mr-auto bg-cyan-400/10 text-cyan-300 hover:bg-cyan-400/20"
                  >
                    <Link
                      to={
                        '/workspace?create=1&projectId=' +
                        encodeURIComponent(p.projectId)
                      }
                    >
                      <Play />
                      发起无人化协作 Run
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={!write} title={!write ? reason : undefined}
                    onClick={() => setAction({ kind: 'edit', project: p })}
                  >
                    <Pencil />
                    编辑
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={!remove} title={!remove ? reason : undefined}
                    onClick={() => setAction({ kind: 'archive', project: p })}
                  >
                    <Archive />
                    归档
                  </Button>
                </>
              )}
            </footer>
          </article>
        ))}
      </div>
      {team && (
        <ProjectRoster project={team} close={() => setTeam(undefined)} />
      )}
      {action && (
        <ProjectDialog
          action={action}
          close={(saved) => {
            setAction(undefined);
            if (saved) reload();
          }}
        />
      )}
    </div>
  );
}

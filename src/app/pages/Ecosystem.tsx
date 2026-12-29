import { useSearchParams } from 'react-router';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { toast } from 'sonner';
import {
  Search,
  Plus,
  Puzzle,
  Server,
  RefreshCw,
  Shield,
  Copy,
  Check,
  ChevronDown,
  ChevronRight,
  AlertCircle,
  BookOpen,
  Code2,
  Trash2,
  X,
  Tag,
  KeyRound,
  Power,
  PowerOff,
  Edit3,
  Globe,
  Users,
  Building2,
  Terminal,
} from 'lucide-react';
import {
  createMcpAsset,
  createSkillAsset,
  deleteMcpAsset,
  deleteSkillAsset,
  listMcpAssets,
  listSkillAssets,
  updateMcpAsset,
  updateSkillAsset,
  type AssetStatus,
  type AssetVisibility,
  type CreateMcpAssetInput,
  type CreateSkillAssetInput,
  type McpAsset,
  type McpTransportType,
  type SkillAsset,
} from '../api/assets';
import { ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';

type AssetTabId = 'skills' | 'mcp';

const VISIBILITY_LABELS: Record<
  AssetVisibility,
  { label: string; badgeClass: string; Icon: typeof Building2 }
> = {
  tenant: {
    label: '租户私有 (tenant)',
    badgeClass: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
    Icon: Building2,
  },
  team: {
    label: '团队共享 (team)',
    badgeClass: 'bg-violet-500/10 text-violet-300 border-violet-500/25',
    Icon: Users,
  },
  public: {
    label: '全局公开 (public)',
    badgeClass: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/25',
    Icon: Globe,
  },
};

function parseCommaList(raw: string): string[] {
  return raw
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseArgsList(raw: string): string[] {
  return raw
    .split(/\s+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function formatErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    return `[${err.code}] ${err.message}`;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

// ─────────────── Skill Asset Card ───────────────
function SkillAssetCard({
  skill,
  busy,
  onToggleStatus,
  onEdit,
  onHardDelete,
  onSelectTag,
}: {
  skill: SkillAsset;
  busy: boolean;
  onToggleStatus: (skill: SkillAsset) => void;
  onEdit: (skill: SkillAsset) => void;
  onHardDelete: (skill: SkillAsset) => void;
  onSelectTag: (tag: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const vis = VISIBILITY_LABELS[skill.visibility] ?? VISIBILITY_LABELS.tenant;
  const VisIcon = vis.Icon;

  const handleCopyContent = () => {
    void navigator.clipboard.writeText(skill.contentMd);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="bg-[#0a1020]/90 border border-slate-800/70 rounded-2xl p-5 hover:border-cyan-500/30 transition-colors flex flex-col justify-between space-y-3">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/25 text-cyan-400 flex items-center justify-center flex-shrink-0">
              <BookOpen size={17} />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium text-white truncate flex items-center gap-2">
                <span>
                  {skill.namespace}/{skill.name}
                </span>
                <span className="text-[10px] font-mono text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                  v{skill.version}
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full border flex items-center gap-1 ${vis.badgeClass}`}
                >
                  <VisIcon size={10} />
                  {vis.label}
                </span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full border ${
                    skill.status === 'active'
                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  {skill.status === 'active' ? '活跃 (active)' : '已停用 (deprecated)'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 flex-shrink-0">
            <button
              type="button"
              disabled={busy}
              onClick={() => onEdit(skill)}
              className="p-1.5 rounded-lg bg-slate-800/70 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/50 disabled:opacity-50"
              title="编辑 Skill 资产"
            >
              <Edit3 size={13} />
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onToggleStatus(skill)}
              className={`p-1.5 rounded-lg border disabled:opacity-50 ${
                skill.status === 'active'
                  ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border-amber-500/25'
                  : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border-emerald-500/25'
              }`}
              title={
                skill.status === 'active'
                  ? '停用该资产 (标记 deprecated)'
                  : '重新启用该资产 (标记 active)'
              }
            >
              {skill.status === 'active' ? (
                <PowerOff size={13} />
              ) : (
                <Power size={13} />
              )}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onHardDelete(skill)}
              className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/25 disabled:opacity-50"
              title="永久删除该资产"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          {skill.description || '暂无资产描述'}
        </p>

        {skill.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {skill.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectTag(tag)}
                className="text-[10px] px-2 py-0.5 rounded-full bg-slate-900 hover:bg-cyan-500/10 text-slate-300 hover:text-cyan-300 border border-slate-800 hover:border-cyan-500/30 flex items-center gap-1 transition-colors"
              >
                <Tag size={9} />
                {tag}
              </button>
            ))}
          </div>
        )}

        <div className="border-t border-slate-800/60 pt-2.5">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="text-[11px] text-cyan-300 hover:text-cyan-200 flex items-center gap-1"
            >
              {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              查看 SKILL.md 指令正文 ({skill.contentMd.length} chars)
            </button>
            <button
              type="button"
              onClick={handleCopyContent}
              className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1"
            >
              {copied ? (
                <>
                  <Check size={12} className="text-emerald-400" /> 已复制
                </>
              ) : (
                <>
                  <Copy size={12} /> 复制正文
                </>
              )}
            </button>
          </div>

          {expanded && (
            <pre className="mt-2 bg-[#050914] border border-slate-800/80 rounded-xl p-3 text-[11px] text-slate-300 font-mono whitespace-pre-wrap max-h-56 overflow-y-auto">
              {skill.contentMd}
            </pre>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono pt-1 border-t border-slate-800/40">
        <span className="truncate" title={skill.id}>
          ID: {skill.id}
        </span>
        <span>挂载路径: .aifc-runtime/skills/{skill.name}/SKILL.md</span>
      </div>
    </div>
  );
}

// ─────────────── MCP Asset Card ───────────────
function McpAssetCard({
  asset,
  busy,
  onToggleStatus,
  onEdit,
  onHardDelete,
  onSelectTag,
}: {
  asset: McpAsset;
  busy: boolean;
  onToggleStatus: (asset: McpAsset) => void;
  onEdit: (asset: McpAsset) => void;
  onHardDelete: (asset: McpAsset) => void;
  onSelectTag: (tag: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const vis = VISIBILITY_LABELS[asset.visibility] ?? VISIBILITY_LABELS.tenant;
  const VisIcon = vis.Icon;

  const endpointDisplay =
    asset.transport === 'stdio'
      ? [asset.command, ...(asset.args ?? [])].filter(Boolean).join(' ')
      : asset.url || '';

  const handleCopyEndpoint = () => {
    if (!endpointDisplay) return;
    void navigator.clipboard.writeText(endpointDisplay);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="bg-[#0a1020]/90 border border-slate-800/70 rounded-2xl p-5 hover:border-violet-500/30 transition-colors flex flex-col justify-between space-y-3">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/25 text-violet-400 flex items-center justify-center flex-shrink-0">
              <Server size={17} />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium text-white truncate flex items-center gap-2">
                <span>
                  {asset.namespace}/{asset.name}
                </span>
                <span className="text-[10px] font-mono text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                  v{asset.version}
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-300 border border-violet-500/30 font-mono uppercase">
                  {asset.transport}
                </span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full border flex items-center gap-1 ${vis.badgeClass}`}
                >
                  <VisIcon size={10} />
                  {vis.label}
                </span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full border ${
                    asset.status === 'active'
                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  {asset.status === 'active' ? '活跃 (active)' : '已停用 (deprecated)'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 flex-shrink-0">
            <button
              type="button"
              disabled={busy}
              onClick={() => onEdit(asset)}
              className="p-1.5 rounded-lg bg-slate-800/70 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/50 disabled:opacity-50"
              title="编辑 MCP 资产"
            >
              <Edit3 size={13} />
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onToggleStatus(asset)}
              className={`p-1.5 rounded-lg border disabled:opacity-50 ${
                asset.status === 'active'
                  ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border-amber-500/25'
                  : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border-emerald-500/25'
              }`}
              title={
                asset.status === 'active'
                  ? '停用该资产 (标记 deprecated)'
                  : '重新启用该资产 (标记 active)'
              }
            >
              {asset.status === 'active' ? (
                <PowerOff size={13} />
              ) : (
                <Power size={13} />
              )}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onHardDelete(asset)}
              className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/25 disabled:opacity-50"
              title="永久删除该资产"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          {asset.description || '暂无资产描述'}
        </p>

        {/* Command or URL box */}
        <div className="flex items-center gap-2 bg-[#060b18] rounded-xl px-3 py-2 border border-slate-800/70">
          <Terminal size={12} className="text-violet-400 flex-shrink-0" />
          <code className="flex-1 text-[11px] text-slate-200 font-mono truncate">
            {endpointDisplay || '(未配置启动命令或 URL)'}
          </code>
          {endpointDisplay && (
            <button
              type="button"
              onClick={handleCopyEndpoint}
              className="text-slate-400 hover:text-white flex-shrink-0"
              title="复制命令/URL"
            >
              {copied ? (
                <Check size={13} className="text-emerald-400" />
              ) : (
                <Copy size={13} />
              )}
            </button>
          )}
        </div>

        {/* Secret Env Refs */}
        <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
          <span className="text-slate-500 flex items-center gap-1">
            <KeyRound size={11} className="text-amber-400" />
            密钥引用 (envRefs):
          </span>
          {asset.envRefs.length === 0 ? (
            <span className="text-slate-600">无需外部环境变量</span>
          ) : (
            asset.envRefs.map((refName) => (
              <span
                key={refName}
                className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/25 font-mono text-[10px]"
              >
                ${refName}
              </span>
            ))
          )}
        </div>

        {asset.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {asset.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectTag(tag)}
                className="text-[10px] px-2 py-0.5 rounded-full bg-slate-900 hover:bg-violet-500/10 text-slate-300 hover:text-violet-300 border border-slate-800 hover:border-violet-500/30 flex items-center gap-1 transition-colors"
              >
                <Tag size={9} />
                {tag}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono pt-1 border-t border-slate-800/40">
        <span className="truncate" title={asset.id}>
          ID: {asset.id}
        </span>
        <span>挂载配置: .aifc-runtime/mcp-servers.json</span>
      </div>
    </div>
  );
}

// ─────────────── Create / Edit MCP Asset Modal ───────────────
function McpAssetFormModal({
  initial,
  onClose,
  onSaved,
}: {
  initial?: McpAsset | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const isEdit = Boolean(initial);
  const [namespace, setNamespace] = useState(initial?.namespace ?? 'enterprise');
  const [name, setName] = useState(initial?.name ?? '');
  const [version, setVersion] = useState(initial?.version ?? '1.0.0');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [transport, setTransport] = useState<McpTransportType>(
    initial?.transport ?? 'stdio',
  );
  const [command, setCommand] = useState(initial?.command ?? 'npx');
  const [argsText, setArgsText] = useState((initial?.args ?? []).join(' '));
  const [url, setUrl] = useState(initial?.url ?? '');
  const [envRefsText, setEnvRefsText] = useState(
    (initial?.envRefs ?? []).join(', '),
  );
  const [visibility, setVisibility] = useState<AssetVisibility>(
    initial?.visibility ?? 'tenant',
  );
  const [tagsText, setTagsText] = useState((initial?.tags ?? []).join(', '));
  const [status, setStatus] = useState<AssetStatus>(initial?.status ?? 'active');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namespace.trim() || !name.trim()) {
      setFormError('请填写命名空间 (namespace) 与资产名称 (name)');
      return;
    }
    if (transport === 'stdio' && !command.trim()) {
      setFormError('stdio 传输模式下必须填写可执行命令 (command)');
      return;
    }
    if ((transport === 'sse' || transport === 'http') && !url.trim()) {
      setFormError(`${transport.toUpperCase()} 传输模式下必须填写服务端 URL`);
      return;
    }

    const payload: CreateMcpAssetInput = {
      namespace: namespace.trim(),
      name: name.trim(),
      version: version.trim() || '1.0.0',
      description: description.trim(),
      transport,
      command: transport === 'stdio' ? command.trim() : undefined,
      args: transport === 'stdio' ? parseArgsList(argsText) : undefined,
      url: transport !== 'stdio' ? url.trim() : undefined,
      envRefs: parseCommaList(envRefsText),
      visibility,
      tags: parseCommaList(tagsText),
      status,
    };

    try {
      setSubmitting(true);
      setFormError(null);
      if (isEdit && initial) {
        await updateMcpAsset(initial.id, payload);
        toast.success(`已更新 MCP 资产 ${payload.namespace}/${payload.name}`);
      } else {
        await createMcpAsset(payload);
        toast.success(`已发布企业级 MCP 资产 ${payload.namespace}/${payload.name}`);
      }
      await onSaved();
      onClose();
    } catch (err) {
      const msg = formatErrorMessage(err, '保存 MCP 资产失败');
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#0a1020] border border-slate-700/60 rounded-2xl w-full max-w-xl p-6 shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-white font-medium text-sm">
            <Server size={16} className="text-violet-400" />
            {isEdit ? '编辑企业级 MCP 工具资产' : '注册/发布企业级 MCP 工具资产'}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-500 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        {formError && (
          <div className="mb-4 rounded-xl bg-red-500/15 border border-red-500/35 px-3.5 py-2.5 text-xs text-red-200 flex items-start gap-2">
            <AlertCircle size={14} className="text-red-400 flex-shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-slate-400 mb-1 block">Namespace *</label>
              <input
                value={namespace}
                onChange={(e) => setNamespace(e.target.value)}
                placeholder="enterprise"
                className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono outline-none focus:border-violet-500/50"
              />
            </div>
            <div>
              <label className="text-slate-400 mb-1 block">资产名称 (name) *</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="postgres-readonly"
                className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono outline-none focus:border-violet-500/50"
              />
            </div>
            <div>
              <label className="text-slate-400 mb-1 block">SemVer 版本 *</label>
              <input
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="1.0.0"
                className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono outline-none focus:border-violet-500/50"
              />
            </div>
          </div>

          <div>
            <label className="text-slate-400 mb-1 block">资产用途描述</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="只读查询企业数据仓库 Schema 与诊断慢查询"
              className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 outline-none focus:border-violet-500/50"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-slate-400 mb-1 block">传输协议 (transport)</label>
              <select
                value={transport}
                onChange={(e) => setTransport(e.target.value as McpTransportType)}
                className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 outline-none focus:border-violet-500/50"
              >
                <option value="stdio">stdio (本地子进程)</option>
                <option value="sse">sse (Server-Sent Events)</option>
                <option value="http">http (Streamable HTTP)</option>
              </select>
            </div>
            <div>
              <label className="text-slate-400 mb-1 block">可见性范围 (visibility)</label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as AssetVisibility)}
                className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 outline-none focus:border-violet-500/50"
              >
                <option value="tenant">tenant (租户内可见)</option>
                <option value="team">team (团队共享)</option>
                <option value="public">public (全局公开)</option>
              </select>
            </div>
            <div>
              <label className="text-slate-400 mb-1 block">资产状态 (status)</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AssetStatus)}
                className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 outline-none focus:border-violet-500/50"
              >
                <option value="active">active (活跃可挂载)</option>
                <option value="deprecated">deprecated (停用归档)</option>
              </select>
            </div>
          </div>

          {transport === 'stdio' ? (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-slate-400 mb-1 block">启动命令 (command) *</label>
                <input
                  value={command}
                  onChange={(e) => setCommand(e.target.value)}
                  placeholder="npx"
                  className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono outline-none focus:border-violet-500/50"
                />
              </div>
              <div className="col-span-2">
                <label className="text-slate-400 mb-1 block">
                  命令参数 (args，以空格分隔)
                </label>
                <input
                  value={argsText}
                  onChange={(e) => setArgsText(e.target.value)}
                  placeholder="-y @modelcontextprotocol/server-postgres"
                  className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono outline-none focus:border-violet-500/50"
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="text-slate-400 mb-1 block">
                远程端点 URL ({transport.toUpperCase()}) *
              </label>
              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://mcp.internal.example.com/sse"
                className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono outline-none focus:border-violet-500/50"
              />
            </div>
          )}

          <div>
            <label className="text-slate-400 mb-1 flex items-center justify-between">
              <span>密钥环境变量名引用 (envRefs，逗号分隔)</span>
              <span className="text-[10px] text-amber-300">
                仅允许变量名如 GITHUB_TOKEN，严禁填入 KEY=VALUE 明文密钥
              </span>
            </label>
            <input
              value={envRefsText}
              onChange={(e) => setEnvRefsText(e.target.value)}
              placeholder="PG_READONLY_URL, GITHUB_TOKEN"
              className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono outline-none focus:border-violet-500/50"
            />
          </div>

          <div>
            <label className="text-slate-400 mb-1 block">
              分类标签 (tags，逗号分隔)
            </label>
            <input
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="database, postgres, readonly"
              className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono outline-none focus:border-violet-500/50"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800/70 text-slate-300 hover:text-white"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-violet-500 hover:bg-violet-400 text-slate-950 font-medium disabled:opacity-50"
            >
              {submitting ? '提交中...' : isEdit ? '保存变更' : '立即发布 MCP 资产'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─────────────── Create / Edit Skill Asset Modal ───────────────
function SkillAssetFormModal({
  initial,
  onClose,
  onSaved,
}: {
  initial?: SkillAsset | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const isEdit = Boolean(initial);
  const [namespace, setNamespace] = useState(initial?.namespace ?? 'enterprise');
  const [name, setName] = useState(initial?.name ?? '');
  const [version, setVersion] = useState(initial?.version ?? '1.0.0');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [contentMd, setContentMd] = useState(
    initial?.contentMd ??
      '# Skill Specification\n\n## Goal\n描述执行节点在按单挂载本技能时遵循的工程规范与检查步骤。\n',
  );
  const [visibility, setVisibility] = useState<AssetVisibility>(
    initial?.visibility ?? 'tenant',
  );
  const [tagsText, setTagsText] = useState((initial?.tags ?? []).join(', '));
  const [status, setStatus] = useState<AssetStatus>(initial?.status ?? 'active');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namespace.trim() || !name.trim()) {
      setFormError('请填写命名空间 (namespace) 与技能名称 (name)');
      return;
    }
    if (!contentMd.trim()) {
      setFormError('请填写 Markdown 技能指令正文 (contentMd)');
      return;
    }

    const payload: CreateSkillAssetInput = {
      namespace: namespace.trim(),
      name: name.trim(),
      version: version.trim() || '1.0.0',
      description: description.trim(),
      contentMd,
      visibility,
      tags: parseCommaList(tagsText),
      status,
    };

    try {
      setSubmitting(true);
      setFormError(null);
      if (isEdit && initial) {
        await updateSkillAsset(initial.id, payload);
        toast.success(`已更新 Skill 资产 ${payload.namespace}/${payload.name}`);
      } else {
        await createSkillAsset(payload);
        toast.success(`已发布企业级 Skill 资产 ${payload.namespace}/${payload.name}`);
      }
      await onSaved();
      onClose();
    } catch (err) {
      const msg = formatErrorMessage(err, '保存 Skill 资产失败');
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#0a1020] border border-slate-700/60 rounded-2xl w-full max-w-xl p-6 shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-white font-medium text-sm">
            <BookOpen size={16} className="text-cyan-400" />
            {isEdit ? '编辑企业级 Skill 技能资产' : '注册/发布企业级 Skill 技能资产'}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-500 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        {formError && (
          <div className="mb-4 rounded-xl bg-red-500/15 border border-red-500/35 px-3.5 py-2.5 text-xs text-red-200 flex items-start gap-2">
            <AlertCircle size={14} className="text-red-400 flex-shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-slate-400 mb-1 block">Namespace *</label>
              <input
                value={namespace}
                onChange={(e) => setNamespace(e.target.value)}
                placeholder="enterprise"
                className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono outline-none focus:border-cyan-500/50"
              />
            </div>
            <div>
              <label className="text-slate-400 mb-1 block">技能名称 (name) *</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="clean-architecture-review"
                className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono outline-none focus:border-cyan-500/50"
              />
            </div>
            <div>
              <label className="text-slate-400 mb-1 block">SemVer 版本 *</label>
              <input
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="1.0.0"
                className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono outline-none focus:border-cyan-500/50"
              />
            </div>
          </div>

          <div>
            <label className="text-slate-400 mb-1 block">技能摘要描述</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="强制校验分层边界、依赖反转与无静默吞错规范"
              className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 outline-none focus:border-cyan-500/50"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-slate-400 mb-1 block">可见性范围 (visibility)</label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as AssetVisibility)}
                className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 outline-none focus:border-cyan-500/50"
              >
                <option value="tenant">tenant (租户内可见)</option>
                <option value="team">team (团队共享)</option>
                <option value="public">public (全局公开)</option>
              </select>
            </div>
            <div>
              <label className="text-slate-400 mb-1 block">资产状态 (status)</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AssetStatus)}
                className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 outline-none focus:border-cyan-500/50"
              >
                <option value="active">active (活跃可挂载)</option>
                <option value="deprecated">deprecated (停用归档)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-slate-400 mb-1 block">
              分类标签 (tags，逗号分隔)
            </label>
            <input
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="architecture, review, typescript"
              className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono outline-none focus:border-cyan-500/50"
            />
          </div>

          <div>
            <label className="text-slate-400 mb-1 flex items-center justify-between">
              <span>SKILL.md 指令正文 (Markdown) *</span>
              <span className="text-[10px] text-cyan-400 font-mono">
                派单时落盘至 &lt;worktree&gt;/.aifc-runtime/skills/&lt;name&gt;/SKILL.md
              </span>
            </label>
            <textarea
              value={contentMd}
              onChange={(e) => setContentMd(e.target.value)}
              rows={8}
              className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono outline-none focus:border-cyan-500/50"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800/70 text-slate-300 hover:text-white"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-medium disabled:opacity-50"
            >
              {submitting ? '提交中...' : isEdit ? '保存变更' : '立即发布 Skill 资产'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─────────────── Main Enterprise Asset Store Page ───────────────
export function Ecosystem() {
  const { tenantId } = useAuth();
  const [activeTab, setActiveTab] = useState<AssetTabId>('skills');
  const [skills, setSkills] = useState<SkillAsset[]>([]);
  const [mcpAssets, setMcpAssets] = useState<McpAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyAssetId, setBusyAssetId] = useState<string | null>(null);

  // Filters
  const [params] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(params.get('skill') ?? '');
  const [selectedTag, setSelectedTag] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<AssetVisibility | 'all'>(
    'all',
  );
  const [statusFilter, setStatusFilter] = useState<AssetStatus | 'all'>('all');

  // Modals
  const [skillModalState, setSkillModalState] = useState<{
    open: boolean;
    editing: SkillAsset | null;
  }>({ open: false, editing: null });
  const [mcpModalState, setMcpModalState] = useState<{
    open: boolean;
    editing: McpAsset | null;
  }>({ open: false, editing: null });

  const loadAssets = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [skillRes, mcpRes] = await Promise.all([
        listSkillAssets({
          visibility: visibilityFilter === 'all' ? undefined : visibilityFilter,
          status: statusFilter === 'all' ? undefined : statusFilter,
          tag: selectedTag.trim() || undefined,
          search: searchQuery.trim() || undefined,
        }),
        listMcpAssets({
          visibility: visibilityFilter === 'all' ? undefined : visibilityFilter,
          status: statusFilter === 'all' ? undefined : statusFilter,
          tag: selectedTag.trim() || undefined,
          search: searchQuery.trim() || undefined,
        }),
      ]);
      setSkills(skillRes.items);
      setMcpAssets(mcpRes.items);
    } catch (err) {
      const msg = formatErrorMessage(
        err,
        '无法从网关加载企业级 MCP / Skills 资产 (/api/assets/*)',
      );
      setError(msg);
      toast.error(`资产中心请求失败: ${msg}`);
    } finally {
      setLoading(false);
    }
  }, [visibilityFilter, statusFilter, selectedTag, searchQuery]);

  useEffect(() => {
    void loadAssets();
  }, [loadAssets, tenantId]);

  const availableTags = useMemo(() => {
    const source = activeTab === 'skills' ? skills : mcpAssets;
    const set = new Set<string>();
    for (const item of source) {
      for (const t of item.tags ?? []) {
        if (t.trim()) set.add(t.trim());
      }
    }
    return Array.from(set).sort();
  }, [activeTab, skills, mcpAssets]);

  const activeSkillsCount = useMemo(
    () => skills.filter((s) => s.status === 'active').length,
    [skills],
  );
  const activeMcpCount = useMemo(
    () => mcpAssets.filter((m) => m.status === 'active').length,
    [mcpAssets],
  );

  const handleToggleSkillStatus = async (skill: SkillAsset) => {
    const nextStatus: AssetStatus =
      skill.status === 'active' ? 'deprecated' : 'active';
    try {
      setBusyAssetId(skill.id);
      setError(null);
      await updateSkillAsset(skill.id, { status: nextStatus });
      toast.success(
        nextStatus === 'active'
          ? `已重新启用 Skill ${skill.namespace}/${skill.name}`
          : `已停用 Skill ${skill.namespace}/${skill.name} (deprecated)`,
      );
      await loadAssets();
    } catch (err) {
      const msg = formatErrorMessage(err, '更新 Skill 状态失败');
      setError(msg);
      toast.error(msg);
    } finally {
      setBusyAssetId(null);
    }
  };

  const handleHardDeleteSkill = async (skill: SkillAsset) => {
    try {
      setBusyAssetId(skill.id);
      setError(null);
      await deleteSkillAsset(skill.id, { hard: true });
      toast.success(`已删除 Skill 资产 ${skill.namespace}/${skill.name}`);
      await loadAssets();
    } catch (err) {
      const msg = formatErrorMessage(err, '删除 Skill 资产失败');
      setError(msg);
      toast.error(msg);
    } finally {
      setBusyAssetId(null);
    }
  };

  const handleToggleMcpStatus = async (asset: McpAsset) => {
    const nextStatus: AssetStatus =
      asset.status === 'active' ? 'deprecated' : 'active';
    try {
      setBusyAssetId(asset.id);
      setError(null);
      await updateMcpAsset(asset.id, { status: nextStatus });
      toast.success(
        nextStatus === 'active'
          ? `已重新启用 MCP 资产 ${asset.namespace}/${asset.name}`
          : `已停用 MCP 资产 ${asset.namespace}/${asset.name} (deprecated)`,
      );
      await loadAssets();
    } catch (err) {
      const msg = formatErrorMessage(err, '更新 MCP 资产状态失败');
      setError(msg);
      toast.error(msg);
    } finally {
      setBusyAssetId(null);
    }
  };

  const handleHardDeleteMcp = async (asset: McpAsset) => {
    try {
      setBusyAssetId(asset.id);
      setError(null);
      await deleteMcpAsset(asset.id, { hard: true });
      toast.success(`已删除 MCP 资产 ${asset.namespace}/${asset.name}`);
      await loadAssets();
    } catch (err) {
      const msg = formatErrorMessage(err, '删除 MCP 资产失败');
      setError(msg);
      toast.error(msg);
    } finally {
      setBusyAssetId(null);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl text-white font-semibold flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 border border-cyan-500/25 flex items-center justify-center">
              <Puzzle size={17} className="text-cyan-400" />
            </div>
            企业级 MCP &amp; Skills 资产注册中心
          </h1>
          <p className="text-xs text-slate-400 mt-1.5">
            持久化托管多租户 MCP Server 与 Markdown 原生 Skill 资产，支持协作工作台按单零残留动态挂载（当前租户:{' '}
            <code className="text-cyan-300 font-mono">{tenantId}</code>）
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => void loadAssets()}
            disabled={loading}
            className="px-3 py-2 rounded-xl bg-slate-800/70 hover:bg-slate-800 text-slate-200 border border-slate-700/50 text-xs flex items-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            刷新资产
          </button>
          <button
            type="button"
            onClick={() => setSkillModalState({ open: true, editing: null })}
            className="px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-xs flex items-center gap-1.5"
          >
            <Plus size={14} /> 发布 Skill 资产
          </button>
          <button
            type="button"
            onClick={() => setMcpModalState({ open: true, editing: null })}
            className="px-3.5 py-2 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 text-violet-300 border border-violet-500/30 text-xs flex items-center gap-1.5"
          >
            <Plus size={14} /> 发布 MCP 资产
          </button>
        </div>
      </div>

      {/* Explicit Gateway Error State with Retry (Never falls back to static Mock) */}
      {error && (
        <div className="rounded-2xl border border-red-500/35 bg-red-500/10 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-red-200">
            <AlertCircle size={18} className="text-red-400 flex-shrink-0" />
            <div>
              <div className="font-medium text-red-100">网关资产中心请求失败</div>
              <div className="text-red-300 mt-0.5">{error}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadAssets()}
            className="px-3 py-1.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-100 border border-red-500/30 text-xs flex items-center gap-1.5 flex-shrink-0"
          >
            <RefreshCw size={12} /> 重试
          </button>
        </div>
      )}

      {/* Real-time Asset Metrics & Security Guarantee Banner */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5">
        <div className="bg-[#0a1020]/80 border border-slate-800/60 rounded-2xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center text-cyan-400">
            <BookOpen size={18} />
          </div>
          <div>
            <div className="text-lg font-mono text-white">
              {activeSkillsCount}{' '}
              <span className="text-xs text-slate-500">/ {skills.length}</span>
            </div>
            <div className="text-[11px] text-slate-400">活跃 Skills 技能资产</div>
          </div>
        </div>

        <div className="bg-[#0a1020]/80 border border-slate-800/60 rounded-2xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/25 flex items-center justify-center text-violet-400">
            <Server size={18} />
          </div>
          <div>
            <div className="text-lg font-mono text-white">
              {activeMcpCount}{' '}
              <span className="text-xs text-slate-500">/ {mcpAssets.length}</span>
            </div>
            <div className="text-[11px] text-slate-400">活跃 MCP 工具资产</div>
          </div>
        </div>

        <div className="bg-[#0a1020]/80 border border-slate-800/60 rounded-2xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
            <Code2 size={18} />
          </div>
          <div>
            <div className="text-sm font-mono text-emerald-300">.aifc-runtime/</div>
            <div className="text-[11px] text-slate-400">
              按单隔离挂载 · 随 Worktree 销毁零残留
            </div>
          </div>
        </div>

        <div className="bg-[#0a1020]/80 border border-slate-800/60 rounded-2xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-400">
            <Shield size={18} />
          </div>
          <div>
            <div className="text-sm font-mono text-amber-300">envRefs Only</div>
            <div className="text-[11px] text-slate-400">
              仅存密钥引用名 · 网关强拦截明文密钥
            </div>
          </div>
        </div>
      </div>

      {/* Tabs + Filters Toolbar */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1 bg-[#0a1020] p-1 rounded-xl border border-slate-800/60">
            <button
              type="button"
              onClick={() => setActiveTab('skills')}
              className={`px-4 py-2 rounded-lg text-xs font-medium flex items-center gap-2 transition-colors ${
                activeTab === 'skills'
                  ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <BookOpen size={14} />
              Skills 技能资产
              <span className="px-1.5 py-0.5 rounded-full bg-slate-900 text-[10px] font-mono">
                {skills.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('mcp')}
              className={`px-4 py-2 rounded-lg text-xs font-medium flex items-center gap-2 transition-colors ${
                activeTab === 'mcp'
                  ? 'bg-violet-500/15 text-violet-300 border border-violet-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Server size={14} />
              MCP 工具资产
              <span className="px-1.5 py-0.5 rounded-full bg-slate-900 text-[10px] font-mono">
                {mcpAssets.length}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={visibilityFilter}
              onChange={(e) =>
                setVisibilityFilter(e.target.value as AssetVisibility | 'all')
              }
              className="bg-[#0a1020] border border-slate-800/70 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none"
            >
              <option value="all">全部可见性</option>
              <option value="tenant">租户私有 (tenant)</option>
              <option value="team">团队共享 (team)</option>
              <option value="public">全局公开 (public)</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as AssetStatus | 'all')
              }
              className="bg-[#0a1020] border border-slate-800/70 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none"
            >
              <option value="all">全部状态</option>
              <option value="active">仅活跃 (active)</option>
              <option value="deprecated">已停用 (deprecated)</option>
            </select>
          </div>
        </div>

        {/* Search & Tag Filter Bar */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex-1 min-w-[240px] relative">
            <Search
              size={14}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                activeTab === 'skills'
                  ? '按名称、命名空间或描述搜索 Skill 技能资产...'
                  : '按名称、命名空间或描述搜索 MCP 工具资产...'
              }
              className="w-full bg-[#0a1020] border border-slate-800/70 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-100 placeholder:text-slate-600 outline-none focus:border-cyan-500/40"
            />
          </div>

          <div className="relative min-w-[180px]">
            <Tag
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
              placeholder="按标签 tag 精确筛选..."
              className="w-full bg-[#0a1020] border border-slate-800/70 rounded-xl pl-8 pr-7 py-2 text-xs text-slate-100 placeholder:text-slate-600 font-mono outline-none focus:border-cyan-500/40"
            />
            {selectedTag && (
              <button
                type="button"
                onClick={() => setSelectedTag('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                title="清除标签筛选"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {availableTags.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-slate-500">快捷标签:</span>
            {availableTags.map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(active ? '' : tag)}
                  className={`text-[10px] px-2.5 py-0.5 rounded-full border transition-colors font-mono ${
                    active
                      ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/40'
                      : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  #{tag}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Asset List Content */}
      {loading && skills.length === 0 && mcpAssets.length === 0 ? (
        <div className="text-center py-16 text-slate-400 text-sm">
          正在从网关读取企业级持久化资产注册表...
        </div>
      ) : activeTab === 'skills' ? (
        skills.length === 0 ? (
          <div className="bg-[#0a1020]/60 border border-slate-800/60 rounded-2xl py-14 px-6 text-center space-y-3">
            <BookOpen size={32} className="text-slate-600 mx-auto" />
            <div className="text-sm text-slate-300">
              当前筛选条件下暂无已注册的 Skill 技能资产
            </div>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              点击右上角「发布 Skill 资产」创建 Markdown 原生工程技能，即可在多智能体协作工作台按单动态挂载。
            </p>
            <button
              type="button"
              onClick={() => setSkillModalState({ open: true, editing: null })}
              className="px-4 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-xs inline-flex items-center gap-1.5"
            >
              <Plus size={14} /> 新建第一个 Skill 资产
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {skills.map((skill) => (
              <SkillAssetCard
                key={skill.id}
                skill={skill}
                busy={busyAssetId === skill.id}
                onToggleStatus={(s) => void handleToggleSkillStatus(s)}
                onEdit={(s) => setSkillModalState({ open: true, editing: s })}
                onHardDelete={(s) => void handleHardDeleteSkill(s)}
                onSelectTag={(t) => setSelectedTag(t)}
              />
            ))}
          </div>
        )
      ) : mcpAssets.length === 0 ? (
        <div className="bg-[#0a1020]/60 border border-slate-800/60 rounded-2xl py-14 px-6 text-center space-y-3">
          <Server size={32} className="text-slate-600 mx-auto" />
          <div className="text-sm text-slate-300">
            当前筛选条件下暂无已注册的 MCP 工具资产
          </div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            点击右上角「发布 MCP 资产」登记 stdio / SSE / HTTP 协议的企业级 MCP Server（仅记录环境变量引用名，零明文密钥落盘）。
          </p>
          <button
            type="button"
            onClick={() => setMcpModalState({ open: true, editing: null })}
            className="px-4 py-2 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 text-violet-300 border border-violet-500/30 text-xs inline-flex items-center gap-1.5"
          >
            <Plus size={14} /> 新建第一个 MCP 资产
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {mcpAssets.map((asset) => (
            <McpAssetCard
              key={asset.id}
              asset={asset}
              busy={busyAssetId === asset.id}
              onToggleStatus={(a) => void handleToggleMcpStatus(a)}
              onEdit={(a) => setMcpModalState({ open: true, editing: a })}
              onHardDelete={(a) => void handleHardDeleteMcp(a)}
              onSelectTag={(t) => setSelectedTag(t)}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      {skillModalState.open && (
        <SkillAssetFormModal
          initial={skillModalState.editing}
          onClose={() => setSkillModalState({ open: false, editing: null })}
          onSaved={loadAssets}
        />
      )}
      {mcpModalState.open && (
        <McpAssetFormModal
          initial={mcpModalState.editing}
          onClose={() => setMcpModalState({ open: false, editing: null })}
          onSaved={loadAssets}
        />
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Copy, Plus } from 'lucide-react';
import {
  createNodePairingCode,
  type CreatePairingCodeResponse,
} from '../api/projects';
import { useProjectSpaces } from '../hooks/useProjectSpaces';
import { Button } from './ui/button';
import { Input } from './ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from './ui/dialog';

function PairingForm() {
  const {
    projects,
    error: loadError,
    loading,
    reload,
  } = useProjectSpaces('active');
  const [label, setLabel] = useState('');
  const [restricted, setRestricted] = useState(false);
  const [ids, setIds] = useState<string[]>([]);
  const [result, setResult] = useState<CreatePairingCodeResponse>();
  const [now, setNow] = useState(Date.now);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const seconds = result
    ? Math.max(0, Math.ceil((result.expiresAt - now) / 1000))
    : 0;
  const active = seconds > 0;
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [active]);
  async function generate() {
    setError('');
    setBusy(true);
    setCopied(false);
    try {
      const response = await createNodePairingCode({
        label: label.trim() || undefined,
        allowedProjectIds: restricted ? ids : undefined,
      });
      if (
        !/^\d{6}$/.test(response.code) ||
        !Number.isFinite(response.expiresAt) ||
        !response.joinCommand
      )
        throw new Error('网关返回的配对信息无效');
      setNow(Date.now());
      setResult(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : '配对码生成失败');
    } finally {
      setBusy(false);
    }
  }
  async function copy() {
    if (!result || Date.now() >= result.expiresAt) return;
    try {
      await navigator.clipboard.writeText(result.joinCommand);
      setCopied(true);
      setError('');
    } catch {
      setError('浏览器无法写入剪贴板，请手动复制命令。');
    }
  }
  return (
    <div className="min-w-0 space-y-4 text-sm">
      {result && active ? (
        <>
          <div className="rounded-xl bg-cyan-400/10 text-center p-5">
            <div className="font-mono text-4xl tracking-[.3em] text-cyan-300">
              {result.code}
            </div>
            <p className="mt-2 tabular-nums">
              剩余 {String(Math.floor(seconds / 60)).padStart(2, '0')}:
              {String(seconds % 60).padStart(2, '0')} · 仅限使用一次
            </p>
          </div>
          <p>在目标终端执行以下命令，请勿分享配对码。</p>
          <code className="block rounded-lg bg-slate-950 p-3 break-all select-all">
            {result.joinCommand}
          </code>
          <Button className="w-full" onClick={copy}>
            <Copy />
            {copied ? '已复制' : '复制接入命令'}
          </Button>
          <p>
            配对成功后执行 <code>aifc-node start</code> 上线。
          </p>
        </>
      ) : (
        <>
          {result && (
            <p role="status" className="text-amber-300">
              配对码已过期，请重新生成。
            </p>
          )}
          <label className="block">
            节点标签（可选）
            <Input
              className="mt-2"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="例如：构建终端"
            />
          </label>
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={restricted}
              onChange={(e) => setRestricted(e.target.checked)}
            />
            限定授权项目空间
          </label>
          {restricted ? (
            <div className="max-h-48 overflow-auto space-y-2">
              {loadError ? (
                <Button onClick={reload}>{loadError} · 重试</Button>
              ) : loading ? (
                '正在加载…'
              ) : (
                projects.map((p) => (
                  <label className="flex gap-2" key={p.projectId}>
                    <input
                      type="checkbox"
                      checked={ids.includes(p.projectId)}
                      onChange={(e) =>
                        setIds(
                          e.target.checked
                            ? [...ids, p.projectId]
                            : ids.filter((id) => id !== p.projectId),
                        )
                      }
                    />
                    {p.name}
                  </label>
                ))
              )}
              {!ids.length && (
                <p className="text-amber-300">未选择项目，将不授权任何项目。</p>
              )}
            </div>
          ) : (
            <p className="text-slate-400">
              不额外限制项目范围，仍遵循各项目准入策略。
            </p>
          )}
          <Button
            className="w-full bg-cyan-400 text-slate-950 hover:bg-cyan-300"
            disabled={busy || (restricted && (loading || !!loadError))}
            onClick={generate}
          >
            {busy ? '生成中…' : '生成 6 位配对码'}
          </Button>
        </>
      )}
      {error && (
        <p role="alert" className="text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
export function NodePairingDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className="bg-cyan-400 text-slate-950 hover:bg-cyan-300">
          <Plus />
          接入新终端
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-slate-900 border-slate-700 text-slate-100 max-h-[90vh] overflow-y-auto">
        <DialogTitle>接入新终端</DialogTitle>
        <DialogDescription className="text-slate-400">
          一次性配对码默认 5 分钟有效。
        </DialogDescription>
        <PairingForm />
      </DialogContent>
    </Dialog>
  );
}

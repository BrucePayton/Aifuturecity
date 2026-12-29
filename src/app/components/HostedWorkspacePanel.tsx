import { useEffect, useState } from "react";
import { Cloud, Copy, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { GATEWAY_HTTP_URL } from "../api/client";
import {
  callWorkspaceMcpTool,
  createHostedWorkspace,
  closeHostedWorkspace,
  listHostedWorkspaces,
  listProjectArtifacts,
  createProjectArtifact,
  PROJECT_ARTIFACT_KINDS,
  type HostedWorkspace,
  type ProjectArtifact,
  type CreateHostedWorkspaceResponse,
  type WorkspaceMcpToolName,
} from "../api/enterprise";
import { useProjectSpaces } from "../hooks/useProjectSpaces";
import { useAuth } from "../context/AuthContext";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "./ui/sheet";
import { Button } from "./ui/button";

const field =
  "min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-cyan-400";
const card =
  "rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-4";
const primary = "bg-cyan-400/15 text-cyan-200 hover:bg-cyan-400/25";
type Props = { projectId?: string; runId?: string };
type Grants = Record<string, CreateHostedWorkspaceResponse>;

export function HostedWorkspacePanel({ projectId, runId }: Props) {
  const [grants, setGrants] = useState<Grants>({});
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button size="sm" className={primary}>
          <Cloud />
          云端托管 MCP & 产物黑板
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto bg-[#060b18] text-slate-200 text-sm p-5">
        <SheetTitle>云端托管 MCP & 产物黑板</SheetTitle>
        <SheetDescription>
          通过短期凭证访问云端源码，在项目成员间共享交付物。
        </SheetDescription>
        <ProjectPanel
          projectId={projectId}
          runId={runId}
          grants={grants}
          save={(grant) =>
            setGrants((prev) => ({
              ...prev,
              [grant.workspace.workspaceId]: grant,
            }))
          }
        />
      </SheetContent>
    </Sheet>
  );
}
type Credentials = {
  grants: Grants;
  save: (grant: CreateHostedWorkspaceResponse) => void;
};
function ProjectPanel({ projectId, runId, grants, save }: Props & Credentials) {
  const { projects, error, loading, reload } = useProjectSpaces("active");
  const [choice, select] = useState("");
  const id =
    choice ||
    projects.find((p) => p.projectId === projectId)?.projectId ||
    projects[0]?.projectId;
  const { hasPermission } = useAuth();
  if (error)
    return (
      <p role="alert">
        {error} <button onClick={reload}>重试</button>
      </p>
    );
  if (!id) return <p>{loading ? "正在加载项目…" : "暂无活跃项目空间"}</p>;
  const run = id === projectId ? runId : undefined;
  return (
    <>
      <label className="flex items-center gap-3">
        项目空间
        <select
          className={field + " flex-1"}
          value={id}
          onChange={(e) => select(e.target.value)}
        >
          {projects.map((p) => (
            <option key={p.projectId} value={p.projectId}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      {hasPermission("workspace:hosted") ? (
        <Inspector
          key={id}
          projectId={id}
          runId={run}
          grants={grants}
          save={save}
        />
      ) : (
        <p className="text-amber-300">
          新建托管 MCP 工作区和调试需要 workspace:hosted 权限
        </p>
      )}
      {hasPermission("artifact:read") && (
        <Blackboard key={"board" + id} projectId={id} runId={run} />
      )}
    </>
  );
}

function useProjectList<T>(id: string, load: (id: string) => Promise<T[]>) {
  const [items, setItems] = useState<T[]>([]);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true;
    setLoading(true);
    setError("");
    load(id)
      .then((data) => {
        if (live) setItems(data);
      })
      .catch((err) => {
        if (live) setError(String(err));
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [id, load, revision]);
  return { items, loading, error, reload: () => setRevision((v) => v + 1) };
}
async function workspaces(id: string) {
  return (await listHostedWorkspaces(id)).workspaces;
}
async function artifacts(id: string) {
  return (await listProjectArtifacts(id)).artifacts;
}
const tools = [
  "fs_list",
  "fs_read",
  "code_search",
  "git_status",
  "run_gate",
] as const;
type Project = { projectId: string; runId?: string };
function Inspector({ projectId, runId, grants, save }: Project & Credentials) {
  const { items, error, loading, reload } = useProjectList<HostedWorkspace>(
    projectId,
    workspaces,
  );
  const [selected, select] = useState("");
  const [now, setNow] = useState(Date.now);
  const [busy, setBusy] = useState(false);
  const [tool, setTool] = useState<WorkspaceMcpToolName>("fs_list");
  const [output, setOutput] = useState("");
  const [manual, setManual] = useState("");
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const active = items.filter(
    (w) => w.status === "active" && w.expiresAt > now,
  );
  const workspace = selected
    ? active.find((w) => w.workspaceId === selected)
    : active[0];
  const id = workspace?.workspaceId ?? "";
  const grant = grants[id];
  const token = grant?.mcpToken || manual.trim();
  const url =
    (GATEWAY_HTTP_URL || location.origin) +
    (grant?.mcpEndpointPath || workspace?.mcpEndpointPath);
  function choose(value: string) {
    select(value);
    setOutput("");
    setManual("");
  }
  async function perform(action: () => Promise<void>) {
    setBusy(true);
    setOutput("");
    try {
      await action();
    } catch (err) {
      setOutput(String(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={card}>
      <h3 className="text-cyan-200 font-medium">
        Mode B · 云端托管工作区（源码不落地）
      </h3>
      <div className="flex flex-wrap gap-2">
        <Button
          className={primary}
          disabled={busy || loading}
          onClick={() =>
            void perform(async () => {
              const created = await createHostedWorkspace(projectId, { runId });
              save(created);
              choose(created.workspace.workspaceId);
              reload();
            })
          }
        >
          新建托管 MCP 工作区
        </Button>
        <Button variant="ghost" disabled={busy || loading} onClick={reload}>
          <RefreshCw />
          刷新
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-rose-300">
          {error}
        </p>
      )}
      {active.length ? (
        <select
          aria-label="活跃托管工作区"
          className={field + " w-full"}
          value={id}
          disabled={busy}
          onChange={(e) => choose(e.target.value)}
        >
          <option disabled value="">
            选择活跃工作区
          </option>
          {active.map((w) => (
            <option value={w.workspaceId} key={w.workspaceId}>
              {w.branchName} · {w.workspaceId}
            </option>
          ))}
        </select>
      ) : (
        !error && <p>{loading ? "读取中…" : "暂无活跃工作区"}</p>
      )}
      {workspace ? (
        <div className="space-y-3" key={id}>
          <p className="text-xs text-slate-400 break-all">
            MCP JSON-RPC Endpoint
            <br />
            <code className="text-cyan-200">{url}</code>
          </p>
          {!grant && (
            <input
              type="password"
              autoComplete="off"
              className={field + " w-full"}
              aria-label="MCP Bearer Token"
              placeholder="输入创建时签发的 MCP Token"
              value={manual}
              onChange={(e) => setManual(e.target.value)}
            />
          )}
          <div className="flex gap-2 flex-wrap items-center">
            <span className="text-xs text-amber-200 mr-auto">
              {Math.ceil(
                ((grant?.expiresAt ?? workspace.expiresAt) - now) / 1000,
              )}{" "}
              秒后过期
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={!token}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(
                    JSON.stringify(
                      {
                        mcpServers: {
                          workspace: {
                            url,
                            headers: { Authorization: "Bearer " + token },
                          },
                        },
                      },
                      null,
                      2,
                    ),
                  );
                  toast.success("配置已复制，含短期凭证，请妥善保管");
                } catch {
                  toast.error("无法访问剪贴板");
                }
              }}
            >
              <Copy />
              复制 MCP Client JSON 配置
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => {
                if (confirm("关闭此工作区并终止访问？"))
                  void perform(async () => {
                    await closeHostedWorkspace(projectId, id);
                    choose("");
                    reload();
                  });
              }}
            >
              关闭工作区
            </Button>
          </div>
          <h4 className="pt-3 border-t border-slate-800">
            在线 MCP 工具调试台 · Zero-Clone Inspector
          </h4>
          <form
            className="flex gap-2 flex-wrap"
            onSubmit={(e) => {
              e.preventDefault();
              const arg = String(
                new FormData(e.currentTarget).get("arg") ?? "",
              ).trim();
              const args: Record<string, unknown> = {};
              if (arg) args[tool === "code_search" ? "pattern" : "path"] = arg;
              void perform(async () =>
                setOutput(
                  JSON.stringify(
                    await callWorkspaceMcpTool(id, token, tool, args),
                    null,
                    2,
                  ),
                ),
              );
            }}
          >
            <select
              aria-label="MCP 工具"
              disabled={busy}
              className={field}
              value={tool}
              onChange={(e) => {
                setTool(e.target.value as WorkspaceMcpToolName);
                setOutput("");
              }}
            >
              {tools.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            {tool !== "git_status" && tool !== "run_gate" && (
              <input
                key={tool}
                name="arg"
                className={field + " flex-1"}
                required={tool !== "fs_list"}
                placeholder={
                  tool === "code_search"
                    ? "搜索文本"
                    : tool === "fs_list"
                      ? "目录（默认根目录）"
                      : "相对文件路径"
                }
              />
            )}
            <Button className={primary} disabled={busy || !token}>
              {tool === "run_gate" ? "执行项目门禁" : "执行"}
            </Button>
          </form>
        </div>
      ) : (
        selected && !loading && <p>所选工作区已关闭或过期</p>
      )}
      {busy && <p>正在请求网关…</p>}
      {output && (
        <pre className="bg-black/40 p-3 rounded-xl max-h-64 overflow-auto text-xs whitespace-pre-wrap break-all">
          {output}
        </pre>
      )}
    </section>
  );
}

function Blackboard({ projectId, runId }: Project) {
  const { hasPermission } = useAuth();
  const { items, loading, error, reload } = useProjectList<ProjectArtifact>(
    projectId,
    artifacts,
  );
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const visible = items.filter((item) => !filter || item.kind === filter);
  return (
    <section className={card}>
      <div className="flex justify-between items-center">
        <h3 className="text-violet-200 font-medium">
          项目空间产物黑板 · 抢占 WIP Patch 接力台账
        </h3>
        <Button
          size="sm"
          variant="ghost"
          onClick={reload}
          aria-label="刷新产物"
        >
          <RefreshCw />
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {["", ...PROJECT_ARTIFACT_KINDS].map((kind) => (
          <button
            key={kind}
            aria-pressed={filter === kind}
            className="rounded-full px-3 py-1 text-xs bg-slate-800 aria-pressed:bg-violet-500/25 aria-pressed:text-violet-200"
            onClick={() => setFilter(kind)}
          >
            {kind || "全部"}
          </button>
        ))}
      </div>
      {error ? (
        <p role="alert" className="text-rose-300">
          {error}
        </p>
      ) : loading ? (
        "正在读取…"
      ) : !visible.length ? (
        "暂无此类产物"
      ) : (
        visible.map((a) => (
          <details
            key={a.artifactId}
            className="border-b border-slate-800 pb-3"
          >
            <summary className="cursor-pointer break-all">
              {a.name} <span className="text-xs text-violet-200">{a.kind}</span>
              <div className="text-xs text-slate-400 mt-1">
                SHA-256 {a.sha256.slice(0, 12)} · 来源节点{" "}
                {a.sourceNodeId || "未指定"} ·{" "}
                {new Date(a.createdAt).toLocaleString()}
              </div>
            </summary>
            <pre className="mt-2 p-3 bg-black/40 overflow-auto max-h-72 text-xs">
              {a.kind === "wip_patch"
                ? a.content.split("\n").map((line, i) => (
                    <span
                      key={i}
                      className={
                        line.startsWith("+")
                          ? "text-emerald-300"
                          : line.startsWith("-")
                            ? "text-rose-300"
                            : ""
                      }
                    >
                      {line}
                      {"\n"}
                    </span>
                  ))
                : a.content}
            </pre>
          </details>
        ))
      )}
      {hasPermission("artifact:write") && (
        <form
          className="grid gap-2 pt-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const data = new FormData(form);
            const name = String(data.get("name")).trim(),
              content = String(data.get("content"));
            if (!name || !content.trim())
              return toast.error("请填写标题与正文");
            setBusy(true);
            try {
              await createProjectArtifact(projectId, {
                runId,
                kind: data.get("kind") === "note" ? "note" : "design_doc",
                name,
                content,
              });
              form.reset();
              setFilter("");
              reload();
              toast.success("已发布到项目黑板");
            } catch (err) {
              toast.error(String(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="flex gap-2">
            <select className={field} name="kind" aria-label="发布类型">
              <option value="design_doc">设计文档</option>
              <option value="note">共享笔记</option>
            </select>
            <input
              required
              name="name"
              placeholder="标题"
              className={field + " flex-1"}
            />
          </div>
          <textarea
            required
            name="content"
            className={field}
            rows={4}
            placeholder="填写设计说明或交接笔记"
          />
          <Button disabled={busy} className={primary}>
            发布到项目黑板
          </Button>
        </form>
      )}
    </section>
  );
}

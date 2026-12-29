import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import {
  fetchResourceUsage,
  updateDailyTokenBudget,
  type ResourceUsageSnapshot,
} from "../api/enterprise";
import { useAuth } from "../context/AuthContext";
import { Button } from "./ui/button";

export function ResourceGuardrails() {
  const { normalizedRole, hasPermission } = useAuth();
  const read = hasPermission("metrics:read");
  const [usage, setUsage] = useState<ResourceUsageSnapshot>();
  const [revision, reload] = useState(0);
  const [editing, edit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!read) return;
    let live = true;
    let timer: number;
    async function load() {
      try {
        const { usage } = await fetchResourceUsage();
        if (live) {
          setUsage(usage);
          setError("");
        }
      } catch (err) {
        if (live) setError(String(err));
      } finally {
        if (live) timer = window.setTimeout(load, 15000);
      }
    }
    void load();
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [read, revision]);
  if (!read)
    return (
      <p className="text-xs text-slate-400">
        资源用量 · 当前角色缺少 metrics:read 权限
      </p>
    );
  return (
    <section className="flex flex-wrap items-center gap-4 rounded-xl border border-cyan-400/20 bg-cyan-400/5 px-5 py-4 text-sm">
      <h2 className="flex items-center gap-2 mr-auto text-cyan-200">
        <ShieldCheck size={18} />
        资源预算与沙箱安全护栏
      </h2>
      {usage ? (
        <>
          <span>
            {usage.dateKey} · Token{" "}
            <strong>
              {usage.tokensUsed.toLocaleString()} /{" "}
              {usage.dailyTokenBudget?.toLocaleString() ?? "不限"}
            </strong>
          </span>
          <span>抢占 {usage.preemptions} 次</span>
          {usage.circuitOpen ? (
            <strong
              role="alert"
              className="rounded-full bg-rose-400/15 px-3 py-1 text-rose-300"
            >
              预算已熔断 · 暂停新派单
            </strong>
          ) : (
            <span className="text-emerald-300">未熔断</span>
          )}
          {(normalizedRole === "org_admin" ||
            normalizedRole === "project_owner") &&
            (editing ? (
              <form
                className="flex flex-wrap gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const value = new FormData(e.currentTarget).get("budget");
                  setBusy(true);
                  try {
                    await updateDailyTokenBudget(value ? Number(value) : null);
                    edit(false);
                    reload((n) => n + 1);
                  } catch (err) {
                    setError(String(err));
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <input
                  className="bg-slate-950 rounded border border-slate-700 px-2"
                  type="number"
                  name="budget"
                  min="1"
                  max={Number.MAX_SAFE_INTEGER}
                  aria-label="单日 Token 预算"
                  placeholder="留空取消上限"
                  defaultValue={usage.dailyTokenBudget}
                />
                <Button size="sm" disabled={busy}>
                  保存
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => edit(false)}
                >
                  取消
                </Button>
              </form>
            ) : (
              <Button variant="outline" size="sm" onClick={() => edit(true)}>
                编辑预算
              </Button>
            ))}
        </>
      ) : (
        !error && "正在读取用量…"
      )}
      {error && (
        <p role="alert" className="text-rose-300">
          资源预算更新失败 · {error}{" "}
          <button onClick={() => reload((n) => n + 1)}>重试</button>
        </p>
      )}
    </section>
  );
}

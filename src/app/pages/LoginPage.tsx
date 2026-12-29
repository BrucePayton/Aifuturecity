import { useState } from "react";
import { useNavigate } from "react-router";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  ENTERPRISE_ROLES,
  roleLabels,
  type EnterpriseRole,
  type SsoExchangeRequest,
} from "../api/enterprise";

const field =
  "mt-1.5 w-full rounded-xl bg-[#060b18]/80 border border-slate-700 p-3 text-white focus:border-cyan-400 outline-none";
const button =
  "rounded-xl border border-white/10 px-3 py-3 hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed";
export function LoginPage() {
  const {
    loading,
    authError,
    providers,
    devEnabled,
    loginWithSso,
    switchRole,
  } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<SsoExchangeRequest["provider"]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const options = providers?.providers ?? [];
  const provider =
    tab ??
    (options.find((p) => p.id === "feishu")?.enabled ? "feishu" : "oidc");
  const current = options.find((p) => p.id === provider);
  async function signIn(action: () => Promise<void | boolean>) {
    setBusy(true);
    setError("");
    try {
      if ((await action()) !== false) navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "登录失败");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="min-h-screen flex items-center justify-center p-5 text-sm text-slate-300 bg-[radial-gradient(ellipse_at_top_left,#103249,transparent_55%),radial-gradient(ellipse_at_bottom_right,#23174b,transparent_55%)] bg-[#060b18]">
      <section className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900/60 backdrop-blur-xl shadow-2xl p-7 space-y-5">
        <header>
          <div className="flex items-center gap-2 text-cyan-300 font-semibold tracking-wide">
            <ShieldCheck /> AIFutureCity
          </div>
          <h1 className="mt-5 text-2xl text-white font-semibold">
            企业账号登录
          </h1>
        </header>
        {loading ? (
          <p>正在获取登录方式…</p>
        ) : !providers ? (
          <div>
            无法连接身份网关。{" "}
            <button className="text-cyan-300" onClick={() => location.reload()}>
              重新连接
            </button>
          </div>
        ) : (
          <>
            {!devEnabled && (
              <p className="bg-cyan-400/10 text-cyan-200 rounded-xl p-3 text-xs">
                生产安全模式：dev-token 已禁用，请通过企业 SSO 登录
              </p>
            )}
            <div className="grid grid-cols-2 gap-2">
              {(["feishu", "oidc"] as const).map((id) => (
                <button
                  key={id}
                  aria-pressed={provider === id}
                  disabled={busy || !options.find((p) => p.id === id)?.enabled}
                  className={
                    button +
                    " aria-pressed:bg-cyan-400/15 aria-pressed:text-cyan-200"
                  }
                  onClick={() => setTab(id)}
                >
                  {id === "feishu" ? "飞书企业单点登录" : "Enterprise OIDC"}
                </button>
              ))}
            </div>
            {current?.enabled ? (
              <form
                key={provider}
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  const data = new FormData(e.currentTarget);
                  const value = (key: string) =>
                    String(data.get(key) || "").trim() || undefined;
                  void signIn(() =>
                    loginWithSso({
                      provider,
                      email: value("email"),
                      displayName: value("displayName"),
                      requestedRole: value("role") as EnterpriseRole,
                      code: value("code"),
                      redirectUri: location.origin + "/login",
                    }),
                  );
                }}
              >
                {current.authorizeUrl?.startsWith("https://") && (
                  <a
                    href={current.authorizeUrl}
                    className="text-cyan-300 block"
                  >
                    前往企业身份提供方授权 ↗
                  </a>
                )}
                <label className="block">
                  工作邮箱
                  <input
                    className={field}
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="name@company.com"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label>
                    显示名称
                    <input
                      className={field}
                      name="displayName"
                      autoComplete="name"
                    />
                  </label>
                  <label>
                    申请角色
                    <select
                      className={field}
                      name="role"
                      defaultValue="developer"
                    >
                      {ENTERPRISE_ROLES.map((role) => (
                        <option key={role} value={role}>
                          {roleLabels[role]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="block">
                  授权码
                  <input
                    className={field}
                    type="password"
                    autoComplete="off"
                    name="code"
                    required
                  />
                </label>
                <button
                  className="flex items-center justify-center gap-2 bg-cyan-300 font-semibold text-slate-950 rounded-xl p-3 w-full disabled:opacity-50"
                  disabled={busy}
                >
                  通过企业 SSO 登录 <ArrowRight size={16} />
                </button>
              </form>
            ) : (
              <p>网关暂未启用企业 SSO</p>
            )}
            {devEnabled && (
              <section className="border-t border-white/10 pt-4">
                <h2 className="text-violet-200 mb-3">开发/验收角色快速切换</h2>
                <div className="grid grid-cols-2 gap-2">
                  {ENTERPRISE_ROLES.map((role) => (
                    <button
                      key={role}
                      className={button}
                      disabled={busy}
                      onClick={() => void signIn(() => switchRole(role))}
                    >
                      {roleLabels[role]}
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
        {(error || authError) && (
          <p role="alert" className="text-rose-300">
            {error || authError}
          </p>
        )}
      </section>
    </main>
  );
}

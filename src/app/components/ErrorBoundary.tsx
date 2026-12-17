import { Component, type ErrorInfo, type ReactNode } from "react";
import { isRouteErrorResponse, useRouteError } from "react-router";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error("[ErrorBoundary] Uncaught render error:", error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-[#060b18] text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-lg w-full rounded-2xl border border-red-500/30 bg-slate-900/90 p-6 space-y-4 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400">
              <AlertTriangle size={20} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">
                {this.props.fallbackTitle || "页面渲染发生异常"}
              </h2>
              <p className="text-xs text-slate-400">
                全局错误边界已拦截未捕获异常，防止整站白屏
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 text-xs font-mono text-red-300 break-words">
            {this.state.error?.message || "未知渲染异常"}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={this.handleReset}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs transition-colors"
            >
              尝试恢复
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="px-4 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 text-xs flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw size={13} />
              刷新页面
            </button>
          </div>
        </div>
      </div>
    );
  }
}

/**
 * React Router `errorElement` fallback for route-level loader / render errors.
 */
export function RouteErrorBoundary() {
  const routeError = useRouteError();

  let title = "路由页面加载异常";
  let detail = "发生了未预期的运行时错误";

  if (isRouteErrorResponse(routeError)) {
    title = `HTTP ${routeError.status} ${routeError.statusText}`;
    detail =
      typeof routeError.data === "string"
        ? routeError.data
        : "请求的目标页面不存在或暂时无法访问";
  } else if (routeError instanceof Error) {
    detail = routeError.message;
  } else if (typeof routeError === "string") {
    detail = routeError;
  }

  return (
    <div className="min-h-[60vh] bg-[#060b18] text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-lg w-full rounded-2xl border border-amber-500/30 bg-slate-900/90 p-6 space-y-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <AlertTriangle size={20} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">{title}</h2>
            <p className="text-xs text-slate-400">
              路由级 ErrorBoundary 已捕获异常
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 text-xs font-mono text-amber-200 break-words">
          {detail}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <a
            href="/dashboard"
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs flex items-center gap-1.5 transition-colors"
          >
            <Home size={13} />
            返回控制台
          </a>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 text-xs flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw size={13} />
            重新加载
          </button>
        </div>
      </div>
    </div>
  );
}

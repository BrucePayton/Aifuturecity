# AIFutureCity-Web（Aifuturecity）Agent 开发与三仓协作规范

本仓库（`Aifuturecity`）是 AIFutureCity 平台的**主 Web 门户前端**（Vite 6 + React 18 + Tailwind CSS v4），作为消费方对接平台网关主仓 `/Users/aiassistant/Projects/MyProjects/AIFutureCity/ai-future-city`（默认 `:3001`），并在多智能体协作空间场景下呈现由网关与执行宿主 `/Users/aiassistant/Projects/MyProjects/OCRA/orca` 协同产生的任务流、角色状态与产物。完整跨仓规则见主仓 `docs/multi-repo-collaboration-spec.md`。

## 目录结构与代码边界

- `src/app/api/`: 网关通信唯一收敛层（`gateway.ts`、`training.ts`）。所有对接网关的 HTTP 请求（`/healthz`、`/api/assistants`、`/api/overview` 等）与 WebSocket JSON-RPC（`/ws`）必须封装在此目录，严禁在页面组件内散落硬编码的 `fetch("http://localhost:3001/...")` 或裸 `new WebSocket(...)`。
- `src/app/pages/`: 业务路由页面，包含 `Dashboard`（网关与 OpenClaw 状态总览）、`AssistantManage` / `AssistantWizard` / `AssistantConfigPage`（助手登记与人格配置）、`TrainingGroundIndex` / `TrainingSession`（训练场评测与对话）、`Marketplace`（任务集市）、`WorkspaceList` / `Workspace`（Planner / Executor / Critic 多智能体协作空间与里程碑审批）、`AvatarCity`、`Ecosystem`、`Insights`、`Wallet`。
- `src/app/components/`: 跨页布局（`Layout.tsx`）、领域业务组件（`assistant-config/`、`training/`）与基础 UI 原语（`ui/`，基于 Radix UI + Tailwind CSS）。
- `src/app/data/mockData.ts`: 仅限尚未接入后端契约的原型占位数据。**一旦某模块已在 `docs/frontend-api-contract.md` 完成网关契约对接，必须切换为真实网关接口并对错误状态显式提示，严禁在接口失败时静默回退假装成功的 Mock 数据误导验收。**
- `docs/`: 前端对接契约副本（`frontend-api-contract.md`、`training-api-integration.md`、`gateway-auth-and-tenant.md` 等），须与主仓 `ai-future-city/docs/` 保持同步。

## 工作区与 Git Worktree 并行协作

1. 本仓默认开发与交付基线分支为 `main`（`origin/main`）。只读分析直接在现有工作区进行；由于主工作区可能存在未提交改动或本地构建产物，**任何代码修改任务必须从更新后的 `origin/main` 新建独立 worktree**：

   ```bash
   git status --short --branch
   git worktree list
   git fetch origin main
   task_name=workspace-live-rpc
   task_dir=$(mktemp -d "${TMPDIR:-/tmp}/aifc-web.XXXXXX")
   git worktree add -b "wt/$task_name" "$task_dir/worktree" origin/main
   ```

2. 注意构建产物隔离：`pnpm build` 会更新 `dist/` 目录。在任务分支提交时**只暂存本次任务涉及的源码与契约文档（`src/`、`docs/`、配置文件）**，除非发布任务明确要求，不要把无关的 `dist/assets/*` 哈希产物混入功能提交。
3. 任务合入 `main` 并确认工作区干净后，**必须立即清理工作树与本地任务分支**：依次执行 `git worktree remove "$task_dir/worktree"`、`git worktree prune`、`git branch -d "wt/$task_name"`。

## 多智能体分工与三仓联动配合规范（配合 ai-future-city 主仓）

本仓库实行与主仓 `ai-future-city` 及执行宿主仓 `orca` 一致的 **Gemini（Neon / Carbon）+ 独立验收智能体（DeepSeek `deepseek-v4.1-flash` / Codex）** 分工与**串行轮次门禁**：

1. **角色职责边界**
   - **Gemini · Neon（分析与契约校对）**：只读审查页面状态流、`src/app/api/` 与主仓 `frontend-api-contract.md` 的字段/状态码一致性，输出文件改动清单与交互验收点，不直接修改业务代码。
   - **Gemini · Carbon（独立 Worktree 开发与自测）**：在 `wt/*` 工作树内完成组件与接口适配、构建门禁验证及联调自测；获授权后合入并立即清理 `wt/*`。
   - **DeepSeek（`deepseek-v4.1-flash`）/ Codex（独立测试与浏览器实测验收）**：基于真实运行的 `ai-future-city` 网关（`:3001`）执行端到端浏览器交互验收，核对网络请求、WebSocket 实时状态刷新与控制台零未捕获错误（0 console/page error）；发现缺陷时回传最小复现与截图/日志证据。
2. **三仓联动配合规则**
   - **主仓契约先行**：凡涉及新增/变更网关 HTTP 路径、请求体、响应字段或 WebSocket RPC 方法，必须等待主仓 `ai-future-city` 先锁定契约并合入网关实现（锁定主仓 SHA）后，本仓再按精确契约完成消费端适配与联调；纯前端视觉/交互独立优化须在任务说明中显式声明无上游网关阻塞。
   - **轮次闭合门禁**：当轮提交后须向主仓回传**轮次编号、分支名、精确提交号（SHA）、`pnpm build` 结果与联调覆盖路径**；在三仓当轮联合验收签核通过且 `wt/*` 清零前，严禁跨轮并发开启下一轮跨仓改造。

## 本地联调、验证与交付

- **环境变量与网关连接**：支持 `.env.local` / `.env.development` 配置 `VITE_GATEWAY_HTTP_URL=http://localhost:3001` 与 `VITE_GATEWAY_WS_URL=ws://localhost:3001/ws` 直连（网关已启用 CORS），或置空上述变量走 `vite.config.ts` 内置的 `/api`、`/healthz`、`/ws` 同源代理。严禁修改 `vite.config.ts` 中 `react()`、`tailwindcss()` 插件及 `assetsInclude` 约束。
- **状态条与实时性约定**：助手在线状态（`online` / `offline`）及接入类型（`平台配置助手` `18790` vs `个人本地助手` `18789` vs `未连接`）必须以网关 `/healthz`、`/api/assistants` 或 WS RPC 实时返回为准，保持轮询或事件订阅刷新，不得仅在首屏挂载时单次拉取。
- **交付门禁**：在任务 worktree 中执行 `pnpm build` 确认 Vite 编译与模块解析零报错，执行 `git diff --check` 检查空白与冲突标记；涉及 UI 或联调链路变更时，须配合运行中的 `:3001` 网关验证真实页面渲染与接口往返。

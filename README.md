# Aifuturecity

AIFutureCity 主前端（Vite + React），对接 [ai-future-city](https://github.com/...) 平台网关。

## 开发

```bash
pnpm install
pnpm dev
```

## 与 AIFutureCity 后端联调

1. **启动网关**：在 ai-future-city 仓库根目录执行  
   `pnpm dev:backend` 或 `pnpm --dir backend run dev:gateway`  
   网关默认端口 **3001**（可通过 `AIFC_GATEWAY_PORT` 修改）。

2. **环境变量**：复制 `.env.example` 为 `.env.development` 或 `.env.local`，按需修改：
   - `VITE_GATEWAY_HTTP_URL=http://localhost:3001` — 网关 HTTP 地址
   - `VITE_GATEWAY_WS_URL=ws://localhost:3001/ws` — 网关 WebSocket 地址  
   不配置时默认即上述地址；网关已开启 CORS，前端直连即可。

3. **可选：Vite 代理**：若希望开发时使用同源请求（与生产 Nginx 统一入口一致），可在 `.env.development` 中置空：
   - `VITE_GATEWAY_HTTP_URL=`
   - `VITE_GATEWAY_WS_URL=`  
   并确保 `vite.config.ts` 中已配置 `/api`、`/healthz`、`/ws` 代理到 `http://localhost:3001`。此时前端通过开发服务器同源访问，由 Vite 转发到网关。

4. **检查联通**：启动网关后再启动本前端，打开控制台仪表盘。顶部状态条使用 `GET /healthz`，显示「网关正常」及接入类型：「平台配置助手」（`openClaw.platformConnected`）、「个人本地助手」（仅主连接）或「未连接」。助手列表来自 `GET /api/assistants`，登记助手通过向导提交至 `POST /api/assistants/register`。接口与类型定义见本仓库 `docs/frontend-api-contract.md`，开发待办见 `docs/frontend-todo-checklist.md`。

**参考文档**（ai-future-city 仓库）：
- [frontend-api-contract.md](https://github.com/.../blob/main/docs/frontend-api-contract.md) — 前端与网关 HTTP/WebSocket 接口契约
- [onboarding-manual.md](https://github.com/.../blob/main/docs/onboarding-manual.md) — 接入与联调说明

## 构建

```bash
pnpm build
```

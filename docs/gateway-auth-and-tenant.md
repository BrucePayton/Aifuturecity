# 网关鉴权与多租户对接说明

本文档说明多租户/多用户下，前端与网关的请求约定及后续需配合的鉴权、租户传递方式。HTTP/WS 接口清单见网关仓库（ai-future-city）的 `docs/frontend-api-contract.md`。

---

## 一、当前阶段（Phase 1）

- 后端已启用**单租户**：所有数据归属默认租户，不解析请求身份。
- 前端**无需**修改现有请求：不必携带 `Authorization`、`X-Tenant-Id` 等 Header。
- 现有 `GET /api/assistants`、`GET /api/overview`、工作区列表、训练进度等接口行为不变，数据均为默认租户维度。

---

## 二、后续阶段（Phase 2 / Phase 3）需配合的约定

当后端支持请求级租户/用户解析后，前端需配合以下约定（具体字段名与后端实现保持一致后再定）：

### 2.1 HTTP 请求

- **身份**：在请求头中携带身份信息，供网关解析出 `tenant_id`、`user_id`（或仅 `tenant_id`）。
  - 方式 A：`Authorization: Bearer <JWT>`，JWT 内包含租户/用户标识。
  - 方式 B：`X-API-Key: <key>`，网关通过 API Key 映射到租户/用户。
- **租户**：若支持多租户切换，可增加 `X-Tenant-Id: <uuid>` 或由 JWT 内租户标识决定。
- 未携带有效身份时，后端将回退到**默认租户**（单租户部署下行为与当前一致）。

### 2.2 WebSocket 握手

- 连接建立后，在 `connect` RPC 的 `params` 中可携带与 HTTP 等价的身份信息（例如 `token`、`tenantId`），供网关在后续 RPC 中解析租户/用户。
- 具体字段名以网关文档为准。

### 2.3 接口语义

- 列表类接口（如 `GET /api/assistants`、工作区列表、训练进度等）返回的数据均为**当前解析出的租户**（及可选用户）维度。
- 创建/更新/删除操作同样在解析出的租户下执行。

---

## 三、前端可预留的扩展点

- **请求拦截**：在 HTTP 客户端（如 fetch 或 axios 封装）中预留注入 `Authorization` 或 `X-Tenant-Id` 的逻辑；当前可为空，待登录/租户选择实现后再写入。
- **WebSocket**：在 `connect` 的 `params` 中预留 `token` / `tenantId` 等字段，便于后端开启鉴权后对接。
- **登录/登出、token 刷新、租户选择器 UI**：在「后端已提供鉴权与租户解析」后再实现；本阶段仅通过本文档预留接口与约定。

---

## 四、参考

- 数据库与多租户架构：ai-future-city 仓库中的数据库架构与全量持久化开发规划文档。
- HTTP/WS 接口清单：ai-future-city 仓库 `docs/frontend-api-contract.md`。

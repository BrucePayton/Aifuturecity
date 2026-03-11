# AI 助手 CRUD API 对接说明

本文档面向 **主前端仓库**（AIFutureCity-Web/Aifuturecity），说明「AI 助手接入后」的删除、下架/启用等管理接口及前端对接方式。

**后端实现位置**：ai-future-city 仓库 `backend/gateway`。

---

## 一、接口清单

### 1.1 删除助手

| 方法 | 路径 | 说明 |
|------|------|------|
| DELETE | `/api/assistants/:id` | 从平台管理列表中移除该助手并清除其配置；已登记设备会从设备表移除；OpenClaw 来源的助手会加入「已隐藏」集合，列表不再展示。 |

- **成功**：`200`，响应体 `{ ok: true, id: string }`
- **失败**：`404`，响应体 `{ ok: false, error: string, code?: "ASSISTANT_NOT_FOUND" }`

### 1.2 下架 / 启用助手

| 方法 | 路径 | 说明 |
|------|------|------|
| PATCH | `/api/assistants/:id` | 更新助手元数据：`name`（仅对已登记设备生效）、`isDelisted`（下架/启用）。 |

- **请求体**：`{ name?: string, isDelisted?: boolean }`
  - `isDelisted: true`：下架，不再分配新任务，列表仍展示但可标记为「已下架」
  - `isDelisted: false`：启用，恢复可接单
  - `name`：仅当该助手为已登记设备时更新显示名称
- **成功**：`200`，响应体 `{ ok: true, id: string }`
- **失败**：`404`（助手不存在或已被隐藏），`400`（Invalid JSON body）

### 1.3 单助手详情（可选）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/assistants/:id` | 获取单个助手信息（id, name, provider, status, isDelisted）。 |

- **成功**：`200`，响应体与列表项结构一致
- **失败**：`404`

### 1.4 列表响应扩展

`GET /api/assistants` 响应中，每项助手增加字段：

- **`isDelisted?: boolean`**：是否为已下架状态，前端可据此展示「已下架」标签并禁用「进入训练场」等操作。

---

## 二、前端修改建议

### 2.1 `src/app/api/gateway.ts`

- **类型**：在 `GatewayAssistant` 中增加 `isDelisted?: boolean`。
- **删除助手**：新增 `deleteAssistant(id: string)`，请求 `DELETE /api/assistants/:id`，成功返回 `{ ok: true, id: string }`，失败解析 `error` 抛出。
- **更新助手（下架/启用/改名）**：新增 `updateAssistant(id: string, body: { name?: string; isDelisted?: boolean })`，请求 `PATCH /api/assistants/:id`，成功返回 `{ ok: true, id: string }`，失败解析 `error` 抛出。
- **单助手详情（可选）**：新增 `getAssistant(id: string)`，请求 `GET /api/assistants/:id`，返回类型与 `GatewayAssistant` 一致。

示例：

```ts
export type GatewayAssistant = {
  id: string;
  name: string;
  provider: "openclaw" | "sdk" | "pc" | "custom";
  status: "online" | "offline";
  isDelisted?: boolean;
};

export async function deleteAssistant(id: string): Promise<{ ok: true; id: string }> {
  const res = await fetch(
    `${GATEWAY_HTTP_URL}/api/assistants/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
  const data = (await res.json()) as { ok?: boolean; id?: string; error?: string };
  if (!res.ok || !data.ok) {
    throw new Error(data.error ?? `delete assistant ${res.status}`);
  }
  return { ok: true, id: data.id ?? id };
}

export async function updateAssistant(
  id: string,
  body: { name?: string; isDelisted?: boolean }
): Promise<{ ok: true; id: string }> {
  const res = await fetch(
    `${GATEWAY_HTTP_URL}/api/assistants/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }
  );
  const data = (await res.json()) as { ok?: boolean; id?: string; error?: string };
  if (!res.ok || !data.ok) {
    throw new Error(data.error ?? `update assistant ${res.status}`);
  }
  return { ok: true, id: data.id ?? id };
}
```

### 2.2 `src/app/pages/AssistantManage.tsx`

- **删除确认**：「确认删除」按钮点击时调用 `deleteAssistant(deleteConfirmId)`，成功后调用 `getAssistants()` 刷新列表并关闭弹窗（`setDeleteConfirmId(null)`）；失败时展示 `error` 文案（与现有 `registerAssistant` 一致，如 toast 或内联错误）。
- **下架确认**：「确认下架」按钮点击时调用 `updateAssistant(offlineConfirmId, { isDelisted: true })`，成功后调用 `getAssistants()` 刷新列表并关闭弹窗（`setOfflineConfirmId(null)`）；失败时展示错误文案。
- **启用助手**：若菜单中有「启用助手」，可调用 `updateAssistant(id, { isDelisted: false })` 后刷新列表。
- **列表与详情**：根据 `assistant.isDelisted` 显示「已下架」标签；对已下架助手可禁用或隐藏「进入训练场」等入口，避免误用。

---

## 三、错误处理

- **404**：助手不存在或已被删除/隐藏，提示「助手不存在」或「该助手已从列表中移除」。
- **4xx/5xx**：统一解析响应体中的 `error` 字段展示给用户，与现有 `registerAssistant`、`updateAssistantConfig` 的报错方式保持一致即可。

---

## 四、CORS

网关已对 `DELETE`、`PATCH` 方法放行，前端直接请求同源或配置好的网关地址即可。

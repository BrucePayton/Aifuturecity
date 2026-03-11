# GET /api/assistants 未包含新注册助手：后端修复指南

本文档面向 **ai-future-city 后端**（`backend/gateway`），说明「登记成功但列表不展示新助手」的原因、排查思路与具体修复方案。前端契约见本仓库 [frontend-api-contract.md](./frontend-api-contract.md)。

---

## 一、现象与契约

### 现象

- `POST /api/assistants/register` 返回成功（`200`，`{ ok: true, id }`）。
- 随后请求 `GET http://localhost:3001/api/assistants` 时，响应中的 `assistants` 列表**不包含**刚登记的助手。

问题归属：**后端实现**。前端已按契约调用上述两个接口。

### 契约约定

依据 [frontend-api-contract.md § GET /api/assistants](./frontend-api-contract.md) 与 § POST /api/assistants/register：

| 接口 | 说明 |
|------|------|
| `GET /api/assistants` | 助手列表（**设备 + OpenClaw 代理合并**），响应 `{ assistants: Array<{ id, name, provider, status }> }` |
| `POST /api/assistants/register` | 登记新助手，Body `{ id, name?, kind? }`，成功返回 `{ ok: true, id }` |

### 预期行为

**登记成功后，再次请求 GET /api/assistants 时，必须包含该助手**。尚未连接的设备应以 `status: "offline"` 出现在列表中。

---

## 二、可能原因（后端排查）

1. **列表只合并「已连接设备」**  
   GET 仅从「当前已连接的设备」+ OpenClaw 代理构建列表，未包含「已登记但未连接」的设备。登记接口写入了设备表，但 GET 使用的数据源或过滤条件排除了未连接设备。

2. **数据源不一致**  
   登记写入 A 存储（如 `devices` 表或注册表），而 GET 只从 B 源（如 WebSocket 连接状态、在线设备缓存）读取，导致新登记设备不在 B 中。

3. **合并逻辑过滤了离线设备**  
   合并时过滤掉 `status === 'offline'` 的项，或仅合并「在线」设备与 OpenClaw 代理，导致已登记且离线的设备被排除。

4. **缓存或过期数据**  
   GET 使用缓存或短期快照，登记后未使该数据失效或更新，导致新设备未出现在下一次 GET 中。

---

## 三、修复思路

**核心**：GET /api/assistants 的列表必须包含 **所有已登记设备**（含未连接），再与 OpenClaw 代理合并返回。

### 数据流示意

```mermaid
flowchart LR
  subgraph sources [数据源]
    reg[已登记设备表]
    conn[已连接设备或在线状态]
    oc[OpenClaw 代理]
  end
  subgraph merge [合并逻辑]
    M[合并并去重]
  end
  subgraph out [输出]
    list["assistants 数组"]
  end
  reg --> M
  conn --> M
  oc --> M
  M --> list
```

### 修复要点

1. **数据源**：GET 必须从「已登记设备」存储读取**全部**记录，不能只读「已连接」设备。
2. **status**：未连接的已登记设备应返回 `status: "offline"`；已连接的设备按实际连接状态返回 `online` 或 `offline`。
3. **provider**：登记时的 `kind` 映射为 `provider`：`pc` → `pc`，`sdk` → `sdk`，`custom` → `custom`。
4. **去重**：若同一 `id` 既在设备表又在 OpenClaw 代理中，需约定去重或优先规则（例如以设备表为准，或合并时以某一来源优先）。

---

## 四、修复步骤（后端）

1. **定位 GET /api/assistants 的实现**  
   在 ai-future-city 的 `backend/gateway` 中找到该路由的 handler（如 `handlers/assistants.ts` 或路由注册处）。

2. **确认数据流**  
   - 登记接口（POST /api/assistants/register）写入哪些表/存储；  
   - GET /api/assistants 从哪些表/存储读取；  
   - 是否对「未连接」设备做了过滤（例如只返回在线设备）。

3. **调整合并逻辑**  
   - 确保 GET 从「已登记设备」表/存储读取**全部**记录；  
   - 与 OpenClaw 代理列表合并；  
   - 未连接设备统一使用 `status: "offline"`；  
   - 按 `id` 去重（若有重叠）。

4. **联调验证**  
   - 调用 POST /api/assistants/register，确认返回 200 且 `{ ok: true, id }`；  
   - **立即**调用 GET /api/assistants，确认响应中包含该 `id`，且 `status` 为 `offline`。

---

## 五、验证示例

使用 curl 验证行为是否符合契约。

### 1. 登记新助手

```bash
curl -s -X POST http://localhost:3001/api/assistants/register \
  -H "Content-Type: application/json" \
  -d '{"id":"test-pc-001","name":"测试电脑","kind":"pc"}'
```

预期响应：`{"ok":true,"id":"test-pc-001"}`，HTTP 200。

### 2. 立即获取助手列表

```bash
curl -s http://localhost:3001/api/assistants
```

预期：响应 JSON 中 `assistants` 数组内存在一项 `id === "test-pc-001"`，且 `status` 为 `"offline"`（设备尚未连接时）。例如：

```json
{
  "assistants": [
    { "id": "test-pc-001", "name": "测试电脑", "provider": "pc", "status": "offline" }
  ]
}
```

若列表中无 `test-pc-001`，则说明 GET 未包含新登记设备，需按本文档第三节、第四节调整后端实现。

---

## 小结

- **问题**：GET /api/assistants 未包含新登记助手，与契约不符。  
- **根因方向**：GET 未从「已登记设备」完整读取，或合并时过滤了离线设备。  
- **修复方向**：GET 需合并「全部已登记设备」+ OpenClaw 代理，未连接设备以 `status: "offline"` 返回。  
- **验证**：先 register 再 GET，新助手必须出现在列表中。

# 训练场 API 对接说明

本文档面向 **主前端仓库**（AIFutureCity-Web/Aifuturecity），说明训练场后端 API 已实现情况与前端对接方式。

**后端实现位置**：ai-future-city 仓库 `backend/gateway`，参考该仓库中 `docs/backend-training-todo.md`。

---

## 一、已实现 API（可直接对接）

以下接口已在 ai-future-city 网关中实现，前端 `src/app/api/training.ts` 已按对应路径请求，配置 `VITE_GATEWAY_HTTP_URL` 后即可使用真实接口。

| 能力 | 方法 | 路径 | 说明 |
|------|------|------|------|
| TC 训练场对话 | POST | `/api/assistants/:id/training/chat/send` | 直接调用 AI 助手对话，仅 OpenClaw 助手 |
| B3 获取助手工具清单 | GET | `/api/assistants/:id/tools` | 合并 assistant config tools 与平台工具 |
| B1 聊天能力评估 | POST | `/api/assistants/:id/training/chat/evaluate` | 基于 persona 的规则评估，可后续接入 LLM |
| B4 工具测试执行 | POST | `/api/assistants/:id/training/exec/test` | 当前为 stub，可后续接入沙箱 |
| B5 工具调用灌输 | POST | `/api/assistants/:id/training/exec/inject` | 存储 schema/examples |
| B7 任务理解与拆解 | POST | `/api/assistants/:id/training/task/analyze` | 当前为 stub，可后续接入 LLM |
| B8 工具调用链生成 | POST | `/api/assistants/:id/training/task/chain` | 根据子任务与可用工具生成调用链 |
| B10 训练进度 | GET | `/api/assistants/:id/training/progress` | 获取 chat/exec/task 进度 |
| B10 训练进度 | POST | `/api/assistants/:id/training/progress` | 更新训练进度 |

---

## 二、前端可进一步完善

### 2.1 训练进度 API（B10）

`api/training.ts` 当前未封装 B10 的 GET/POST 接口，可补充：

```typescript
/** 训练进度 */
export type TrainingProgressPayload = {
  chat?: { score?: number; lastEvaluatedAt?: string };
  exec?: { passRate?: number; toolResults?: { toolId: string; passed: boolean; durationMs?: number; error?: string }[] };
  task?: { analyzedCount?: number };
};

export async function getTrainingProgress(assistantId: string): Promise<TrainingProgressPayload> {
  const res = await fetch(
    `${GATEWAY_HTTP_URL}/api/assistants/${encodeURIComponent(assistantId)}/training/progress`,
    { cache: 'no-store' }
  );
  if (!res.ok) throw new Error(`training/progress ${res.status}`);
  return res.json();
}

export async function updateTrainingProgress(
  assistantId: string,
  payload: TrainingProgressPayload
): Promise<{ ok: boolean }> {
  const res = await fetch(
    `${GATEWAY_HTTP_URL}/api/assistants/${encodeURIComponent(assistantId)}/training/progress`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  );
  if (!res.ok) throw new Error(`training/progress ${res.status}`);
  return res.json();
}
```

在训练场各面板中，可在进入时拉取进度、在评估/测试完成后更新进度，用于展示历史得分与通过率。

### 2.2 错误处理

当网关不可用时，`api/training.ts` 会 fallback 到 mock。建议：

- 区分「网关未配置」与「网关请求失败」，便于提示用户检查 `VITE_GATEWAY_HTTP_URL`
- 4xx/5xx 响应时解析 `{ ok: false, error }` 并抛出，便于 UI 展示具体错误

### 2.3 助手 ID 校验

所有训练接口依赖 `assistantId` 存在于 `GET /api/assistants` 返回的列表中。若使用不存在的 `assistantId`，后端返回 404。前端可在发起训练请求前校验助手是否在列表中。

---

## 三、请求/响应契约速查

### TC POST /api/assistants/:id/training/chat/send

**请求体**：`{ message: string; sessionKey?: string }`  
- `message` 必填，用户消息  
- `sessionKey` 可选，默认 `training-{assistantId}`  

**响应**：`{ role: "assistant"; content: string }`  

**说明**：仅对 `provider === "openclaw"` 的助手生效；非 OpenClaw 返回 501；OpenClaw 未连接返回 503。

### B3 GET /api/assistants/:id/tools

**响应**：`Array<{ id: string; name: string; category: string; source: "native"|"mcp"|"skill" }>`

### B1 POST /api/assistants/:id/training/chat/evaluate

**请求体**：`{ messages: Array<{ role: string; content: string }> }`  
**响应**：`{ passed: boolean; score: number; suggestions: string[] }`

### B4 POST /api/assistants/:id/training/exec/test

**请求体**：`{ toolId: string }`  
**响应**：`{ toolId: string; toolName: string; passed: boolean; durationMs: number; error: string|null }`

### B5 POST /api/assistants/:id/training/exec/inject

**请求体**：`{ toolId: string; schema?: string; examples?: string[] }`  
**响应**：`{ ok: true }`

### B7 POST /api/assistants/:id/training/task/analyze

**请求体**：`{ taskDescription: string }`  
**响应**：`{ summary: string; constraints: string[]; deliverables: string[]; subtasks: Array<{ id: string; description: string; dependsOn: string[] }> }`

### B8 POST /api/assistants/:id/training/task/chain

**请求体**：`{ taskId?: string; subtasks: Array<{ id: string; description: string }> }`  
**响应**：`{ steps: Array<{ subtaskId: string; toolId: string; toolName: string; inputHint: string }> }`

### B10 GET/POST /api/assistants/:id/training/progress

**GET 响应**：`{ chat: {...}; exec: {...}; task: {...} }`  
**POST 请求体**：与 GET 响应结构一致的 `{ chat?, exec?, task? }`，用于更新

---

## 四、联调步骤

1. 在 ai-future-city 根目录启动网关：`pnpm dev:backend`（默认端口 3001）。
2. 在本仓库 `.env.development` 或 `.env.local` 中设置：
   ```bash
   VITE_GATEWAY_HTTP_URL=http://localhost:3001
   ```
3. 启动前端，进入训练场页面，选择已存在的助手，调用各 API 验证。

---

## 五、后续后端迭代方向

- **B1/B7/B8**：接入 LLM 或 knowledge-service 做更智能的评估与拆解。
- **B4**：接入工具执行沙箱，实现真实工具调用测试。
- **B6**：测试用例库，为各工具定义标准测试用例。
- **B9/B11**：助手关联任务列表、训练会话管理（可选）。

/**
 * 训练场 API
 * 对接 ai-future-city backend/gateway，参考 docs/training-api-integration.md
 *
 * P0 规范：统一通过 `apiFetch` 请求网关（自动携带 JWT 与租户头），
 * 严禁在 catch 块中静默返回假成功或 Mock 数据，所有失败一律显式抛出供 UI 呈现与重试。
 */

import { apiFetch, GATEWAY_HTTP_URL } from './client';

/** 网关是否可用（支持显式 URL 或 Vite 同源代理） */
export const isGatewayConfigured = (): boolean =>
  Boolean(GATEWAY_HTTP_URL) || typeof window !== 'undefined';

// --- Types ---

export type ChatEvaluateResult = {
  passed: boolean;
  score: number;
  suggestions?: string[];
};

export type ToolTestResult = {
  toolId: string;
  toolName: string;
  passed: boolean;
  durationMs?: number;
  error?: string | null;
};

export type TaskAnalyzeResult = {
  summary: string;
  constraints: string[];
  deliverables: string[];
  subtasks: { id: string; description: string; dependsOn?: string[] }[];
};

export type TaskChainResult = {
  steps: { subtaskId: string; toolId: string; toolName: string; inputHint: string }[];
};

export type AssistantToolItem = {
  id: string;
  name: string;
  category?: string;
  source?: 'native' | 'mcp' | 'skill';
};

/** 训练进度（B10） */
export type TrainingProgressPayload = {
  chat?: { score?: number; lastEvaluatedAt?: string };
  exec?: {
    passRate?: number;
    toolResults?: { toolId: string; passed: boolean; durationMs?: number; error?: string }[];
  };
  task?: { analyzedCount?: number };
};

// --- B10: 训练进度 ---

export async function getTrainingProgress(
  assistantId: string,
): Promise<TrainingProgressPayload> {
  return apiFetch<TrainingProgressPayload>(
    `/api/assistants/${encodeURIComponent(assistantId)}/training/progress`,
    { cache: 'no-store' },
  );
}

export async function updateTrainingProgress(
  assistantId: string,
  payload: TrainingProgressPayload,
): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>(
    `/api/assistants/${encodeURIComponent(assistantId)}/training/progress`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

// --- TC: 训练场对话 ---

/** 发送消息并获取 AI 助手回复（仅 OpenClaw 助手） */
export async function sendTrainingChat(
  assistantId: string,
  message: string,
  sessionKey?: string,
): Promise<{ role: string; content: string }> {
  return apiFetch<{ role: string; content: string }>(
    `/api/assistants/${encodeURIComponent(assistantId)}/training/chat/send`,
    {
      method: 'POST',
      body: JSON.stringify({ message, sessionKey }),
    },
  );
}

// --- B1: 聊天能力评估 ---

export async function evaluateChatAbility(
  assistantId: string,
  messages: { role: string; content: string }[],
): Promise<ChatEvaluateResult> {
  return apiFetch<ChatEvaluateResult>(
    `/api/assistants/${encodeURIComponent(assistantId)}/training/chat/evaluate`,
    {
      method: 'POST',
      body: JSON.stringify({ messages }),
    },
  );
}

// --- B3: 获取助手工具列表 ---

export async function getAssistantTools(
  assistantId: string,
): Promise<AssistantToolItem[]> {
  return apiFetch<AssistantToolItem[]>(
    `/api/assistants/${encodeURIComponent(assistantId)}/tools`,
    { cache: 'no-store' },
  );
}

// --- B4: 工具测试执行 ---

export async function testToolExecution(
  assistantId: string,
  toolId: string,
): Promise<ToolTestResult> {
  return apiFetch<ToolTestResult>(
    `/api/assistants/${encodeURIComponent(assistantId)}/training/exec/test`,
    {
      method: 'POST',
      body: JSON.stringify({ toolId }),
    },
  );
}

// --- B5: 工具调用灌输 ---

export async function injectToolUsage(
  assistantId: string,
  toolId: string,
  payload: { schema?: string; examples?: string[] },
): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>(
    `/api/assistants/${encodeURIComponent(assistantId)}/training/exec/inject`,
    {
      method: 'POST',
      body: JSON.stringify({ toolId, ...payload }),
    },
  );
}

// --- B7: 任务理解与拆解 ---

export async function analyzeTask(
  assistantId: string,
  taskDescription: string,
): Promise<TaskAnalyzeResult> {
  return apiFetch<TaskAnalyzeResult>(
    `/api/assistants/${encodeURIComponent(assistantId)}/training/task/analyze`,
    {
      method: 'POST',
      body: JSON.stringify({ taskDescription }),
    },
  );
}

// --- B8: 工具调用链生成 ---

export async function generateTaskChain(
  assistantId: string,
  taskId: string,
  subtasks: { id: string; description: string }[],
): Promise<TaskChainResult> {
  return apiFetch<TaskChainResult>(
    `/api/assistants/${encodeURIComponent(assistantId)}/training/task/chain`,
    {
      method: 'POST',
      body: JSON.stringify({ taskId, subtasks }),
    },
  );
}

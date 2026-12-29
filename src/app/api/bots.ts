import { apiFetch, ApiError } from './client';
// Mirrored from Stage 1 packages/protocol/src/expert-bot.ts.
import type { NodeAvailability } from './orchestration';
import type { AgentDialectId, AgentEffortLevel } from './orchestration';

export const BOT_ADDRESS_PREFIX = 'bot:' as const;
export const BOT_SPECIALTY_MAX_LENGTH = 120 as const;
export const BOT_MEMORY_INDEX_LINE_CAP = 200 as const;
export const BOT_MEMORY_SEED_INTRO =
  'One line per fact, newest first. Longer notes go in memory/<topic>.md.' as const;
export const BOT_TOPIC_NAME_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;
export const BOT_SLUG_RE = /^[a-z0-9][a-z0-9\-]{1,47}$/;

export type ExpertBotRole =
  'super_agent' | 'specialist' | 'qa_reviewer' | 'sub_agent_template';
export type BotPermissionMode =
  'readonly' | 'workspace_write' | 'approval_required';

export interface ExpertBot {
  botId: string;
  tenantId: string;
  slug: string;
  name: string;
  role: ExpertBotRole;
  dialect: AgentDialectId;
  model?: string;
  effort?: AgentEffortLevel;
  paused: boolean;
  soulMd: string;
  specialty: string | null;
  soulRevision: number;
  memoryMd: string;
  memoryLineCount: number;
  memoryRevision: number;
  primaryNodeId?: string;
  backupNodeIds: string[];
  mcpIds: string[];
  skillIds: string[];
  permissionMode: BotPermissionMode;
  maxDailyTokens?: number;
  linkedProjectCount?: number;
  createdAt: number;
  updatedAt: number;
}

type BotSettings = Pick<
  ExpertBot,
  | 'name'
  | 'role'
  | 'dialect'
  | 'model'
  | 'effort'
  | 'paused'
  | 'primaryNodeId'
  | 'backupNodeIds'
  | 'mcpIds'
  | 'skillIds'
  | 'permissionMode'
  | 'maxDailyTokens'
>;

export type CreateExpertBotInput = Pick<
  ExpertBot,
  'slug' | 'name' | 'role' | 'dialect'
> &
  Partial<BotSettings & Pick<ExpertBot, 'soulMd' | 'memoryMd'>>;

/** Home edits use revision-checked sync. The address is stable. */
export type UpdateExpertBotInput = Partial<BotSettings>;

export interface BotMemoryTopicDoc {
  botId: string;
  topic: string;
  contentMd: string;
  revision: number;
  updatedAt: number;
}

export interface BotHomeBundle {
  bot: ExpertBot;
  topics: BotMemoryTopicDoc[];
}

export interface BotHomeCasSyncInput {
  expectedSoulRevision?: number;
  soulMd?: string;
  expectedMemoryRevision?: number;
  memoryMd?: string;
  topics?: Array<{
    topic: string;
    contentMd: string;
    expectedRevision?: number;
  }>;
}

export interface BotHomeCasSyncResult {
  ok: boolean;
  conflict?: boolean;
  conflictFields?: string[];
  bundle: BotHomeBundle;
}

export interface ProjectBotBinding {
  projectId: string;
  tenantId: string;
  botId: string;
  teamRole: ExpertBotRole;
  isPrimarySuperAgent: boolean;
  isPrimaryQaReviewer: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface BindProjectBotInput {
  botId: string;
  teamRole?: ExpertBotRole;
  isPrimarySuperAgent?: boolean;
  isPrimaryQaReviewer?: boolean;
}

export interface BotRosterEntry {
  botId: string;
  slug: string;
  address: string;
  name: string;
  role: ExpertBotRole;
  teamRole: ExpertBotRole;
  dialect: AgentDialectId;
  model?: string;
  paused: boolean;
  specialty: string | null;
  isPrimarySuperAgent: boolean;
  isPrimaryQaReviewer: boolean;
  primaryNodeId?: string;
  backupNodeIds: string[];
  activeTargetNodeId: string | null;
  availability: NodeAvailability;
  mcpCount: number;
  skillCount: number;
  memoryLineCount: number;
}

const SOUL_GUIDE =
  'Describe your specialty, responsibilities, and working style here.';

export function extractBotSpecialty(
  soul: string | null | undefined,
): string | null {
  const paragraph: string[] = [];
  for (const raw of (soul ?? '').split(/\r?\n/)) {
    const line = raw.trim();
    if (
      !line ||
      line.startsWith('#') ||
      line === SOUL_GUIDE ||
      line === BOT_MEMORY_SEED_INTRO
    ) {
      if (paragraph.length) break;
      continue;
    }
    paragraph.push(line);
  }
  const body = paragraph.join(' ');
  if (!body) return null;
  if (body.length <= BOT_SPECIALTY_MAX_LENGTH) return body;

  // Reserve room for the ellipsis and keep grapheme clusters intact.
  let prefix = '';
  for (const { segment } of new Intl.Segmenter().segment(body)) {
    if (prefix.length + segment.length >= BOT_SPECIALTY_MAX_LENGTH) break;
    prefix += segment;
  }
  const boundary = prefix.lastIndexOf(' ');
  if (boundary > prefix.length / 2 && body[prefix.length] !== ' ') {
    prefix = prefix.slice(0, boundary);
  }
  return prefix.trimEnd() + '…';
}

export function loadedBotMemoryLines(
  text: string,
  cap: number = BOT_MEMORY_INDEX_LINE_CAP,
): { lines: string[]; omitted: number; totalLines: number } {
  const all = text.split(/\r\n?|\n/);
  if (all.at(-1) === '') all.pop();
  const lines = all.slice(0, Math.max(0, cap));
  return { lines, omitted: all.length - lines.length, totalLines: all.length };
}

export const botRoles = {
  super_agent: 'Super Agent',
  specialist: 'Specialist',
  qa_reviewer: 'QA Reviewer',
  sub_agent_template: 'Sub-Agent Template',
} satisfies Record<ExpertBotRole, string>;

const botPath = (id: string) => '/api/bots/' + encodeURIComponent(id);
const projectPath = (id: string) => '/api/projects/' + encodeURIComponent(id);
const read = { cache: 'no-store' } as const;
type BotResponse = { ok: true; bot: ExpertBot };
type Removed = { ok: true; botId: string };
export const listExpertBots = () =>
  apiFetch<{ ok: true; bots: ExpertBot[] }>('/api/bots', read);
export const getExpertBot = (id: string) =>
  apiFetch<BotResponse>(botPath(id), read);
export const createExpertBot = (input: CreateExpertBotInput) =>
  apiFetch<BotResponse>('/api/bots', {
    method: 'POST',
    body: JSON.stringify(input),
  });
export const updateExpertBot = (id: string, input: UpdateExpertBotInput) =>
  apiFetch<BotResponse>(botPath(id), {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
export const deleteExpertBot = (id: string) =>
  apiFetch<Removed>(botPath(id), { method: 'DELETE' });
export const getBotHome = (id: string) =>
  apiFetch<{ ok: true; bundle: BotHomeBundle }>(botPath(id) + '/home', read);
export async function syncBotHomeCas(id: string, input: BotHomeCasSyncInput) {
  try {
    return await apiFetch<BotHomeCasSyncResult>(botPath(id) + '/sync', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) {
      const data = error.details as BotHomeCasSyncResult | undefined;
      if (
        data?.ok === false &&
        data.conflict === true &&
        Array.isArray(data.conflictFields) &&
        data.bundle?.bot?.botId === id &&
        Array.isArray(data.bundle.topics)
      )
        return data;
    }
    throw error;
  }
}
export const listProjectBots = (id: string) =>
  apiFetch<{ ok: true; bindings: ProjectBotBinding[] }>(
    projectPath(id) + '/bots',
    read,
  );
export const bindProjectBot = (id: string, input: BindProjectBotInput) =>
  apiFetch<{ ok: true; binding: ProjectBotBinding }>(
    projectPath(id) + '/bots',
    { method: 'POST', body: JSON.stringify(input) },
  );
export const unbindProjectBot = (id: string, botId: string) =>
  apiFetch<Removed>(
    projectPath(id) + '/bots?botId=' + encodeURIComponent(botId),
    { method: 'DELETE' },
  );
export const getProjectRoster = (id: string) =>
  apiFetch<{ ok: true; roster: BotRosterEntry[] }>(
    projectPath(id) + '/roster',
    read,
  );

export interface BotMemoryTidyUpInput {
  lineCap?: number;
  dryRun?: boolean;
}

export interface BotMemoryTidyUpResult {
  ok: true;
  botId: string;
  beforeLines: number;
  afterLines: number;
  deduplicatedCount: number;
  archivedTopics: Array<{ topic: string; count: number }>;
  memoryRevision: number;
  memoryMd: string;
}

export function tidyUpBotMemory(botId: string, input: BotMemoryTidyUpInput = {}) {
  return apiFetch<BotMemoryTidyUpResult>(botPath(botId) + '/tidy-up', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

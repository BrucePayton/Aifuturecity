import type { AssetVisibility, SkillAsset } from './assets';
import { apiFetch } from './client';
import { wsHub } from './ws-hub';

/**
 * AIFutureCity Experience Compounding Flywheel Client (`/api/experiences/*` & Training Ground Loop)
 *
 * Aligned 1:1 with `@aifc/protocol/experience` SSOT.
 * All requests go through unified `apiFetch` (JWT + `X-Tenant-Id` + explicit `ApiError` propagation,
 * zero silent mock fallback).
 */

export type ExperienceStatus = 'active' | 'archived';

export const EXPERIENCE_STATUSES: readonly ExperienceStatus[] = [
  'active',
  'archived',
] as const;

export interface ExperienceEntry {
  id: string;
  tenantId: string;
  /** Repository match pattern (e.g. `"ai-future-city"`, `"Aifuturecity"`, or `"*"`). */
  repoPattern: string;
  /** Target agent dialect identifier (e.g. `"gemini"`, `"codex"`, `"claude-code"`, or `"*"`). */
  dialect: string;
  title: string;
  rootCause: string;
  solution: string;
  pitfalls: string[];
  tags: string[];
  sourceRunId?: string;
  sourceTaskId?: string;
  sourceDispatchId?: string;
  commitSha?: string;
  /** True when distilled from a task that failed at least one QA/execution attempt before converging. */
  reworkRecovered: boolean;
  /** Cumulative number of times this experience was recalled and mounted/applied. */
  hitCount: number;
  /** Quality/helpfulness score used as a hybrid retrieval prior boost. */
  helpfulScore: number;
  status: ExperienceStatus;
  createdAt: number;
  updatedAt: number;
}

export interface CreateExperienceInput {
  id?: string;
  tenantId?: string;
  repoPattern?: string;
  dialect?: string;
  title: string;
  rootCause: string;
  solution: string;
  pitfalls?: string[];
  tags?: string[];
  sourceRunId?: string;
  sourceTaskId?: string;
  sourceDispatchId?: string;
  commitSha?: string;
  reworkRecovered?: boolean;
  hitCount?: number;
  helpfulScore?: number;
  status?: ExperienceStatus;
}

export interface UpdateExperienceInput {
  repoPattern?: string;
  dialect?: string;
  title?: string;
  rootCause?: string;
  solution?: string;
  pitfalls?: string[];
  tags?: string[];
  reworkRecovered?: boolean;
  helpfulScore?: number;
  status?: ExperienceStatus;
}

export interface DistillExperienceInput {
  tenantId?: string;
  runId?: string;
  taskId?: string;
  dispatchId?: string;
  repoPattern?: string;
  dialect?: string;
  taskTitle: string;
  taskTarget?: string;
  summary: string;
  changedFiles?: string[];
  gateCommand?: string;
  gatePassed?: boolean;
  commitSha?: string;
  reworkCount?: number;
  previousFailureSummary?: string;
  memoryRuleExtracted?: string;
  tags?: string[];
}

export interface ExperienceSearchQuery {
  tenantId?: string;
  query: string;
  repo?: string;
  dialect?: string;
  tags?: string[];
  status?: ExperienceStatus;
  reworkOnly?: boolean;
  topK?: number;
  minScore?: number;
  recordHit?: boolean;
}

export interface ExperienceSearchHit {
  entry: ExperienceEntry;
  score: number;
  matchReasons: string[];
}

export interface MountedExperienceItem {
  id: string;
  title: string;
  rootCause: string;
  solution: string;
  pitfalls: string[];
  tags: string[];
  score?: number;
}

export interface TrainingExperienceCase {
  caseId: string;
  experienceId: string;
  title: string;
  scenarioPrompt: string;
  expectedPitfallsToAvoid: string[];
  referenceSolution: string;
  dialect: string;
  reworkRecovered: boolean;
}

export interface ListExperiencesFilter {
  tenantId?: string;
  repo?: string;
  dialect?: string;
  tag?: string;
  status?: ExperienceStatus;
  reworkOnly?: boolean;
  search?: string;
  limit?: number;
  offset?: number;
}

export interface ListExperiencesResponse {
  ok: true;
  items: ExperienceEntry[];
  total: number;
}

export interface SearchExperiencesResponse {
  ok: true;
  query: string;
  hits: ExperienceSearchHit[];
}

export interface DistillExperienceResponse {
  ok: true;
  entry: ExperienceEntry;
  deduplicated?: boolean;
}

export interface ExperienceHitFeedbackInput {
  helpful?: boolean;
  deltaScore?: number;
  runId?: string;
  taskId?: string;
  dispatchId?: string;
}

export interface ListTrainingExperienceCasesResponse {
  ok: true;
  assistantId: string;
  cases: TrainingExperienceCase[];
}

export interface ExperienceDistilledEventData {
  entry?: ExperienceEntry;
  experienceId?: string;
  id?: string;
  title?: string;
  runId?: string;
  taskId?: string;
  dispatchId?: string;
  reworkRecovered?: boolean;
  deduplicated?: boolean;
}

function buildListExperiencesQuery(filter?: ListExperiencesFilter): string {
  if (!filter) return '';
  const params = new URLSearchParams();
  if (filter.tenantId) params.set('tenantId', filter.tenantId);
  if (filter.repo && filter.repo.trim()) params.set('repo', filter.repo.trim());
  if (filter.dialect && filter.dialect.trim()) {
    params.set('dialect', filter.dialect.trim());
  }
  if (filter.tag && filter.tag.trim()) params.set('tag', filter.tag.trim());
  if (filter.status) params.set('status', filter.status);
  if (filter.reworkOnly) params.set('reworkOnly', 'true');
  if (filter.search && filter.search.trim()) {
    params.set('search', filter.search.trim());
  }
  if (typeof filter.limit === 'number') {
    params.set('limit', String(filter.limit));
  }
  if (typeof filter.offset === 'number') {
    params.set('offset', String(filter.offset));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export async function listExperiences(
  filter?: ListExperiencesFilter,
): Promise<ListExperiencesResponse> {
  const qs = buildListExperiencesQuery(filter);
  const res = await apiFetch<ListExperiencesResponse>(`/api/experiences${qs}`, {
    cache: 'no-store',
  });
  const items = Array.isArray(res?.items) ? res.items : [];
  return {
    ok: true,
    items,
    total: typeof res?.total === 'number' ? res.total : items.length,
  };
}

export async function getExperience(id: string): Promise<ExperienceEntry> {
  const res = await apiFetch<{ ok: true; entry: ExperienceEntry }>(
    `/api/experiences/${encodeURIComponent(id)}`,
    { cache: 'no-store' },
  );
  return res.entry;
}

export async function createExperience(
  input: CreateExperienceInput,
): Promise<ExperienceEntry> {
  const res = await apiFetch<{ ok: true; entry: ExperienceEntry }>(
    '/api/experiences',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
  return res.entry;
}

export async function updateExperience(
  id: string,
  input: UpdateExperienceInput,
): Promise<ExperienceEntry> {
  const res = await apiFetch<{ ok: true; entry: ExperienceEntry }>(
    `/api/experiences/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    },
  );
  return res.entry;
}

export async function deleteExperience(
  id: string,
  options?: { hard?: boolean },
): Promise<{ id: string }> {
  const qs = options?.hard ? '?hard=true' : '';
  const res = await apiFetch<{ ok: true; id: string }>(
    `/api/experiences/${encodeURIComponent(id)}${qs}`,
    {
      method: 'DELETE',
    },
  );
  return { id: res?.id ?? id };
}

export async function searchExperiences(
  query: ExperienceSearchQuery,
): Promise<SearchExperiencesResponse> {
  const params = new URLSearchParams();
  params.set('query', query.query);
  if (query.tenantId) params.set('tenantId', query.tenantId);
  if (query.repo && query.repo.trim()) params.set('repo', query.repo.trim());
  if (query.dialect && query.dialect.trim()) {
    params.set('dialect', query.dialect.trim());
  }
  if (query.tags && query.tags.length > 0) {
    params.set('tags', query.tags.join(','));
  }
  if (query.status) params.set('status', query.status);
  if (query.reworkOnly) params.set('reworkOnly', 'true');
  if (typeof query.topK === 'number') params.set('topK', String(query.topK));
  if (typeof query.minScore === 'number') {
    params.set('minScore', String(query.minScore));
  }
  if (query.recordHit) params.set('recordHit', 'true');

  const res = await apiFetch<SearchExperiencesResponse>(
    `/api/experiences/search?${params.toString()}`,
    { cache: 'no-store' },
  );
  return {
    ok: true,
    query: typeof res?.query === 'string' ? res.query : query.query,
    hits: Array.isArray(res?.hits) ? res.hits : [],
  };
}

export async function distillExperience(
  input: DistillExperienceInput,
): Promise<DistillExperienceResponse> {
  return apiFetch<DistillExperienceResponse>('/api/experiences/distill', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function recordExperienceHit(
  id: string,
  input: ExperienceHitFeedbackInput = {},
): Promise<ExperienceEntry> {
  const res = await apiFetch<{ ok: true; entry: ExperienceEntry }>(
    `/api/experiences/${encodeURIComponent(id)}/hit`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
  return res.entry;
}

export async function listTrainingExperienceCases(
  assistantId: string,
  options?: {
    dialect?: string;
    reworkOnly?: boolean;
    limit?: number;
  },
): Promise<ListTrainingExperienceCasesResponse> {
  const params = new URLSearchParams();
  if (options?.dialect && options.dialect.trim()) {
    params.set('dialect', options.dialect.trim());
  }
  if (options?.reworkOnly) {
    params.set('reworkOnly', 'true');
  }
  if (typeof options?.limit === 'number') {
    params.set('limit', String(options.limit));
  }
  const qs = params.toString() ? `?${params.toString()}` : '';
  const res = await apiFetch<ListTrainingExperienceCasesResponse>(
    `/api/assistants/${encodeURIComponent(assistantId)}/training/experience-cases${qs}`,
    { cache: 'no-store' },
  );
  return {
    ok: true,
    assistantId:
      typeof res?.assistantId === 'string' ? res.assistantId : assistantId,
    cases: Array.isArray(res?.cases) ? res.cases : [],
  };
}

export const getTrainingExperienceCases = listTrainingExperienceCases;

/**
 * 订阅网关自动蒸馏新防坑经验事件 `experience.distilled`
 */
export function subscribeExperienceDistilled(
  onDistilled: (data: ExperienceDistilledEventData) => void,
): () => void {
  return wsHub.subscribe<ExperienceDistilledEventData>(
    'experience.distilled',
    (payload) => {
      if (payload && typeof payload === 'object') {
        onDistilled(payload);
      }
    },
  );
}

export interface CrystallizeSkillInput {
  namespace?: string;
  name?: string;
  version?: string;
  visibility?: AssetVisibility;
  autoBindBotIds?: string[];
}

export interface CrystallizeSkillResponse {
  ok: true;
  skill: SkillAsset;
  sourceExperienceId: string;
  boundBotIds: string[];
}

export function crystallizeExperienceToSkill(experienceId: string, input: CrystallizeSkillInput = {}) {
  return apiFetch<CrystallizeSkillResponse>(
    `/api/experiences/${encodeURIComponent(experienceId)}/crystallize-skill`,
    { method: 'POST', body: JSON.stringify(input) },
  );
}

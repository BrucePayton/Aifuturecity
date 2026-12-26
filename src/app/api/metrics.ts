import { apiFetch } from './client';
import type { ExperienceEntry } from './experiences';

/**
 * AIFutureCity Verifiable Engineering Efficiency & Observability Metrics Client (`/api/metrics/*`)
 *
 * Aligned 1:1 with `@aifc/protocol/metrics` SSOT.
 * All requests go through unified `apiFetch` (JWT + `X-Tenant-Id` + explicit `ApiError` propagation,
 * zero silent mock fallback).
 */

export type MetricsTimeRange = '24h' | '7d' | '30d';

export const METRICS_TIME_RANGES: readonly MetricsTimeRange[] = [
  '24h',
  '7d',
  '30d',
] as const;

export interface PlatformNodeMetrics {
  totalNodes: number;
  onlineNodes: number;
  idleReadyNodes: number;
  busyNodes: number;
  effectiveUtilizationPct: number;
  idleWindowSharePct: number;
  totalPreemptions: number;
}

export interface PlatformDeliveryMetrics {
  totalRuns: number;
  settledTasks: number;
  failedTasks: number;
  totalDispatches: number;
  avgDeliveryDurationMs: number;
  firstPassQaRatePct: number;
  reworkRecoveryRatePct: number;
  zeroConflictMergeRatePct: number;
}

export interface PlatformReuseMetrics {
  activeMcpAssets: number;
  activeSkillAssets: number;
  totalAssetMounts: number;
  totalExperiences: number;
  reworkRecoveredExperiences: number;
  totalExperienceHits: number;
}

export interface PlatformAssistantMetrics {
  totalAssistants: number;
  onlineAssistants: number;
  activeSessions: number;
}

export interface PlatformMetricsOverview {
  range: MetricsTimeRange;
  generatedAt: number;
  nodes: PlatformNodeMetrics;
  delivery: PlatformDeliveryMetrics;
  reuse: PlatformReuseMetrics;
  assistants: PlatformAssistantMetrics;
}

export interface MetricsTimeseriesPoint {
  bucketLabel: string;
  timestamp: number;
  dispatchesCount: number;
  settledCount: number;
  reworkCount: number;
  experienceHits: number;
  avgUtilizationPct: number;
}

export type EvolutionInsightCategory =
  | 'tool'
  | 'skill'
  | 'experience'
  | 'schedule';

export const EVOLUTION_INSIGHT_CATEGORIES: readonly EvolutionInsightCategory[] =
  ['tool', 'skill', 'experience', 'schedule'] as const;

export type EvolutionInsightImpact = 'high' | 'medium' | 'low';

export const EVOLUTION_INSIGHT_IMPACTS: readonly EvolutionInsightImpact[] = [
  'high',
  'medium',
  'low',
] as const;

export interface EvolutionInsightCard {
  id: string;
  category: EvolutionInsightCategory;
  impact: EvolutionInsightImpact;
  targetName: string;
  title: string;
  description: string;
  metricLabel: string;
  actionPath: string;
}

export interface DialectRadarPoint {
  dialect: string;
  dispatchesCount: number;
  firstPassQaRatePct: number;
  reworkRecoveryRatePct: number;
  zeroConflictMergeRatePct: number;
  experienceReuseRatePct: number;
  overallScore: number;
}

export interface DomainBreakdownItem {
  domain: string;
  tasksCount: number;
  settledCount: number;
  reworkRatePct: number;
  experienceHits: number;
  sharePct: number;
}

export interface PlatformInsightsPayload {
  generatedAt: number;
  source?: 'recommendation-service' | 'gateway-builtin';
  evolutionCards: EvolutionInsightCard[];
  dialectRadar: DialectRadarPoint[];
  domainBreakdown: DomainBreakdownItem[];
  topExperiences: ExperienceEntry[];
}

export type AuditEventCategory =
  | 'node'
  | 'dispatch'
  | 'qa'
  | 'asset'
  | 'experience'
  | 'auth';

export const AUDIT_EVENT_CATEGORIES: readonly AuditEventCategory[] = [
  'node',
  'dispatch',
  'qa',
  'asset',
  'experience',
  'auth',
] as const;

export type AuditEventSeverity = 'info' | 'warn' | 'error';

export interface AuditEventRecord {
  id: string;
  tenantId: string;
  category: AuditEventCategory;
  action: string;
  severity: AuditEventSeverity;
  actorId?: string;
  runId?: string;
  taskId?: string;
  dispatchId?: string;
  nodeId?: string;
  summary: string;
  metadata?: Record<string, unknown>;
  createdAt: number;
}

export interface PlatformMetricsOverviewResponse {
  ok: true;
  overview: PlatformMetricsOverview;
}

export interface MetricsTimeseriesResponse {
  ok: true;
  range: MetricsTimeRange;
  points: MetricsTimeseriesPoint[];
}

export interface PlatformInsightsResponse {
  ok: true;
  insights: PlatformInsightsPayload;
}

export interface ListAuditEventsFilter {
  tenantId?: string;
  category?: AuditEventCategory;
  runId?: string;
  nodeId?: string;
  limit?: number;
  offset?: number;
}

export interface ListAuditEventsResponse {
  ok: true;
  items: AuditEventRecord[];
  total: number;
}

export async function getMetricsOverview(
  range: MetricsTimeRange = '7d',
  options?: { tenantId?: string },
): Promise<PlatformMetricsOverview> {
  const params = new URLSearchParams();
  params.set('range', range);
  if (options?.tenantId) {
    params.set('tenantId', options.tenantId);
  }
  const res = await apiFetch<PlatformMetricsOverviewResponse>(
    `/api/metrics/overview?${params.toString()}`,
    { cache: 'no-store' },
  );
  return res.overview;
}

export async function getMetricsTimeseries(
  range: MetricsTimeRange = '7d',
  options?: { tenantId?: string },
): Promise<MetricsTimeseriesResponse> {
  const params = new URLSearchParams();
  params.set('range', range);
  if (options?.tenantId) {
    params.set('tenantId', options.tenantId);
  }
  const res = await apiFetch<MetricsTimeseriesResponse>(
    `/api/metrics/timeseries?${params.toString()}`,
    { cache: 'no-store' },
  );
  return {
    ok: true,
    range: res?.range ?? range,
    points: Array.isArray(res?.points) ? res.points : [],
  };
}

export async function getMetricsInsights(options?: {
  assistantId?: string;
  tenantId?: string;
}): Promise<PlatformInsightsPayload> {
  const params = new URLSearchParams();
  if (options?.assistantId) {
    params.set('assistantId', options.assistantId);
  }
  if (options?.tenantId) {
    params.set('tenantId', options.tenantId);
  }
  const qs = params.toString() ? `?${params.toString()}` : '';
  const res = await apiFetch<PlatformInsightsResponse>(
    `/api/metrics/insights${qs}`,
    { cache: 'no-store' },
  );
  const insights = res.insights;
  return {
    generatedAt:
      typeof insights?.generatedAt === 'number'
        ? insights.generatedAt
        : Date.now(),
    source: insights?.source,
    evolutionCards: Array.isArray(insights?.evolutionCards)
      ? insights.evolutionCards
      : [],
    dialectRadar: Array.isArray(insights?.dialectRadar)
      ? insights.dialectRadar
      : [],
    domainBreakdown: Array.isArray(insights?.domainBreakdown)
      ? insights.domainBreakdown
      : [],
    topExperiences: Array.isArray(insights?.topExperiences)
      ? insights.topExperiences
      : [],
  };
}

export async function getAuditLogs(
  filter?: ListAuditEventsFilter,
): Promise<ListAuditEventsResponse> {
  const params = new URLSearchParams();
  if (filter?.tenantId) params.set('tenantId', filter.tenantId);
  if (filter?.category) params.set('category', filter.category);
  if (filter?.runId) params.set('runId', filter.runId);
  if (filter?.nodeId) params.set('nodeId', filter.nodeId);
  if (typeof filter?.limit === 'number') {
    params.set('limit', String(filter.limit));
  }
  if (typeof filter?.offset === 'number') {
    params.set('offset', String(filter.offset));
  }
  const qs = params.toString() ? `?${params.toString()}` : '';
  const res = await apiFetch<ListAuditEventsResponse>(
    `/api/metrics/audit-logs${qs}`,
    { cache: 'no-store' },
  );
  const items = Array.isArray(res?.items) ? res.items : [];
  return {
    ok: true,
    items,
    total: typeof res?.total === 'number' ? res.total : items.length,
  };
}

export const listAuditLogs = getAuditLogs;

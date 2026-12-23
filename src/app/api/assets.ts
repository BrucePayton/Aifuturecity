import { apiFetch } from './client';

/**
 * AIFutureCity Enterprise MCP & Skills Asset Registry Client (`/api/assets/mcp` & `/api/assets/skills`)
 *
 * Aligned with `@aifc/protocol/assets` SSOT.
 * All requests go through unified `apiFetch` (JWT + `X-Tenant-Id` + explicit `ApiError` propagation).
 */

export type AssetVisibility = 'tenant' | 'team' | 'public';

export const ASSET_VISIBILITIES: readonly AssetVisibility[] = [
  'tenant',
  'team',
  'public',
] as const;

export type AssetStatus = 'active' | 'deprecated';

export const ASSET_STATUSES: readonly AssetStatus[] = [
  'active',
  'deprecated',
] as const;

export type McpTransportType = 'stdio' | 'sse' | 'http';

export const MCP_TRANSPORT_TYPES: readonly McpTransportType[] = [
  'stdio',
  'sse',
  'http',
] as const;

export interface McpAsset {
  id: string;
  tenantId: string;
  namespace: string;
  name: string;
  version: string;
  description: string;
  transport: McpTransportType;
  command?: string;
  args?: string[];
  url?: string;
  /**
   * Secret/environment variable name references ONLY (e.g. `["GITHUB_TOKEN"]`).
   * Plaintext secret values or `KEY=VALUE` pairs are strictly rejected by gateway (`400 INVALID_ENV_REF`).
   */
  envRefs: string[];
  visibility: AssetVisibility;
  tags: string[];
  status: AssetStatus;
  createdAt: number;
  updatedAt: number;
}

export interface SkillAsset {
  id: string;
  tenantId: string;
  namespace: string;
  name: string;
  version: string;
  description: string;
  contentMd: string;
  visibility: AssetVisibility;
  tags: string[];
  status: AssetStatus;
  createdAt: number;
  updatedAt: number;
}

export interface MountedMcpAsset {
  id: string;
  namespace: string;
  name: string;
  version: string;
  transport: McpTransportType;
  command?: string;
  args?: string[];
  url?: string;
  envRefs: string[];
}

export interface MountedSkillAsset {
  id: string;
  namespace: string;
  name: string;
  version: string;
  description?: string;
  contentMd: string;
}

export interface MountedDispatchAssets {
  mcpServers: MountedMcpAsset[];
  skills: MountedSkillAsset[];
}

export interface MountedAssetIds {
  mcpIds?: string[];
  skillIds?: string[];
}

export interface CreateMcpAssetInput {
  id?: string;
  tenantId?: string;
  namespace: string;
  name: string;
  version?: string;
  description?: string;
  transport: McpTransportType;
  command?: string;
  args?: string[];
  url?: string;
  envRefs?: string[];
  visibility?: AssetVisibility;
  tags?: string[];
  status?: AssetStatus;
}

export interface UpdateMcpAssetInput {
  namespace?: string;
  name?: string;
  version?: string;
  description?: string;
  transport?: McpTransportType;
  command?: string;
  args?: string[];
  url?: string;
  envRefs?: string[];
  visibility?: AssetVisibility;
  tags?: string[];
  status?: AssetStatus;
}

export interface CreateSkillAssetInput {
  id?: string;
  tenantId?: string;
  namespace: string;
  name: string;
  version?: string;
  description?: string;
  contentMd: string;
  visibility?: AssetVisibility;
  tags?: string[];
  status?: AssetStatus;
}

export interface UpdateSkillAssetInput {
  namespace?: string;
  name?: string;
  version?: string;
  description?: string;
  contentMd?: string;
  visibility?: AssetVisibility;
  tags?: string[];
  status?: AssetStatus;
}

export interface ListMcpAssetsResponse {
  ok: true;
  items: McpAsset[];
  total: number;
}

export interface ListSkillAssetsResponse {
  ok: true;
  items: SkillAsset[];
  total: number;
}

export interface AssetListQuery {
  tenantId?: string;
  visibility?: AssetVisibility;
  status?: AssetStatus;
  tag?: string;
  search?: string;
  limit?: number;
  offset?: number;
}

function buildAssetQueryString(query?: AssetListQuery): string {
  if (!query) return '';
  const params = new URLSearchParams();
  if (query.tenantId) params.set('tenantId', query.tenantId);
  if (query.visibility) params.set('visibility', query.visibility);
  if (query.status) params.set('status', query.status);
  if (query.tag && query.tag.trim()) params.set('tag', query.tag.trim());
  if (query.search && query.search.trim()) params.set('search', query.search.trim());
  if (typeof query.limit === 'number') params.set('limit', String(query.limit));
  if (typeof query.offset === 'number') params.set('offset', String(query.offset));
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

// ============================================================================
// MCP Assets CRUD (`/api/assets/mcp`)
// ============================================================================

export async function listMcpAssets(
  query?: AssetListQuery,
): Promise<ListMcpAssetsResponse> {
  const qs = buildAssetQueryString(query);
  const res = await apiFetch<ListMcpAssetsResponse>(`/api/assets/mcp${qs}`, {
    cache: 'no-store',
  });
  return {
    ok: true,
    items: Array.isArray(res?.items) ? res.items : [],
    total: typeof res?.total === 'number' ? res.total : (res?.items?.length ?? 0),
  };
}

export async function getMcpAsset(id: string): Promise<McpAsset> {
  const res = await apiFetch<{ ok: true; asset: McpAsset }>(
    `/api/assets/mcp/${encodeURIComponent(id)}`,
    { cache: 'no-store' },
  );
  return res.asset;
}

export async function createMcpAsset(
  input: CreateMcpAssetInput,
): Promise<McpAsset> {
  const res = await apiFetch<{ ok: true; asset: McpAsset }>('/api/assets/mcp', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return res.asset;
}

export async function updateMcpAsset(
  id: string,
  input: UpdateMcpAssetInput,
): Promise<McpAsset> {
  const res = await apiFetch<{ ok: true; asset: McpAsset }>(
    `/api/assets/mcp/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    },
  );
  return res.asset;
}

export async function deleteMcpAsset(
  id: string,
  options?: { hard?: boolean },
): Promise<{ id: string; deleted?: boolean }> {
  const qs = options?.hard ? '?hard=true' : '';
  const res = await apiFetch<{ ok: true; id: string; deleted?: boolean }>(
    `/api/assets/mcp/${encodeURIComponent(id)}${qs}`,
    {
      method: 'DELETE',
    },
  );
  return { id: res.id, deleted: res.deleted };
}

// ============================================================================
// Skill Assets CRUD (`/api/assets/skills`)
// ============================================================================

export async function listSkillAssets(
  query?: AssetListQuery,
): Promise<ListSkillAssetsResponse> {
  const qs = buildAssetQueryString(query);
  const res = await apiFetch<ListSkillAssetsResponse>(`/api/assets/skills${qs}`, {
    cache: 'no-store',
  });
  return {
    ok: true,
    items: Array.isArray(res?.items) ? res.items : [],
    total: typeof res?.total === 'number' ? res.total : (res?.items?.length ?? 0),
  };
}

export async function getSkillAsset(id: string): Promise<SkillAsset> {
  const res = await apiFetch<{ ok: true; asset: SkillAsset }>(
    `/api/assets/skills/${encodeURIComponent(id)}`,
    { cache: 'no-store' },
  );
  return res.asset;
}

export async function createSkillAsset(
  input: CreateSkillAssetInput,
): Promise<SkillAsset> {
  const res = await apiFetch<{ ok: true; asset: SkillAsset }>(
    '/api/assets/skills',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
  return res.asset;
}

export async function updateSkillAsset(
  id: string,
  input: UpdateSkillAssetInput,
): Promise<SkillAsset> {
  const res = await apiFetch<{ ok: true; asset: SkillAsset }>(
    `/api/assets/skills/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    },
  );
  return res.asset;
}

export async function deleteSkillAsset(
  id: string,
  options?: { hard?: boolean },
): Promise<{ id: string; deleted?: boolean }> {
  const qs = options?.hard ? '?hard=true' : '';
  const res = await apiFetch<{ ok: true; id: string; deleted?: boolean }>(
    `/api/assets/skills/${encodeURIComponent(id)}${qs}`,
    {
      method: 'DELETE',
    },
  );
  return { id: res.id, deleted: res.deleted };
}

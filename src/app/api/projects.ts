import { apiFetch } from './client';

export type GitProviderKind = 'none' | 'github' | 'gitlab' | 'gitea';
export type ProjectAccessPolicy = 'tenant_open' | 'team_only' | 'allowlist';
export type ProjectSpaceStatus = 'active' | 'archived';

export interface ProjectSpace {
  projectId: string;
  tenantId: string;
  slug: string;
  name: string;
  description: string;
  repoUrl: string;
  gitProvider?: GitProviderKind;
  gitApiBaseUrl?: string;
  gitRepoPath?: string;
  workspaceMode?: import('./enterprise').ProjectWorkspaceMode;
  outboundAllowedDomains?: string[];
  dailyTokenBudget?: number | null;
  gitTokenEnvRef?: string;
  autoCreatePr?: boolean;
  defaultBranch: string;
  defaultGateCommand: string;
  defaultMcpIds: string[];
  defaultSkillIds: string[];
  contextDocMd: string;
  accessPolicy: ProjectAccessPolicy;
  allowedNodeIds: string[];
  requireQaReview?: boolean;
  allowAutoMerge: boolean;
  publishPrBranchPrefix: string;
  status: ProjectSpaceStatus;
  createdAt: number;
  updatedAt: number;
}

type ProjectSpaceFields = Omit<
  ProjectSpace,
  'projectId' | 'tenantId' | 'createdAt' | 'updatedAt'
>;

export type CreateProjectSpaceInput = Pick<
  ProjectSpaceFields,
  'slug' | 'name' | 'repoUrl'
> &
  Partial<Omit<ProjectSpaceFields, 'slug' | 'name' | 'repoUrl' | 'status'>>;

export type UpdateProjectSpaceInput = Partial<ProjectSpaceFields>;

export interface ListProjectSpacesResponse {
  ok: true;
  projects: ProjectSpace[];
}

export interface CreatePairingCodeInput {
  label?: string;
  allowedProjectIds?: string[];
}

export interface CreatePairingCodeResponse {
  ok: true;
  code: string;
  expiresAt: number;
  joinCommand: string;
}

export interface NodeCredentialSummary {
  nodeId: string;
  tenantId: string;
  label?: string;
  revoked: boolean;
  revokedAt?: number;
  createdAt: number;
  lastUsedAt?: number;
}

export interface DetectedAgentInfo {
  dialect: string;
  binary: string;
  version?: string;
  available: boolean;
  supportsNonInteractive: boolean;
}

type ProjectResponse = { ok: true; project: ProjectSpace };
const projectPath = (id: string) => '/api/projects/' + encodeURIComponent(id);

export function listProjectSpaces(filter?: { status?: ProjectSpaceStatus }) {
  const query = filter?.status ? '?status=' + filter.status : '';
  return apiFetch<ListProjectSpacesResponse>('/api/projects' + query, {
    cache: 'no-store',
  });
}

export function getProjectSpace(id: string) {
  return apiFetch<ProjectResponse>(projectPath(id), { cache: 'no-store' });
}

export function createProjectSpace(input: CreateProjectSpaceInput) {
  return apiFetch<ProjectResponse>('/api/projects', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateProjectSpace(id: string, input: UpdateProjectSpaceInput) {
  return apiFetch<ProjectResponse>(projectPath(id), {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function archiveProjectSpace(id: string) {
  return apiFetch<ProjectResponse>(projectPath(id), { method: 'DELETE' });
}

export function createNodePairingCode(input: CreatePairingCodeInput = {}) {
  return apiFetch<CreatePairingCodeResponse>('/api/nodes/pairing-codes', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function revokeNodeCredential(nodeId: string) {
  return apiFetch<{ ok: true; credential: NodeCredentialSummary }>(
    '/api/nodes/' + encodeURIComponent(nodeId) + '/revoke',
    { method: 'POST' },
  );
}

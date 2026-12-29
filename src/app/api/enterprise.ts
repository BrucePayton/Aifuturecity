import { apiFetch } from "./client";
// Gateway protocol 56bd252 · enterprise contracts
function isMember<T extends string>(
  values: readonly T[],
  value: unknown,
): value is T {
  return (
    typeof value === "string" && (values as readonly string[]).includes(value)
  );
}

export type EnterpriseRole =
  "org_admin" | "project_owner" | "developer" | "node_contributor";

export const ENTERPRISE_ROLES: readonly EnterpriseRole[] = [
  "org_admin",
  "project_owner",
  "developer",
  "node_contributor",
] as const;

export function isEnterpriseRole(value: unknown): value is EnterpriseRole {
  return isMember(ENTERPRISE_ROLES, value);
}

export function normalizeEnterpriseRole(raw: unknown): EnterpriseRole {
  switch (raw) {
    case "org_admin":
    case "admin":
    case "superadmin":
      return "org_admin";
    case "project_owner":
    case "owner":
    case "lead":
      return "project_owner";
    case "node_contributor":
    case "node":
    case "contributor":
      return "node_contributor";
    default:
      return "developer";
  }
}

const ALL_PERMISSIONS = [
  "org:manage",
  "project:write",
  "project:delete",
  "project:read",
  "run:dispatch",
  "run:approve",
  "workspace:hosted",
  "artifact:write",
  "artifact:read",
  "node:pair",
  "node:revoke",
  "bot:write",
  "bot:read",
  "asset:write",
  "metrics:read",
] as const;

export type EnterprisePermission = (typeof ALL_PERMISSIONS)[number];

export const ROLE_PERMISSIONS: Record<
  EnterpriseRole,
  readonly EnterprisePermission[]
> = {
  org_admin: ALL_PERMISSIONS,
  project_owner: ALL_PERMISSIONS.filter(
    (permission) => permission !== "org:manage" && permission !== "node:revoke",
  ),
  developer: [
    "project:read",
    "run:dispatch",
    "run:approve",
    "workspace:hosted",
    "artifact:write",
    "artifact:read",
    "bot:write",
    "bot:read",
    "metrics:read",
  ],
  node_contributor: [
    "project:read",
    "node:pair",
    "bot:read",
    "bot:write",
    "artifact:read",
  ],
};

export function getPermissionsForRole(
  roleInput: unknown,
): readonly EnterprisePermission[] {
  return ROLE_PERMISSIONS[normalizeEnterpriseRole(roleInput)];
}

export function hasEnterprisePermission(
  roleInput: string | undefined | null,
  permission: string,
): boolean {
  return (
    !!roleInput &&
    getPermissionsForRole(roleInput).some((p) => p === permission)
  );
}

export type SsoProviderId = "oidc" | "feishu" | "dev_token";

export interface AuthProviderDescriptor {
  id: SsoProviderId;
  label: string;
  enabled: boolean;
  authorizeUrl?: string;
  clientId?: string;
}

export interface ListAuthProvidersResponse {
  ok: true;
  mode: "enforce" | "compat";
  nodeEnv: string;
  providers: AuthProviderDescriptor[];
}

export interface SsoExchangeRequest {
  provider: "oidc" | "feishu";
  code?: string;
  idToken?: string;
  redirectUri?: string;
  tenantId?: string;
  email?: string;
  displayName?: string;
  requestedRole?: EnterpriseRole;
}

export interface AuthMeUser {
  userId: string;
  tenantId: string;
  role: string;
  normalizedRole: EnterpriseRole;
  permissions: EnterprisePermission[];
  displayName: string;
  email?: string;
  ssoProvider?: SsoProviderId;
}

export interface SsoExchangeResponse {
  ok: true;
  token: string;
  expiresAt: number;
  user: AuthMeUser;
}

export interface AuthMeResponse {
  ok: true;
  authenticated: boolean;
  user: AuthMeUser;
}
export interface ResourceUsageSnapshot {
  tenantId: string;
  dateKey: string;
  tokensUsed: number;
  executionMs: number;
  preemptions: number;
  dailyTokenBudget?: number;
  circuitOpen: boolean;
}

export type ProjectArtifactKind =
  "wip_patch" | "design_doc" | "test_report" | "bundle" | "note";

export const PROJECT_ARTIFACT_KINDS: readonly ProjectArtifactKind[] = [
  "wip_patch",
  "design_doc",
  "test_report",
  "bundle",
  "note",
] as const;

export function isProjectArtifactKind(
  value: unknown,
): value is ProjectArtifactKind {
  return isMember(PROJECT_ARTIFACT_KINDS, value);
}

export interface ProjectArtifact {
  artifactId: string;
  projectId: string;
  tenantId: string;
  runId?: string;
  taskId?: string;
  sourceDispatchId?: string;
  sourceNodeId?: string;
  kind: ProjectArtifactKind;
  name: string;
  contentType: string;
  content: string;
  sha256: string;
  sizeBytes: number;
  baseCommitSha?: string;
  branchName?: string;
  uncommittedFiles?: string[];
  metadata?: Record<string, unknown>;
  createdAt: number;
}

export interface CreateProjectArtifactInput {
  runId?: string;
  taskId?: string;
  sourceDispatchId?: string;
  sourceNodeId?: string;
  kind: ProjectArtifactKind;
  name: string;
  contentType?: string;
  content: string;
  baseCommitSha?: string;
  branchName?: string;
  uncommittedFiles?: string[];
  metadata?: Record<string, unknown>;
}
export type ProjectWorkspaceMode = "hybrid" | "endpoint_mirror" | "hosted_mcp";

export type HostedWorkspaceStatus = "active" | "closed" | "failed";

export interface HostedWorkspace {
  workspaceId: string;
  projectId: string;
  tenantId: string;
  runId?: string;
  taskId?: string;
  branchName: string;
  baseRef: string;
  headSha: string;
  status: HostedWorkspaceStatus;
  createdBy: string;
  mcpEndpointPath: string;
  expiresAt: number;
  createdAt: number;
  updatedAt: number;
}

export interface CreateHostedWorkspaceInput {
  runId?: string;
  taskId?: string;
  branchName?: string;
  baseRef?: string;
  ttlMinutes?: number;
}

export interface CreateHostedWorkspaceResponse {
  ok: true;
  workspace: HostedWorkspace;
  mcpToken: string;
  mcpEndpointPath: string;
  expiresAt: number;
}

export const WORKSPACE_MCP_TOOLS = [
  "fs_list",
  "fs_read",
  "fs_write",
  "code_search",
  "run_gate",
  "git_status",
  "git_diff",
  "git_commit",
  "git_publish_branch",
] as const;

export type WorkspaceMcpToolName = (typeof WORKSPACE_MCP_TOOLS)[number];
export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
}

export const roleLabels: Record<EnterpriseRole, string> = {
  org_admin: "组织管理员",
  project_owner: "项目负责人",
  developer: "研发工程师",
  node_contributor: "算力贡献者",
};
const publicRequest = { skipAuth: true, silentUnauthorizedToast: true };
export const fetchAuthProviders = () =>
  apiFetch<ListAuthProvidersResponse>("/api/auth/providers", publicRequest);
export const exchangeSsoLogin = (payload: SsoExchangeRequest) =>
  apiFetch<SsoExchangeResponse>("/api/auth/sso/exchange", {
    ...publicRequest,
    method: "POST",
    body: JSON.stringify(payload),
  });
export const fetchAuthMe = () =>
  apiFetch<AuthMeResponse>("/api/auth/me", {
    skipAuthRefresh: true,
    silentUnauthorizedToast: true,
  });

const projectPath = (id: string) => "/api/projects/" + encodeURIComponent(id);
export const listHostedWorkspaces = (projectId: string) =>
  apiFetch<{ workspaces: HostedWorkspace[] }>(
    projectPath(projectId) + "/hosted-workspaces",
  );
export const createHostedWorkspace = (
  projectId: string,
  input: CreateHostedWorkspaceInput,
) =>
  apiFetch<CreateHostedWorkspaceResponse>(
    projectPath(projectId) + "/hosted-workspaces",
    { method: "POST", body: JSON.stringify(input) },
  );
export const closeHostedWorkspace = (projectId: string, workspaceId: string) =>
  apiFetch(
    projectPath(projectId) +
      "/hosted-workspaces/" +
      encodeURIComponent(workspaceId),
    { method: "DELETE" },
  );
export function callWorkspaceMcpTool(
  workspaceId: string,
  mcpToken: string | null | undefined,
  toolName: WorkspaceMcpToolName,
  args: Record<string, unknown>,
) {
  return apiFetch<JsonRpcResponse>(
    "/api/mcp/workspaces/" + encodeURIComponent(workspaceId),
    {
      method: "POST",
      skipAuth: !!mcpToken,
      skipAuthRefresh: true,
      silentUnauthorizedToast: true,
      headers: mcpToken ? { Authorization: "Bearer " + mcpToken } : undefined,
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: Date.now(),
        method: "tools/call",
        params: { name: toolName, arguments: args },
      }),
    },
  );
}
export function listProjectArtifacts(
  projectId: string,
  filter?: { kind?: ProjectArtifactKind; runId?: string; taskId?: string },
) {
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(filter ?? {})) if (v) query.set(k, v);
  return apiFetch<{ artifacts: ProjectArtifact[] }>(
    projectPath(projectId) + "/artifacts" + (query.size ? "?" + query : ""),
  );
}
export const createProjectArtifact = (
  projectId: string,
  input: CreateProjectArtifactInput,
) =>
  apiFetch<{ artifact: ProjectArtifact }>(
    projectPath(projectId) + "/artifacts",
    { method: "POST", body: JSON.stringify(input) },
  );
export const deleteProjectArtifact = (projectId: string, id: string) =>
  apiFetch(projectPath(projectId) + "/artifacts/" + encodeURIComponent(id), {
    method: "DELETE",
  });
const usagePath = "/api/metrics/resource-usage";
export const fetchResourceUsage = () =>
  apiFetch<{ usage: ResourceUsageSnapshot }>(usagePath);
export const updateDailyTokenBudget = (dailyTokenBudget: number | null) =>
  apiFetch(usagePath + "/budget", {
    method: "PUT",
    body: JSON.stringify({ dailyTokenBudget }),
  });

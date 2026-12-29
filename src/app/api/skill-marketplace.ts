import { apiFetch } from "./client";

export const skillMarketplaceApi = {
  async createTeam(input: TeamInput): Promise<Team> {
    return apiFetch<Team>("/api/teams", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async listUserTeams(userId: string): Promise<Team[]> {
    return apiFetch<Team[]>(`/api/teams?userId=${userId}`);
  },

  async dissolveTeam(teamId: string, userId: string): Promise<void> {
    return apiFetch<void>(`/api/teams/${teamId}`, {
      method: "DELETE",
      body: JSON.stringify({ userId }),
    });
  },

  async joinTeamByCode(
    inviteCode: string,
    userId: string,
  ): Promise<TeamMember> {
    return apiFetch<TeamMember>("/api/teams/join", {
      method: "POST",
      body: JSON.stringify({ inviteCode, userId }),
    });
  },

  async listTeamMembers(teamId: string): Promise<TeamMember[]> {
    return apiFetch<TeamMember[]>(`/api/teams/${teamId}/members`);
  },

  async inviteTeamMember(
    teamId: string,
    userId: string,
    role?: TeamMemberRole,
  ): Promise<TeamMember> {
    return apiFetch<TeamMember>(`/api/teams/${teamId}/members`, {
      method: "POST",
      body: JSON.stringify({ userId, role }),
    });
  },

  async removeTeamMember(
    teamId: string,
    targetUserId: string,
    requesterId: string,
  ): Promise<void> {
    return apiFetch<void>(`/api/teams/${teamId}/members/${targetUserId}`, {
      method: "DELETE",
      body: JSON.stringify({ requesterId }),
    });
  },

  async leaveTeam(teamId: string, userId: string): Promise<void> {
    return apiFetch<void>(`/api/teams/${teamId}/leave`, {
      method: "POST",
      body: JSON.stringify({ userId }),
    });
  },

  async registerClusterInstance(
    input: OpenClawInstanceInput,
  ): Promise<OpenClawInstance> {
    return apiFetch<OpenClawInstance>("/api/cluster/instances", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async listClusterInstances(
    tenantId?: string,
    status?: OpenClawInstanceStatus,
  ): Promise<OpenClawInstance[]> {
    const params = new URLSearchParams();
    if (tenantId) params.set("tenantId", tenantId);
    if (status) params.set("status", status);
    const endpoint = `/api/cluster/instances${params.toString() ? `?${params}` : ""}`;
    return apiFetch<OpenClawInstance[]>(endpoint);
  },

  async clusterInstanceHeartbeat(instanceId: string): Promise<boolean> {
    return apiFetch<boolean>(`/api/cluster/instances/${instanceId}/heartbeat`, {
      method: "POST",
    });
  },

  async setClusterInstanceStatus(
    instanceId: string,
    status: OpenClawInstanceStatus,
  ): Promise<void> {
    return apiFetch<void>(`/api/cluster/instances/${instanceId}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  },

  async deregisterClusterInstance(instanceId: string): Promise<void> {
    return apiFetch<void>(`/api/cluster/instances/${instanceId}`, {
      method: "DELETE",
    });
  },

  async getClusterStats(tenantId?: string): Promise<ClusterStats> {
    const endpoint = tenantId
      ? `/api/cluster/stats?tenantId=${tenantId}`
      : "/api/cluster/stats";
    return apiFetch<ClusterStats>(endpoint);
  },

  async getAvailableInstance(
    tenantId?: string,
  ): Promise<OpenClawInstance | null> {
    const endpoint = tenantId
      ? `/api/cluster/available?tenantId=${tenantId}`
      : "/api/cluster/available";
    return apiFetch<OpenClawInstance | null>(endpoint);
  },
};

type TeamStatus = "active" | "completed" | "dissolved";
export type TeamMemberRole = "owner" | "admin" | "member";

export interface Team {
  id: string;
  tenantId: string | null;
  name: string;
  description: string | null;
  ownerId: string;
  status: TeamStatus;
  taskId: string | null;
  maxMembers: number;
  inviteCode: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeamMember {
  id: string;
  teamId: string;
  userId: string;
  role: TeamMemberRole;
  status: "active" | "invited" | "left";
  joinedAt: string;
}

export interface TeamInput {
  name: string;
  description?: string;
  ownerId: string;
  taskId?: string;
  maxMembers?: number;
  tenantId?: string;
}

// ========================================
// Cluster Types (OpenClaw 集群)
// ========================================

export type OpenClawInstanceType = "platform" | "self-hosted" | "temporary";
export type OpenClawInstanceStatus =
  "online" | "offline" | "busy" | "maintenance";

export interface OpenClawInstance {
  id: string;
  tenantId: string | null;
  name: string;
  type: OpenClawInstanceType;
  status: OpenClawInstanceStatus;
  url: string;
  capacity: number;
  currentLoad: number;
  region?: string;
  lastHeartbeat: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OpenClawInstanceInput {
  name: string;
  type: OpenClawInstanceType;
  url: string;
  token?: string;
  capacity?: number;
  region?: string;
  tenantId?: string;
}

export interface ClusterStats {
  total: number;
  online: number;
  offline: number;
  busy: number;
  totalCapacity: number;
  totalLoad: number;
}

/**
 * Skill Marketplace API Client - 技能交易平台 API 客户端
 */

import { apiFetch, GATEWAY_HTTP_URL } from "./client";
import { wsHub } from "./ws-hub";

// 类型定义
export interface SkillPricing {
  type: "fixed" | "hourly" | "negotiable";
  amount?: number;
  rate?: number;
  minHours?: number;
  currency?: string;
  description?: string;
}

export interface SkillStats {
  viewCount: number;
  salesCount: number;
  avgRating: number;
  totalEarnings: number;
}

export type SkillStatus = "draft" | "published" | "archived";

export interface Skill {
  id: string;
  tenantId: string;
  ownerId: string;
  name: string;
  description: string;
  category: string;
  pricing: SkillPricing;
  commissionRate: number;
  status: SkillStatus;
  stats: SkillStats;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SkillInput {
  name: string;
  description?: string;
  category?: string;
  pricing?: SkillPricing;
  commissionRate?: number;
  tags?: string[];
  ownerId: string;
}

export interface SkillListQuery {
  category?: string;
  status?: SkillStatus;
  ownerId?: string;
  search?: string;
  sortBy?: "createdAt" | "price" | "salesCount" | "avgRating";
  sortOrder?: "asc" | "desc";
  limit?: number;
  offset?: number;
}

export type OrderStatus = "pending" | "paid" | "completed" | "cancelled" | "refunded";

export type TaskStatus = "pending" | "matched" | "doing" | "done" | "cancelled";
export type MatchMode = "auto" | "抢单" | "派单";

export interface Task {
  id: string;
  tenantId: string;
  skillId?: string;
  creatorId: string;
  assignedTenantId?: string;
  assignedUserId?: string;
  title: string;
  description?: string;
  requiredSkills: string[];
  budget?: number;
  deadline?: string;
  status: TaskStatus;
  matchMode: MatchMode;
  openclawConfig?: Record<string, unknown>;
  result?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface TaskInput {
  title: string;
  description?: string;
  requiredSkills?: string[];
  skillId?: string;
  budget?: number;
  deadline?: string;
  matchMode?: MatchMode;
  creatorId: string;
  tenantId?: string;
}

export type TenantType = "individual" | "team" | "enterprise";
export type TenantPlan = "free" | "pro" | "enterprise";
export type TenantStatus = "active" | "suspended" | "deleted";

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  type: TenantType;
  plan: TenantPlan;
  status: TenantStatus;
  openclawConfig?: {
    type: "platform" | "self-hosted";
    url?: string;
    instanceType?: string;
  };
  settings?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface Order {
  id: string;
  skillId: string;
  buyerId: string;
  sellerId: string;
  amount: number;
  commission: number;
  netAmount: number;
  status: OrderStatus;
  txHash?: string;
  createdAt: string;
}

export interface OrderInput {
  skillId: string;
  buyerId: string;
  sellerId: string;
  amount: number;
  idempotencyKey?: string;
}

export interface Wallet {
  id: string;
  userId: string;
  balance: number;
  pendingBalance: number;
  totalEarned: number;
  totalWithdrawn: number;
  updatedAt: string;
}

export interface WithdrawalInput {
  walletId: string;
  amount: number;
  userId: string;
}

export interface Review {
  id: string;
  orderId: string;
  reviewerId: string;
  revieweeId: string;
  skillId?: string;
  rating: number;
  comment?: string;
  createdAt: string;
}

export interface ReviewInput {
  orderId: string;
  reviewerId: string;
  revieweeId: string;
  skillId?: string;
  rating: number;
  comment?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

// API 客户端
class SkillMarketplaceApi {
  private baseUrl: string;

  constructor(baseUrl: string = GATEWAY_HTTP_URL) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const target =
      this.baseUrl && this.baseUrl !== GATEWAY_HTTP_URL
        ? `${this.baseUrl}${endpoint}`
        : endpoint;
    return apiFetch<T>(target, options);
  }

  // Skills API
  async createSkill(input: SkillInput): Promise<Skill> {
    return this.request<Skill>("/api/skills", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async listSkills(query: SkillListQuery = {}): Promise<PaginatedResponse<Skill>> {
    const params = new URLSearchParams();
    if (query.category) params.set("category", query.category);
    if (query.status) params.set("status", query.status);
    if (query.ownerId) params.set("ownerId", query.ownerId);
    if (query.search) params.set("search", query.search);
    if (query.sortBy) params.set("sortBy", query.sortBy);
    if (query.sortOrder) params.set("sortOrder", query.sortOrder);
    if (query.limit) params.set("limit", String(query.limit));
    if (query.offset) params.set("offset", String(query.offset));

    const endpoint = `/api/skills${params.toString() ? `?${params}` : ""}`;
    return this.request<PaginatedResponse<Skill>>(endpoint);
  }

  async getSkill(id: string): Promise<Skill> {
    return this.request<Skill>(`/api/skills/${id}`);
  }

  async updateSkill(id: string, updates: Partial<SkillInput>): Promise<Skill> {
    return this.request<Skill>(`/api/skills/${id}`, {
      method: "PATCH",
      body: JSON.stringify(updates),
    });
  }

  async deleteSkill(id: string): Promise<Skill> {
    return this.request<Skill>(`/api/skills/${id}`, {
      method: "DELETE",
    });
  }

  async publishSkill(id: string): Promise<Skill> {
    return this.request<Skill>(`/api/skills/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "published" }),
    });
  }

  // Tasks API (任务派发)
  async createTask(input: {
    title: string;
    description?: string;
    requiredSkills?: string[];
    skillId?: string;
    budget?: number;
    deadline?: string;
    matchMode?: "auto" | "抢单" | "派单";
    creatorId: string;
    tenantId?: string;
  }): Promise<Task> {
    return this.request<Task>("/api/tasks", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async listTasks(query: {
    status?: string;
    creatorId?: string;
    assignedUserId?: string;
    skillId?: string;
    tenantId?: string;
    limit?: number;
    offset?: number;
  }): Promise<PaginatedResponse<Task>> {
    const params = new URLSearchParams();
    if (query.status) params.set("status", query.status);
    if (query.creatorId) params.set("creatorId", query.creatorId);
    if (query.assignedUserId) params.set("assignedUserId", query.assignedUserId);
    if (query.skillId) params.set("skillId", query.skillId);
    if (query.tenantId) params.set("tenantId", query.tenantId);
    if (query.limit) params.set("limit", String(query.limit));
    if (query.offset) params.set("offset", String(query.offset));

    const endpoint = `/api/tasks${params.toString() ? `?${params}` : ""}`;
    return this.request<PaginatedResponse<Task>>(endpoint);
  }

  async getAvailableTasks(tenantId?: string, requiredSkills?: string[], maxBudget?: number): Promise<Task[]> {
    const params = new URLSearchParams();
    if (tenantId) params.set("tenantId", tenantId);
    if (requiredSkills?.length) params.set("requiredSkills", requiredSkills.join(","));
    if (maxBudget) params.set("maxBudget", String(maxBudget));

    const endpoint = `/api/tasks/available${params.toString() ? `?${params}` : ""}`;
    return this.request<Task[]>(endpoint);
  }

  async claimTask(taskId: string, userId: string, tenantId?: string): Promise<Task> {
    return this.request<Task>(`/api/tasks/${taskId}/claim`, {
      method: "POST",
      body: JSON.stringify({ userId, tenantId }),
    });
  }

  async assignTask(taskId: string, assignedUserId: string, assignedTenantId?: string, tenantId?: string): Promise<Task> {
    return this.request<Task>(`/api/tasks/${taskId}/assign`, {
      method: "POST",
      body: JSON.stringify({ assignedUserId, assignedTenantId, tenantId }),
    });
  }

  async matchTask(taskId: string, tenantId?: string): Promise<{
    taskId: string;
    matched: boolean;
    candidates: Array<{ userId: string; displayName: string; skillId: string; rating: number; matchScore: number }>;
    topCandidate?: { userId: string; displayName: string };
  }> {
    return this.request<any>(`/api/tasks/${taskId}/match`, {
      method: "POST",
      body: JSON.stringify({ tenantId }),
    });
  }

  async updateTaskStatus(taskId: string, status: string, result?: Record<string, unknown>, tenantId?: string): Promise<Task> {
    return this.request<Task>(`/api/tasks/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify({ status, result, tenantId }),
    });
  }

  // Tenants API (租户管理)
  async createTenant(input: { name: string; slug?: string; type?: string; plan?: string }): Promise<Tenant> {
    return this.request<Tenant>("/api/tenants", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async getTenant(tenantId: string): Promise<Tenant> {
    return this.request<Tenant>(`/api/tenants/${tenantId}`);
  }

  async updateTenant(tenantId: string, updates: Partial<{ name: string; type: string; plan: string; status: string }>): Promise<Tenant> {
    return this.request<Tenant>(`/api/tenants/${tenantId}`, {
      method: "PATCH",
      body: JSON.stringify(updates),
    });
  }

  async configureTenantOpenClaw(tenantId: string, config: { type: string; url?: string; token?: string; instanceType?: string }): Promise<Tenant> {
    return this.request<Tenant>(`/api/tenants/${tenantId}/openclaw`, {
      method: "POST",
      body: JSON.stringify(config),
    });
  }

  async getTenantOpenClawStatus(tenantId: string): Promise<{ configured: boolean; type: string; url?: string; instanceType: string }> {
    return this.request<any>(`/api/tenants/${tenantId}/openclaw`);
  }

  async addUserToTenant(tenantId: string, userId: string, displayName?: string): Promise<{ tenantId: string; userId: string; displayName: string }> {
    return this.request<any>(`/api/tenants/${tenantId}/users`, {
      method: "POST",
      body: JSON.stringify({ userId, displayName }),
    });
  }

  async listTenantUsers(tenantId: string): Promise<Array<{ id: string; tenantId: string; externalId?: string; displayName: string }>> {
    return this.request<any>(`/api/tenants/${tenantId}/users`);
  }

  // Orders API
  async createOrder(input: OrderInput): Promise<Order> {
    return this.request<Order>("/api/orders", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async getOrder(id: string): Promise<Order> {
    return this.request<Order>(`/api/orders/${encodeURIComponent(id)}`);
  }

  async listOrdersByBuyer(buyerId: string): Promise<Order[]> {
    const result = await wsHub.sendRpc<Order[]>("orders.listByBuyer", { buyerId });
    return Array.isArray(result) ? result : [];
  }

  async payOrder(id: string, txHash?: string): Promise<Order> {
    return this.request<Order>(`/api/orders/${id}`, {
      method: "POST",
      body: JSON.stringify({ action: "pay", txHash }),
    });
  }

  async completeOrder(id: string): Promise<Order> {
    return this.request<Order>(`/api/orders/${id}`, {
      method: "POST",
      body: JSON.stringify({ action: "complete" }),
    });
  }

  async cancelOrder(id: string): Promise<Order> {
    return this.request<Order>(`/api/orders/${id}`, {
      method: "POST",
      body: JSON.stringify({ action: "cancel" }),
    });
  }

  // Wallet API
  async getWallet(userId: string): Promise<Wallet> {
    return this.request<Wallet>(`/api/wallet?userId=${userId}`);
  }

  async withdraw(input: WithdrawalInput): Promise<{ id: string }> {
    return this.request<{ id: string }>("/api/wallet/withdraw", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  // Reviews API
  async createReview(input: ReviewInput): Promise<Review> {
    return this.request<Review>("/api/reviews", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async listReviews(skillId: string): Promise<Review[]> {
    return this.request<Review[]>(`/api/reviews?skillId=${skillId}`);
  }

  // Payment API
  async getPaymentStatus(): Promise<{ enabled: boolean }> {
    return this.request<{ enabled: boolean }>("/api/payment/status");
  }

  async getPaymentMethods(): Promise<PaymentMethod[]> {
    return this.request<PaymentMethod[]>("/api/payment/methods");
  }

  async getExchangeRates(): Promise<ExchangeRate[]> {
    return this.request<ExchangeRate[]>("/api/payment/rates");
  }

  async createPayment(params: {
    userId: string;
    amount: number;
    currency: string;
    paymentMethod: string;
    productId: string;
    productName: string;
  }): Promise<PaymentOrder> {
    return this.request<PaymentOrder>("/api/payment/create", {
      method: "POST",
      body: JSON.stringify(params),
    });
  }

  async getEscrowStatus(orderId: string): Promise<{
    status: string;
    totalAmount: number;
    releasedAmount: number;
  } | null> {
    return this.request<{
      status: string;
      totalAmount: number;
      releasedAmount: number;
    }>(`/api/payment/escrow/${orderId}`);
  }

  // Top-up API
  async createTopUp(params: {
    userId: string;
    amount: number;
    currency: string;
    paymentMethod: string;
  }): Promise<TopUpOrder> {
    return this.request<TopUpOrder>("/api/topup/create", {
      method: "POST",
      body: JSON.stringify(params),
    });
  }

  // Withdraw API
  async createWithdraw(params: {
    userId: string;
    amount: number;
    currency: string;
    toAddress: string;
    method: "crypto" | "bank";
  }): Promise<WithdrawOrder> {
    return this.request<WithdrawOrder>("/api/withdraw/create", {
      method: "POST",
      body: JSON.stringify(params),
    });
  }

  // ========================================
  // Team API (临时组队)
  // ========================================

  async createTeam(input: TeamInput): Promise<Team> {
    return this.request<Team>("/api/teams", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async listUserTeams(userId: string): Promise<Team[]> {
    return this.request<Team[]>(`/api/teams?userId=${userId}`);
  }

  async getTeam(teamId: string): Promise<Team> {
    return this.request<Team>(`/api/teams/${teamId}`);
  }

  async updateTeam(teamId: string, updates: { name?: string; description?: string }, userId: string): Promise<Team> {
    return this.request<Team>(`/api/teams/${teamId}`, {
      method: "PATCH",
      body: JSON.stringify({ ...updates, userId }),
    });
  }

  async dissolveTeam(teamId: string, userId: string): Promise<void> {
    return this.request<void>(`/api/teams/${teamId}`, {
      method: "DELETE",
      body: JSON.stringify({ userId }),
    });
  }

  async joinTeamByCode(inviteCode: string, userId: string): Promise<TeamMember> {
    return this.request<TeamMember>("/api/teams/join", {
      method: "POST",
      body: JSON.stringify({ inviteCode, userId }),
    });
  }

  async listTeamMembers(teamId: string): Promise<TeamMember[]> {
    return this.request<TeamMember[]>(`/api/teams/${teamId}/members`);
  }

  async inviteTeamMember(teamId: string, userId: string, role?: TeamMemberRole): Promise<TeamMember> {
    return this.request<TeamMember>(`/api/teams/${teamId}/members`, {
      method: "POST",
      body: JSON.stringify({ userId, role }),
    });
  }

  async removeTeamMember(teamId: string, targetUserId: string, requesterId: string): Promise<void> {
    return this.request<void>(`/api/teams/${teamId}/members/${targetUserId}`, {
      method: "DELETE",
      body: JSON.stringify({ requesterId }),
    });
  }

  async leaveTeam(teamId: string, userId: string): Promise<void> {
    return this.request<void>(`/api/teams/${teamId}/leave`, {
      method: "POST",
      body: JSON.stringify({ userId }),
    });
  }

  async acceptTeamInvite(teamId: string, userId: string): Promise<TeamMember> {
    return this.request<TeamMember>(`/api/teams/${teamId}/accept`, {
      method: "POST",
      body: JSON.stringify({ userId }),
    });
  }

  async transferTeamOwnership(teamId: string, currentOwnerId: string, newOwnerId: string): Promise<void> {
    return this.request<void>(`/api/teams/${teamId}/transfer`, {
      method: "POST",
      body: JSON.stringify({ currentOwnerId, newOwnerId }),
    });
  }

  // ========================================
  // Cluster API (OpenClaw 集群管理)
  // ========================================

  async registerClusterInstance(input: OpenClawInstanceInput): Promise<OpenClawInstance> {
    return this.request<OpenClawInstance>("/api/cluster/instances", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async listClusterInstances(tenantId?: string, status?: OpenClawInstanceStatus): Promise<OpenClawInstance[]> {
    const params = new URLSearchParams();
    if (tenantId) params.set("tenantId", tenantId);
    if (status) params.set("status", status);
    const endpoint = `/api/cluster/instances${params.toString() ? `?${params}` : ""}`;
    return this.request<OpenClawInstance[]>(endpoint);
  }

  async getClusterInstance(instanceId: string): Promise<OpenClawInstance> {
    return this.request<OpenClawInstance>(`/api/cluster/instances/${instanceId}`);
  }

  async clusterInstanceHeartbeat(instanceId: string): Promise<boolean> {
    return this.request<boolean>(`/api/cluster/instances/${instanceId}/heartbeat`, {
      method: "POST",
    });
  }

  async updateClusterInstanceLoad(instanceId: string, load: number): Promise<void> {
    return this.request<void>(`/api/cluster/instances/${instanceId}/load`, {
      method: "POST",
      body: JSON.stringify({ load }),
    });
  }

  async setClusterInstanceStatus(instanceId: string, status: OpenClawInstanceStatus): Promise<void> {
    return this.request<void>(`/api/cluster/instances/${instanceId}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  }

  async deregisterClusterInstance(instanceId: string): Promise<void> {
    return this.request<void>(`/api/cluster/instances/${instanceId}`, {
      method: "DELETE",
    });
  }

  async getClusterStats(tenantId?: string): Promise<ClusterStats> {
    const endpoint = tenantId ? `/api/cluster/stats?tenantId=${tenantId}` : "/api/cluster/stats";
    return this.request<ClusterStats>(endpoint);
  }

  async getAvailableInstance(tenantId?: string): Promise<OpenClawInstance | null> {
    const endpoint = tenantId ? `/api/cluster/available?tenantId=${tenantId}` : "/api/cluster/available";
    return this.request<OpenClawInstance | null>(endpoint);
  }

  async assignTaskToInstance(requiredSkills?: string[], preferredRegion?: string): Promise<OpenClawInstance | null> {
    return this.request<OpenClawInstance | null>("/api/cluster/assign", {
      method: "POST",
      body: JSON.stringify({ requiredSkills, preferredRegion }),
    });
  }

  async releaseTaskFromInstance(instanceId: string): Promise<void> {
    return this.request<void>("/api/cluster/release", {
      method: "POST",
      body: JSON.stringify({ instanceId }),
    });
  }

  // ========================================
  // Queue API (异步任务队列)
  // ========================================

  async enqueueTask(input: TaskQueueInput): Promise<QueuedTask> {
    return this.request<QueuedTask>("/api/queue", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async getQueueTask(taskId: string): Promise<QueuedTask> {
    return this.request<QueuedTask>(`/api/queue/${taskId}`);
  }

  async listQueueTasks(tenantId?: string, status?: TaskQueueStatus, limit = 20, offset = 0): Promise<QueuedTask[]> {
    const params = new URLSearchParams();
    if (tenantId) params.set("tenantId", tenantId);
    if (status) params.set("status", status);
    params.set("limit", String(limit));
    params.set("offset", String(offset));
    return this.request<QueuedTask[]>(`/api/queue?${params}`);
  }

  async getQueueStats(tenantId?: string): Promise<TaskQueueStats> {
    const endpoint = tenantId ? `/api/queue/stats?tenantId=${tenantId}` : "/api/queue/stats";
    return this.request<TaskQueueStats>(endpoint);
  }

  async cancelQueueTask(taskId: string): Promise<void> {
    return this.request<void>(`/api/queue/${taskId}`, {
      method: "DELETE",
    });
  }

  async processNextTask(tenantId?: string): Promise<boolean> {
    return this.request<boolean>("/api/queue/process", {
      method: "POST",
      body: JSON.stringify({ tenantId }),
    });
  }

  // ========================================
  // Task Detail & Subtasks API (任务详情与子任务)
  // ========================================

  async getTask(taskId: string, tenantId?: string): Promise<Task> {
    const qs = tenantId ? `?tenantId=${encodeURIComponent(tenantId)}` : "";
    return this.request<Task>(`/api/tasks/${encodeURIComponent(taskId)}${qs}`);
  }

  async listTaskSubtasks(taskId: string): Promise<TaskSubtaskItem[]> {
    const data = await this.request<TaskSubtaskItem[]>(
      `/api/tasks/${encodeURIComponent(taskId)}/subtasks`,
    );
    return Array.isArray(data) ? data : [];
  }

  async getTaskProgress(taskId: string): Promise<TaskProgressSummary> {
    const raw = await this.request<{
      total?: number;
      pending?: number;
      doing?: number;
      done?: number;
      completed?: number;
      cancelled?: number;
      progressPercent?: number;
      percentage?: number;
    }>(`/api/tasks/${encodeURIComponent(taskId)}/progress`);
    return {
      total: raw?.total ?? 0,
      pending: raw?.pending ?? 0,
      doing: raw?.doing ?? 0,
      done: raw?.done ?? raw?.completed ?? 0,
      cancelled: raw?.cancelled ?? 0,
      progressPercent: raw?.progressPercent ?? raw?.percentage ?? 0,
    };
  }

  async createSubtask(input: {
    taskId: string;
    title: string;
    description?: string;
    assigneeId?: string;
    priority?: number;
  }): Promise<TaskSubtaskItem> {
    return this.request<TaskSubtaskItem>("/api/subtasks", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async batchCreateSubtasks(input: {
    taskId: string;
    subtasks: Array<{ title: string; description?: string; orderIndex?: number }>;
  }): Promise<TaskSubtaskItem[]> {
    return this.request<TaskSubtaskItem[]>("/api/subtasks/batch", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async assignSubtask(subtaskId: string, userId: string): Promise<TaskSubtaskItem> {
    return this.request<TaskSubtaskItem>(
      `/api/subtasks/${encodeURIComponent(subtaskId)}/assign`,
      {
        method: "POST",
        body: JSON.stringify({ userId }),
      },
    );
  }

  async completeSubtask(
    subtaskId: string,
    result: Record<string, unknown> = {},
  ): Promise<TaskSubtaskItem> {
    return this.request<TaskSubtaskItem>(
      `/api/subtasks/${encodeURIComponent(subtaskId)}/complete`,
      {
        method: "POST",
        body: JSON.stringify({ result }),
      },
    );
  }

  async deleteSubtask(subtaskId: string): Promise<void> {
    return this.request<void>(`/api/subtasks/${encodeURIComponent(subtaskId)}`, {
      method: "DELETE",
    });
  }
}

export interface TaskSubtaskItem {
  id: string;
  taskId: string;
  title: string;
  description: string | null;
  assigneeId: string | null;
  status: "pending" | "doing" | "done" | "cancelled";
  priority: number;
  orderIndex: number;
  result: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface TaskProgressSummary {
  total: number;
  pending: number;
  doing: number;
  done: number;
  cancelled: number;
  progressPercent: number;
}

// ========================================
// 额外的类型定义
// ========================================

export interface PaymentMethod {
  id: string;
  type: "crypto" | "fiat" | "balance";
  name: string;
  icon: string;
  fee: number;
  minAmount: number;
  maxAmount: number;
  supportedCurrencies?: string[];
}

export interface ExchangeRate {
  currency: string;
  usdRate: number;
  updatedAt: string;
}

export interface PaymentOrder {
  id: string;
  orderNo: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  status: string;
  paymentUrl?: string;
  expiresAt: string;
}

export interface TopUpOrder {
  orderId: string;
  walletAddress?: string;
  paymentUrl?: string;
  expiresAt: string;
}

export interface WithdrawOrder {
  withdrawId: string;
  amount: number;
  fee: number;
  netAmount: number;
  status: string;
}

// 支付方式配置
export const PAYMENT_METHODS: PaymentMethod[] = [
  { id: "eth", type: "crypto", name: "ETH (以太坊)", icon: "Ethereum", fee: 0.001, minAmount: 0.001, maxAmount: 1000 },
  { id: "btc", type: "crypto", name: "BTC (比特币)", icon: "Bitcoin", fee: 0.0001, minAmount: 0.0001, maxAmount: 100 },
  { id: "usdt", type: "crypto", name: "USDT (ERC20)", icon: "Tether", fee: 1, minAmount: 10, maxAmount: 100000 },
  { id: "alipay", type: "fiat", name: "支付宝", icon: "Alipay", fee: 0.029, minAmount: 10, maxAmount: 50000 },
  { id: "wechat", type: "fiat", name: "微信支付", icon: "WeChat", fee: 0.029, minAmount: 10, maxAmount: 50000 },
  { id: "bank_card", type: "fiat", name: "银行卡", icon: "CreditCard", fee: 0.025, minAmount: 10, maxAmount: 100000 },
  { id: "balance", type: "balance", name: "余额支付", icon: "Wallet", fee: 0, minAmount: 0.01, maxAmount: 1000000 },
];

// 货币配置
export const CURRENCIES = [
  { value: "ETH", label: "ETH (以太坊)", symbol: "Ξ" },
  { value: "BTC", label: "BTC (比特币)", symbol: "₿" },
  { value: "USDT", label: "USDT (泰达币)", symbol: "₮" },
  { value: "CNY", label: "人民币 (¥)", symbol: "¥" },
  { value: "USD", label: "美元 ($)", symbol: "$" },
];

// ========================================
// Team Types (临时组队)
// ========================================

export type TeamStatus = "active" | "completed" | "dissolved";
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
export type OpenClawInstanceStatus = "online" | "offline" | "busy" | "maintenance";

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

// ========================================
// Queue Types (异步任务队列)
// ========================================

export type TaskQueueStatus = "pending" | "processing" | "completed" | "failed" | "cancelled";
export type TaskType = "openclaw_dispatch" | "skill_purchase" | "match_algorithm" | "payment_process" | "notification";

export interface QueuedTask {
  id: string;
  tenantId: string | null;
  type: TaskType;
  status: TaskQueueStatus;
  payload: Record<string, unknown>;
  result?: Record<string, unknown>;
  error?: string;
  priority: number;
  scheduledAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  retryCount: number;
  maxRetries: number;
  createdAt: string;
  updatedAt: string;
}

export interface TaskQueueInput {
  type: TaskType;
  payload: Record<string, unknown>;
  priority?: number;
  scheduledAt?: string;
  maxRetries?: number;
  tenantId?: string;
}

export interface TaskQueueStats {
  pending: number;
  processing: number;
  completed: number;
  failed: number;
}

// 导出单例
export const skillMarketplaceApi = new SkillMarketplaceApi();

// 分类选项
export const SKILL_CATEGORIES = [
  { value: "software-engineer", label: "软件工程师", icon: "Code" },
  { value: "data-analyst", label: "数据分析师", icon: "BarChart" },
  { value: "project-planner", label: "项目规划师", icon: "Calendar" },
  { value: "content-creator", label: "内容创作者", icon: "PenTool" },
  { value: "qa-tester", label: "QA 测试工程师", icon: "Bug" },
  { value: "designer", label: "设计师", icon: "Palette" },
  { value: "writer", label: "写作者", icon: "FileText" },
  { value: "general", label: "通用", icon: "Sparkles" },
];

// 定价类型选项
export const PRICING_TYPES = [
  { value: "fixed", label: "固定价格", description: "一次性付费" },
  { value: "hourly", label: "按时计费", description: "按小时计费" },
  { value: "negotiable", label: "议价", description: "价格可协商" },
];
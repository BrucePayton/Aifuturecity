/**
 * Skill Marketplace API Client - 技能交易平台 API 客户端
 */

import { GATEWAY_HTTP_URL } from "./gateway";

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
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: "Request failed" }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return response.json();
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

  // Orders API
  async createOrder(input: OrderInput): Promise<Order> {
    return this.request<Order>("/api/orders", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async getOrder(id: string): Promise<Order> {
    return this.request<Order>(`/api/orders/${id}`);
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
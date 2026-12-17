/**
 * SkillStore - 技能商店页面
 * 技能交易平台的核心页面，用于浏览、搜索、购买与发布技能。
 *
 * P0 规范：彻底移除静默 Mock 兜底，
 * 网关异常时显式展示错误横幅、`sonner` Toast 与重试按钮。
 */

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import {
  Search,
  Star,
  TrendingUp,
  Plus,
  ChevronRight,
  ShoppingCart,
  Award,
  DollarSign,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import {
  skillMarketplaceApi,
  SKILL_CATEGORIES,
  type Skill,
  type SkillListQuery,
  type Order,
} from "../api/skill-marketplace";
import { useAuth } from "../context/AuthContext";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Skeleton } from "../components/ui/skeleton";

function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 mb-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 text-sm text-red-300">
        <AlertCircle className="h-5 w-5 text-red-400 flex-shrink-0" />
        <span>网关请求失败：{message}</span>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry} className="gap-1.5">
        <RefreshCw className="h-4 w-4" />
        重试
      </Button>
    </div>
  );
}

export function SkillStore() {
  const { userId } = useAuth();
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [sortBy, setSortBy] = useState<NonNullable<SkillListQuery["sortBy"]>>("createdAt");
  const [activeTab, setActiveTab] = useState("browse");

  const loadSkills = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query: SkillListQuery = {
        limit: 20,
        sortBy,
      };
      if (selectedCategory !== "all") {
        query.category = selectedCategory;
      }
      if (searchQuery.trim()) {
        query.search = searchQuery.trim();
      }

      const response = await skillMarketplaceApi.listSkills(query);
      setSkills(Array.isArray(response?.items) ? response.items : []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "无法获取技能列表";
      setError(msg);
      setSkills([]);
      toast.error(`加载技能商店失败: ${msg}`);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, sortBy, searchQuery]);

  useEffect(() => {
    void loadSkills();
  }, [selectedCategory, sortBy]);

  const handleSearch = () => {
    void loadSkills();
  };

  const handlePurchase = async (skill: Skill) => {
    const amount =
      skill.pricing.type === "hourly"
        ? skill.pricing.rate ?? 0.01
        : skill.pricing.amount ?? 0.01;
    try {
      const order = await skillMarketplaceApi.createOrder({
        skillId: skill.id,
        buyerId: userId,
        sellerId: skill.ownerId,
        amount,
      });
      toast.success(`下单成功，订单号: ${order.id}`);
      setActiveTab("orders");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "创建订单失败";
      toast.error(`购买技能失败: ${msg}`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-800">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border-b">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
                技能商店
              </h1>
              <p className="text-slate-600 dark:text-slate-400 mt-1">
                发现并购买 AI 技能，让你的工作效率翻倍
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={() => void loadSkills()}
                disabled={loading}
                className="gap-2"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                刷新
              </Button>
              <Button onClick={() => setActiveTab("create")} className="gap-2">
                <Plus className="h-4 w-4" />
                发布技能
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        {/* Search & Filters */}
        <div className="bg-white dark:bg-slate-900 rounded-lg shadow-sm p-4 mb-6">
          <div className="flex gap-4 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="搜索技能名称或描述..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="选择分类" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部分类</SelectItem>
                {SKILL_CATEGORIES.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={sortBy}
              onValueChange={(v) =>
                setSortBy(v as NonNullable<SkillListQuery["sortBy"]>)
              }
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="排序方式" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="createdAt">最新上架</SelectItem>
                <SelectItem value="salesCount">销量最高</SelectItem>
                <SelectItem value="avgRating">评分最高</SelectItem>
                <SelectItem value="price">价格</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="secondary" onClick={handleSearch}>
              搜索
            </Button>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="browse">浏览技能</TabsTrigger>
            <TabsTrigger value="my-skills">我的技能</TabsTrigger>
            <TabsTrigger value="orders">订单</TabsTrigger>
            <TabsTrigger value="create">发布技能</TabsTrigger>
          </TabsList>

          <TabsContent value="browse">
            {error && <ErrorBanner message={error} onRetry={() => void loadSkills()} />}

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                  <Card key={i}>
                    <CardHeader>
                      <Skeleton className="h-6 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                    </CardHeader>
                    <CardContent>
                      <Skeleton className="h-20 w-full" />
                    </CardContent>
                    <CardFooter>
                      <Skeleton className="h-10 w-full" />
                    </CardFooter>
                  </Card>
                ))}
              </div>
            ) : !error && skills.length === 0 ? (
              <div className="text-center py-12">
                <TrendingUp className="h-12 w-12 mx-auto text-slate-400 mb-4" />
                <h3 className="text-lg font-medium text-slate-900 dark:text-white">
                  暂无已上架技能
                </h3>
                <p className="text-slate-600 dark:text-slate-400 mt-1">
                  成为第一个在网关发布技能的人！
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {skills.map((skill) => (
                  <SkillCard
                    key={skill.id}
                    skill={skill}
                    onPurchase={() => void handlePurchase(skill)}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="my-skills">
            <MySkills userId={userId} />
          </TabsContent>

          <TabsContent value="orders">
            <MyOrders userId={userId} />
          </TabsContent>

          <TabsContent value="create">
            <CreateSkill
              userId={userId}
              onSuccess={() => {
                setActiveTab("browse");
                void loadSkills();
              }}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function SkillCard({
  skill,
  onPurchase,
}: {
  skill: Skill;
  onPurchase: () => void;
}) {
  const formatPrice = (pricing: Skill["pricing"]) => {
    if (pricing.type === "negotiable") return "价格面议";
    if (pricing.type === "hourly") return `${pricing.rate ?? 0} ETH/小时`;
    return `${pricing.amount ?? 0} ETH`;
  };

  const getCategoryLabel = (category: string) => {
    return SKILL_CATEGORIES.find((c) => c.value === category)?.label || category;
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <Badge variant="secondary" className="text-xs">
            {getCategoryLabel(skill.category)}
          </Badge>
          <div className="flex items-center gap-1 text-amber-500">
            <Star className="h-4 w-4 fill-current" />
            <span className="text-sm font-medium">
              {(skill.stats?.avgRating ?? 0).toFixed(1)}
            </span>
          </div>
        </div>
        <CardTitle className="text-lg mt-2">{skill.name}</CardTitle>
        <CardDescription className="line-clamp-2">
          {skill.description}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2 mb-3">
          {(skill.tags ?? []).slice(0, 3).map((tag) => (
            <Badge key={tag} variant="outline" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-1">
            <ShoppingCart className="h-4 w-4" />
            <span>{skill.stats?.salesCount ?? 0} 销量</span>
          </div>
          <div className="flex items-center gap-1">
            <TrendingUp className="h-4 w-4" />
            <span>{skill.stats?.viewCount ?? 0} 浏览</span>
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex items-center justify-between pt-0">
        <div className="text-lg font-bold text-slate-900 dark:text-white">
          {formatPrice(skill.pricing)}
        </div>
        <Button size="sm" onClick={onPurchase}>
          立即购买
          <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </CardFooter>
    </Card>
  );
}

function MySkills({ userId }: { userId: string }) {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMySkills = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await skillMarketplaceApi.listSkills({ ownerId: userId });
      setSkills(Array.isArray(response?.items) ? response.items : []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "加载我的技能失败";
      setError(msg);
      setSkills([]);
      toast.error(`加载我的技能失败: ${msg}`);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadMySkills();
  }, [loadMySkills]);

  const handleToggleStatus = async (skill: Skill) => {
    try {
      if (skill.status === "draft") {
        await skillMarketplaceApi.publishSkill(skill.id);
        toast.success(`技能「${skill.name}」已发布`);
      } else {
        await skillMarketplaceApi.deleteSkill(skill.id);
        toast.success(`技能「${skill.name}」已下架`);
      }
      await loadMySkills();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "更新技能状态失败";
      toast.error(msg);
    }
  };

  if (loading) {
    return <div className="text-center py-8">加载中...</div>;
  }

  return (
    <div>
      {error && (
        <ErrorBanner message={error} onRetry={() => void loadMySkills()} />
      )}

      {!error && skills.length === 0 ? (
        <div className="text-center py-12">
          <Award className="h-12 w-12 mx-auto text-slate-400 mb-4" />
          <h3 className="text-lg font-medium text-slate-900 dark:text-white">
            你还没有发布技能
          </h3>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            成为卖家，开始赚取收入！
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {skills.map((skill) => (
            <MySkillCard
              key={skill.id}
              skill={skill}
              onToggleStatus={() => void handleToggleStatus(skill)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function MySkillCard({
  skill,
  onToggleStatus,
}: {
  skill: Skill;
  onToggleStatus: () => void;
}) {
  const statusColors = {
    draft: "bg-slate-100 text-slate-800",
    published: "bg-green-100 text-green-800",
    archived: "bg-red-100 text-red-800",
  };

  const statusLabels = {
    draft: "草稿",
    published: "已发布",
    archived: "已下架",
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <Badge className={statusColors[skill.status]}>
            {statusLabels[skill.status]}
          </Badge>
          <div className="flex items-center gap-1 text-amber-500">
            <DollarSign className="h-4 w-4" />
            <span className="text-sm font-medium">
              {(skill.stats?.totalEarnings ?? 0).toFixed(4)} ETH
            </span>
          </div>
        </div>
        <CardTitle className="text-lg mt-2">{skill.name}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-2 text-sm">
          <div className="text-center p-2 bg-slate-50 dark:bg-slate-800 rounded">
            <div className="font-bold">{skill.stats?.salesCount ?? 0}</div>
            <div className="text-xs text-slate-500">销量</div>
          </div>
          <div className="text-center p-2 bg-slate-50 dark:bg-slate-800 rounded">
            <div className="font-bold">{skill.stats?.viewCount ?? 0}</div>
            <div className="text-xs text-slate-500">浏览</div>
          </div>
          <div className="text-center p-2 bg-slate-50 dark:bg-slate-800 rounded">
            <div className="font-bold">
              {(skill.stats?.avgRating ?? 0).toFixed(1)}
            </div>
            <div className="text-xs text-slate-500">评分</div>
          </div>
        </div>
      </CardContent>
      <CardFooter className="gap-2">
        {skill.status === "draft" ? (
          <Button size="sm" className="w-full" onClick={onToggleStatus}>
            发布
          </Button>
        ) : (
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={onToggleStatus}
          >
            下架
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}

function MyOrders({ userId }: { userId: string }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lookupOrderId, setLookupOrderId] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await skillMarketplaceApi.listOrdersByBuyer(userId);
      setOrders(list);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "加载订单列表失败";
      setError(msg);
      setOrders([]);
      toast.error(`加载订单失败: ${msg}`);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const handleLookupById = async () => {
    const id = lookupOrderId.trim();
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const order = await skillMarketplaceApi.getOrder(id);
      setOrders((prev) => [order, ...prev.filter((o) => o.id !== order.id)]);
      setLookupOrderId("");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "查询订单失败";
      setError(msg);
      toast.error(`查询订单失败: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-8">正在从网关加载订单...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2 max-w-md">
        <Input
          placeholder="按订单 ID 精确查询 (/api/orders/:id)..."
          value={lookupOrderId}
          onChange={(e) => setLookupOrderId(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void handleLookupById()}
        />
        <Button variant="outline" onClick={() => void handleLookupById()}>
          查询
        </Button>
      </div>

      {error && (
        <ErrorBanner message={error} onRetry={() => void loadOrders()} />
      )}

      {!error && orders.length === 0 ? (
        <div className="text-center py-12">
          <ShoppingCart className="h-12 w-12 mx-auto text-slate-400 mb-4" />
          <h3 className="text-lg font-medium text-slate-900 dark:text-white">
            暂无订单记录
          </h3>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            浏览技能商店，发现感兴趣的内容！
          </p>
        </div>
      ) : (
        orders.map((order) => (
          <Card key={order.id}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium font-mono text-sm">
                    订单 #{order.id}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    技能 ID: {order.skillId} ·{" "}
                    {new Date(order.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <div className="font-bold">{order.amount} ETH</div>
                  <Badge
                    variant={
                      order.status === "completed"
                        ? "default"
                        : order.status === "pending"
                          ? "secondary"
                          : "outline"
                    }
                  >
                    {order.status === "completed"
                      ? "已完成"
                      : order.status === "pending"
                        ? "待支付"
                        : order.status}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}

function CreateSkill({
  userId,
  onSuccess,
}: {
  userId: string;
  onSuccess: () => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("general");
  const [pricingType, setPricingType] = useState<
    "fixed" | "hourly" | "negotiable"
  >("fixed");
  const [price, setPrice] = useState("");
  const [hourlyRate, setHourlyRate] = useState("");
  const [tags, setTags] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const pricing =
        pricingType === "fixed"
          ? { type: pricingType, amount: parseFloat(price) }
          : pricingType === "hourly"
            ? { type: pricingType, rate: parseFloat(hourlyRate), minHours: 1 }
            : { type: pricingType };

      await skillMarketplaceApi.createSkill({
        name,
        description,
        category,
        pricing,
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        ownerId: userId,
      });

      toast.success("技能发布成功");
      onSuccess();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "创建失败";
      setError(msg);
      toast.error(`发布技能失败: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>发布新技能</CardTitle>
        <CardDescription>创建一个新的技能供其他用户购买</CardDescription>
      </CardHeader>
      <form onSubmit={(e) => void handleSubmit(e)}>
        <CardContent className="space-y-4">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-md text-sm flex items-center gap-2">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium">技能名称</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：Python 数据分析专家"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">描述</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="详细描述你的技能..."
              className="w-full min-h-[100px] p-3 rounded-md border border-input bg-background"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">分类</label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SKILL_CATEGORIES.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">定价方式</label>
            <Select
              value={pricingType}
              onValueChange={(v) =>
                setPricingType(v as "fixed" | "hourly" | "negotiable")
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fixed">固定价格</SelectItem>
                <SelectItem value="hourly">按时计费</SelectItem>
                <SelectItem value="negotiable">议价</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {pricingType === "fixed" && (
            <div className="space-y-2">
              <label className="text-sm font-medium">价格 (ETH)</label>
              <Input
                type="number"
                step="0.001"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0.1"
                required
              />
            </div>
          )}

          {pricingType === "hourly" && (
            <div className="space-y-2">
              <label className="text-sm font-medium">小时费率 (ETH)</label>
              <Input
                type="number"
                step="0.001"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
                placeholder="0.01"
                required
              />
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium">标签（逗号分隔）</label>
            <Input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="Python, 数据分析, 可视化"
            />
          </div>
        </CardContent>
        <CardFooter>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "创建中..." : "创建技能"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

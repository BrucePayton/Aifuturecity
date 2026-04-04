/**
 * SkillStore - 技能商店页面
 * 技能交易平台的核心页面，用于浏览、搜索、购买技能
 */

import { useState, useEffect } from "react";
import {
  Search,
  Filter,
  Star,
  TrendingUp,
  Clock,
  Users,
  Plus,
  ChevronRight,
  Heart,
  ShoppingCart,
  Tag,
  Award,
  DollarSign,
} from "lucide-react";
import { skillMarketplaceApi, SKILL_CATEGORIES, type Skill, type PaginatedResponse } from "../api/skill-marketplace";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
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

// 模拟用户 ID（实际应从认证获取）
const CURRENT_USER_ID = "user-001";

export function SkillStore() {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("createdAt");
  const [activeTab, setActiveTab] = useState("browse");

  useEffect(() => {
    loadSkills();
  }, [selectedCategory, sortBy]);

  const loadSkills = async () => {
    setLoading(true);
    try {
      const query: any = { limit: 20 };
      if (selectedCategory !== "all") {
        query.category = selectedCategory;
      }
      if (searchQuery) {
        query.search = searchQuery;
      }
      query.sortBy = sortBy;

      const response = await skillMarketplaceApi.listSkills(query);
      setSkills(response.items);
    } catch (error) {
      console.error("Failed to load skills:", error);
      // 使用模拟数据作为后备
      setSkills(getMockSkills());
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    loadSkills();
  };

  const formatPrice = (pricing: Skill["pricing"]) => {
    if (pricing.type === "negotiable") return "价格面议";
    if (pricing.type === "hourly") return `${pricing.rate} ETH/小时`;
    return `${pricing.amount || 0} ETH`;
  };

  const getCategoryLabel = (category: string) => {
    return SKILL_CATEGORIES.find((c) => c.value === category)?.label || category;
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
            <Button onClick={() => setActiveTab("create")} className="gap-2">
              <Plus className="h-4 w-4" />
              发布技能
            </Button>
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
            <Select value={sortBy} onValueChange={setSortBy}>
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
            {/* Skills Grid */}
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
            ) : skills.length === 0 ? (
              <div className="text-center py-12">
                <TrendingUp className="h-12 w-12 mx-auto text-slate-400 mb-4" />
                <h3 className="text-lg font-medium text-slate-900 dark:text-white">
                  暂无技能
                </h3>
                <p className="text-slate-600 dark:text-slate-400 mt-1">
                  成为第一个发布技能的人！
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {skills.map((skill) => (
                  <SkillCard key={skill.id} skill={skill} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="my-skills">
            <MySkills userId={CURRENT_USER_ID} />
          </TabsContent>

          <TabsContent value="orders">
            <MyOrders userId={CURRENT_USER_ID} />
          </TabsContent>

          <TabsContent value="create">
            <CreateSkill onSuccess={() => setActiveTab("browse")} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// Skill Card Component
function SkillCard({ skill }: { skill: Skill }) {
  const formatPrice = (pricing: Skill["pricing"]) => {
    if (pricing.type === "negotiable") return "价格面议";
    if (pricing.type === "hourly") return `${pricing.rate} ETH/小时`;
    return `${pricing.amount} ETH`;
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
              {skill.stats.avgRating.toFixed(1)}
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
          {skill.tags.slice(0, 3).map((tag) => (
            <Badge key={tag} variant="outline" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-1">
            <ShoppingCart className="h-4 w-4" />
            <span>{skill.stats.salesCount} 销量</span>
          </div>
          <div className="flex items-center gap-1">
            <TrendingUp className="h-4 w-4" />
            <span>{skill.stats.viewCount} 浏览</span>
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex items-center justify-between pt-0">
        <div className="text-lg font-bold text-slate-900 dark:text-white">
          {formatPrice(skill.pricing)}
        </div>
        <Button size="sm">
          立即购买
          <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </CardFooter>
    </Card>
  );
}

// My Skills Component
function MySkills({ userId }: { userId: string }) {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMySkills();
  }, [userId]);

  const loadMySkills = async () => {
    try {
      const response = await skillMarketplaceApi.listSkills({ ownerId: userId });
      setSkills(response.items);
    } catch (error) {
      setSkills(getMockSkills().filter((s) => s.ownerId === userId));
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-8">加载中...</div>;
  }

  if (skills.length === 0) {
    return (
      <div className="text-center py-12">
        <Award className="h-12 w-12 mx-auto text-slate-400 mb-4" />
        <h3 className="text-lg font-medium text-slate-900 dark:text-white">
          你还没有发布技能
        </h3>
        <p className="text-slate-600 dark:text-slate-400 mt-1">
          成为卖家，开始赚取收入！
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {skills.map((skill) => (
        <MySkillCard key={skill.id} skill={skill} />
      ))}
    </div>
  );
}

function MySkillCard({ skill }: { skill: Skill }) {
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
          <Badge className={statusColors[skill.status]}>{statusLabels[skill.status]}</Badge>
          <div className="flex items-center gap-1 text-amber-500">
            <DollarSign className="h-4 w-4" />
            <span className="text-sm font-medium">{skill.stats.totalEarnings.toFixed(4)} ETH</span>
          </div>
        </div>
        <CardTitle className="text-lg mt-2">{skill.name}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-2 text-sm">
          <div className="text-center p-2 bg-slate-50 dark:bg-slate-800 rounded">
            <div className="font-bold">{skill.stats.salesCount}</div>
            <div className="text-xs text-slate-500">销量</div>
          </div>
          <div className="text-center p-2 bg-slate-50 dark:bg-slate-800 rounded">
            <div className="font-bold">{skill.stats.viewCount}</div>
            <div className="text-xs text-slate-500">浏览</div>
          </div>
          <div className="text-center p-2 bg-slate-50 dark:bg-slate-800 rounded">
            <div className="font-bold">{skill.stats.avgRating.toFixed(1)}</div>
            <div className="text-xs text-slate-500">评分</div>
          </div>
        </div>
      </CardContent>
      <CardFooter className="gap-2">
        <Button variant="outline" size="sm" className="flex-1">
          编辑
        </Button>
        {skill.status === "draft" ? (
          <Button size="sm" className="flex-1">
            发布
          </Button>
        ) : (
          <Button variant="outline" size="sm" className="flex-1">
            下架
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}

// My Orders Component
function MyOrders({ userId }: { userId: string }) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 模拟加载订单
    setTimeout(() => {
      setOrders(getMockOrders());
      setLoading(false);
    }, 500);
  }, [userId]);

  if (loading) {
    return <div className="text-center py-8">加载中...</div>;
  }

  if (orders.length === 0) {
    return (
      <div className="text-center py-12">
        <ShoppingCart className="h-12 w-12 mx-auto text-slate-400 mb-4" />
        <h3 className="text-lg font-medium text-slate-900 dark:text-white">
          暂无订单
        </h3>
        <p className="text-slate-600 dark:text-slate-400 mt-1">
          浏览技能商店，发现感兴趣的内容！
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => (
        <Card key={order.id}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium">{order.skillName}</h4>
                <p className="text-sm text-slate-500">
                  {new Date(order.createdAt).toLocaleDateString()}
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
                  {order.status === "completed" ? "已完成" : order.status === "pending" ? "待支付" : order.status}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// Create Skill Component
function CreateSkill({ onSuccess }: { onSuccess: () => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("general");
  const [pricingType, setPricingType] = useState<"fixed" | "hourly" | "negotiable">("fixed");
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
        tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
        ownerId: CURRENT_USER_ID,
      });

      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "创建失败");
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
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 text-red-600 rounded-md text-sm">{error}</div>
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
              onValueChange={(v: any) => setPricingType(v)}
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

// Mock Data (临时使用)
function getMockSkills(): Skill[] {
  return [
    {
      id: "skill-001",
      tenantId: "default",
      ownerId: "user-002",
      name: "Python 数据分析专家",
      description: "专业的数据分析服务，包括数据清洗、可视化、统计分析和机器学习模型构建。",
      category: "data-analyst",
      pricing: { type: "fixed", amount: 0.1 },
      commissionRate: 0.1,
      status: "published",
      stats: { viewCount: 156, salesCount: 23, avgRating: 4.8, totalEarnings: 2.1 },
      tags: ["Python", "数据分析", "Pandas"],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: "skill-002",
      tenantId: "default",
      ownerId: "user-003",
      name: "React 前端开发",
      description: "快速构建高质量的 React 应用，包含组件设计、性能优化和测试。",
      category: "software-engineer",
      pricing: { type: "hourly", rate: 0.02, minHours: 1 },
      commissionRate: 0.1,
      status: "published",
      stats: { viewCount: 234, salesCount: 45, avgRating: 4.9, totalEarnings: 4.5 },
      tags: ["React", "TypeScript", "前端"],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: "skill-003",
      tenantId: "default",
      ownerId: "user-004",
      name: "智能合约审计",
      description: "专业的智能合约安全审计，发现潜在漏洞和安全隐患。",
      category: "qa-tester",
      pricing: { type: "fixed", amount: 0.5 },
      commissionRate: 0.1,
      status: "published",
      stats: { viewCount: 89, salesCount: 12, avgRating: 4.7, totalEarnings: 5.4 },
      tags: ["Solidity", "安全", "审计"],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
}

function getMockOrders() {
  return [
    {
      id: "order-001",
      skillName: "Python 数据分析服务",
      amount: 0.1,
      status: "completed",
      createdAt: "2026-03-15",
    },
    {
      id: "order-002",
      skillName: "React 前端开发",
      amount: 0.04,
      status: "pending",
      createdAt: "2026-04-01",
    },
  ];
}
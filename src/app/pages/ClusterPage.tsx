import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Badge } from "../components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Progress } from "../components/ui/progress";
import {
  Server,
  Plus,
  RefreshCw,
  Power,
  PowerOff,
  Trash2,
  Activity,
  Cpu,
  Globe,
  Clock,
  Shield,
  Terminal,
  AlertCircle,
  Radio,
} from "lucide-react";
import {
  skillMarketplaceApi,
  type OpenClawInstance,
  type OpenClawInstanceInput,
  type OpenClawInstanceStatus,
  type ClusterStats,
} from "../api/skill-marketplace";
import {
  fetchExecutionNodes,
  subscribeNodeUpdates,
  type NodeSummary,
  type NodeStatus,
} from "../api/orchestration";
import { wsHub } from "../api/ws-hub";
import { useAuth } from "../context/AuthContext";

export function ClusterPage() {
  const { tenantId } = useAuth();
  const [nodes, setNodes] = useState<NodeSummary[]>([]);
  const [instances, setInstances] = useState<OpenClawInstance[]>([]);
  const [stats, setStats] = useState<ClusterStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState<boolean>(() =>
    wsHub.isConnected(),
  );
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newInstance, setNewInstance] = useState<OpenClawInstanceInput>({
    name: "",
    type: "self-hosted",
    url: "",
    capacity: 5,
  });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [nodesData, instancesData, statsData] = await Promise.all([
        fetchExecutionNodes({ tenantId }),
        skillMarketplaceApi.listClusterInstances(tenantId),
        skillMarketplaceApi.getClusterStats(tenantId),
      ]);
      setNodes(nodesData);
      setInstances(Array.isArray(instancesData) ? instancesData : []);
      setStats(statsData);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "加载集群与节点数据失败";
      setError(msg);
      toast.error(`集群加载失败: ${msg}`);
    } finally {
      setLoading(false);
    }
  }, [tenantId]);

  useEffect(() => {
    void loadData();
    const interval = setInterval(() => {
      void loadData();
    }, 30_000);
    return () => clearInterval(interval);
  }, [loadData]);

  useEffect(() => {
    const unsubConn = wsHub.onConnectionChange((online) => {
      setWsConnected(online);
    });
    const unsubNode = subscribeNodeUpdates((updatedNode) => {
      setNodes((prev) => {
        const idx = prev.findIndex((n) => n.nodeId === updatedNode.nodeId);
        if (idx === -1) {
          return [updatedNode, ...prev];
        }
        const next = [...prev];
        next[idx] = updatedNode;
        return next;
      });
    });
    return () => {
      unsubConn();
      unsubNode();
    };
  }, []);

  const handleRegisterInstance = async () => {
    try {
      await skillMarketplaceApi.registerClusterInstance({
        ...newInstance,
        tenantId,
      });
      toast.success("OpenClaw 实例注册成功");
      setCreateDialogOpen(false);
      setNewInstance({ name: "", type: "self-hosted", url: "", capacity: 5 });
      await loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "注册实例失败";
      toast.error(msg);
    }
  };

  const handleHeartbeat = async (instanceId: string) => {
    try {
      await skillMarketplaceApi.clusterInstanceHeartbeat(instanceId);
      toast.success("心跳已上报");
      await loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "发送心跳失败";
      toast.error(msg);
    }
  };

  const handleSetStatus = async (
    instanceId: string,
    status: OpenClawInstanceStatus,
  ) => {
    try {
      await skillMarketplaceApi.setClusterInstanceStatus(instanceId, status);
      toast.success("实例状态已更新");
      await loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "修改状态失败";
      toast.error(msg);
    }
  };

  const handleDeregister = async (instanceId: string) => {
    try {
      await skillMarketplaceApi.deregisterClusterInstance(instanceId);
      toast.success("实例已注销");
      await loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "注销实例失败";
      toast.error(msg);
    }
  };

  const getStatusColor = (status: OpenClawInstanceStatus) => {
    switch (status) {
      case "online":
        return "bg-green-500";
      case "busy":
        return "bg-yellow-500";
      case "offline":
        return "bg-red-500";
      case "maintenance":
        return "bg-blue-500";
      default:
        return "bg-gray-500";
    }
  };

  const getStatusBadgeVariant = (
    status: OpenClawInstanceStatus,
  ): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case "online":
        return "default";
      case "busy":
        return "secondary";
      case "offline":
        return "destructive";
      case "maintenance":
        return "outline";
      default:
        return "outline";
    }
  };

  const getNodeStatusBadge = (status: NodeStatus) => {
    switch (status) {
      case "idle":
        return (
          <Badge variant="default" className="bg-emerald-600">
            在线空闲 (idle)
          </Badge>
        );
      case "busy":
        return (
          <Badge variant="secondary" className="bg-amber-500/20 text-amber-300">
            执行中 (busy)
          </Badge>
        );
      case "draining":
        return <Badge variant="outline">排空中 (draining)</Badge>;
      case "offline":
      default:
        return <Badge variant="destructive">已离线 (offline)</Badge>;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "platform":
        return "平台实例";
      case "self-hosted":
        return "自托管";
      case "temporary":
        return "临时";
      default:
        return type;
    }
  };

  const getLoadPercentage = (current: number, max: number) => {
    if (!max || max <= 0) return 0;
    return Math.min(100, Math.round((current / max) * 100));
  };

  const onlineNodes = nodes.filter((n) => n.status !== "offline");
  const totalNodeSlots = onlineNodes.reduce((acc, n) => acc + n.maxSlots, 0);
  const activeNodeSlots = onlineNodes.reduce(
    (acc, n) => acc + n.activeSlots,
    0,
  );

  return (
    <div className="container mx-auto py-6 px-4">
      <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            集群与执行节点管理
            <span
              className={`text-xs font-normal px-2.5 py-1 rounded-full border flex items-center gap-1.5 ${
                wsConnected
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                  : "bg-amber-500/10 text-amber-400 border-amber-500/30"
              }`}
            >
              <Radio className="w-3 h-3" />
              {wsConnected ? "WS Hub 实时订阅中" : "WS 重连中"}
            </span>
          </h1>
          <p className="text-muted-foreground mt-1">
            实时监控多终端 Orca / OpenClaw 桥接宿主机节点与集群资源 (当前租户:{" "}
            <code className="text-xs font-mono">{tenantId}</code>)
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => void loadData()}
            disabled={loading}
          >
            <RefreshCw
              className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`}
            />
            刷新
          </Button>
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                注册实例
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>注册 OpenClaw 实例</DialogTitle>
                <DialogDescription>
                  添加新的 OpenClaw 实例到当前租户集群
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="instanceName">实例名称</Label>
                  <Input
                    id="instanceName"
                    value={newInstance.name}
                    onChange={(e) =>
                      setNewInstance({ ...newInstance, name: e.target.value })
                    }
                    placeholder="例如: 深圳节点 1"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="instanceType">实例类型</Label>
                  <select
                    id="instanceType"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={newInstance.type}
                    onChange={(e) =>
                      setNewInstance({
                        ...newInstance,
                        type: e.target.value as OpenClawInstanceInput["type"],
                      })
                    }
                  >
                    <option value="platform">平台实例</option>
                    <option value="self-hosted">自托管</option>
                    <option value="temporary">临时实例</option>
                  </select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="instanceUrl">WebSocket URL</Label>
                  <Input
                    id="instanceUrl"
                    value={newInstance.url}
                    onChange={(e) =>
                      setNewInstance({ ...newInstance, url: e.target.value })
                    }
                    placeholder="ws://localhost:18789"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="instanceToken">Token (可选)</Label>
                  <Input
                    id="instanceToken"
                    type="password"
                    value={newInstance.token ?? ""}
                    onChange={(e) =>
                      setNewInstance({ ...newInstance, token: e.target.value })
                    }
                    placeholder="实例认证 Token"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="instanceCapacity">容量</Label>
                  <Input
                    id="instanceCapacity"
                    type="number"
                    value={newInstance.capacity}
                    onChange={(e) =>
                      setNewInstance({
                        ...newInstance,
                        capacity: parseInt(e.target.value, 10) || 1,
                      })
                    }
                    min={1}
                    max={100}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="instanceRegion">区域 (可选)</Label>
                  <Input
                    id="instanceRegion"
                    value={newInstance.region ?? ""}
                    onChange={(e) =>
                      setNewInstance({ ...newInstance, region: e.target.value })
                    }
                    placeholder="例如: cn-shenzhen"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={() => void handleRegisterInstance()}>
                  注册
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm text-red-300">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
            <span>网关请求失败：{error}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadData()}
            className="gap-1.5"
          >
            <RefreshCw className="w-4 h-4" />
            重试
          </Button>
        </div>
      )}

      {/* Summary Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              在线桥接宿主节点
            </CardTitle>
            <Terminal className="w-4 h-4 text-cyan-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-cyan-400">
              {onlineNodes.length}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                / {nodes.length}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              并发槽位: {activeNodeSlots}/{totalNodeSlots}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">总集群实例数</CardTitle>
            <Server className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.total ?? 0}</div>
            <p className="text-xs text-muted-foreground">
              容量: {stats?.totalCapacity ?? 0} | 负载:{" "}
              {stats?.totalLoad ?? 0}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">在线实例</CardTitle>
            <Activity className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {stats?.online ?? 0}
            </div>
            <p className="text-xs text-muted-foreground">正常运行中</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">忙碌实例</CardTitle>
            <Cpu className="w-4 h-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {stats?.busy ?? 0}
            </div>
            <p className="text-xs text-muted-foreground">处理任务中</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">离线实例</CardTitle>
            <PowerOff className="w-4 h-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {stats?.offline ?? 0}
            </div>
            <p className="text-xs text-muted-foreground">需要检查</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="nodes" className="w-full">
        <TabsList>
          <TabsTrigger value="nodes">
            执行宿主机节点 ({nodes.length})
          </TabsTrigger>
          <TabsTrigger value="instances">
            OpenClaw 实例 ({instances.length})
          </TabsTrigger>
          <TabsTrigger value="available">可用实例探测</TabsTrigger>
        </TabsList>

        <TabsContent value="nodes">
          <Card>
            <CardHeader>
              <CardTitle>
                在线执行宿主机节点 (`/api/nodes` · `/ws/node-bridge`)
              </CardTitle>
              <CardDescription>
                通过 `orca aifc bridge` 或 `/ws/openclaw-inbound`
                多连接池实时注册的宿主机节点，接收 `node.updated` 实时推送
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading && nodes.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                  正在从网关查询执行宿主机节点...
                </div>
              ) : nodes.length === 0 ? (
                <div className="text-center py-10 space-y-2">
                  <Terminal className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
                  <p className="text-muted-foreground">
                    当前暂无已接入的宿主机桥接节点
                  </p>
                  <p className="text-xs text-muted-foreground font-mono">
                    可通过 `orca aifc bridge --gateway
                    ws://127.0.0.1:3001/ws/node-bridge --node-id node-a` 接入
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>状态</TableHead>
                      <TableHead>节点 ID / 主机名</TableHead>
                      <TableHead>宿主类型</TableHead>
                      <TableHead>并发槽位 (active/max)</TableHead>
                      <TableHead>安全沙箱后端 (sandboxBackends)</TableHead>
                      <TableHead>支持方言 / Worktree</TableHead>
                      <TableHead>最后心跳 (lastHeartbeatAt)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {nodes.map((node) => {
                      const pct = getLoadPercentage(
                        node.activeSlots,
                        node.maxSlots,
                      );
                      const backends =
                        node.capabilities?.sandboxBackends ?? [];
                      const dialects = node.capabilities?.dialects ?? [];
                      return (
                        <TableRow key={node.nodeId}>
                          <TableCell>{getNodeStatusBadge(node.status)}</TableCell>
                          <TableCell>
                            <div className="font-mono font-medium text-sm">
                              {node.nodeId}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {node.hostname}
                            </div>
                            {node.repoRoots?.length > 0 && (
                              <div
                                className="text-[11px] text-muted-foreground font-mono truncate max-w-[240px]"
                                title={node.repoRoots.join(", ")}
                              >
                                {node.repoRoots[0]}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="font-mono">
                              {node.hostType}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="w-[120px]">
                              <div className="flex justify-between text-xs mb-1 font-mono">
                                <span>
                                  {node.activeSlots}/{node.maxSlots}
                                </span>
                                <span>{pct}%</span>
                              </div>
                              <Progress value={pct} />
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {backends.length > 0 ? (
                                backends.map((backend) => (
                                  <Badge
                                    key={backend}
                                    variant="secondary"
                                    className="text-xs gap-1 font-mono"
                                  >
                                    <Shield className="w-3 h-3 text-cyan-400" />
                                    {backend}
                                  </Badge>
                                ))
                              ) : (
                                <span className="text-xs text-muted-foreground">
                                  -
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1 max-w-[220px]">
                              {node.capabilities?.supportsWorktree && (
                                <Badge
                                  variant="outline"
                                  className="text-[11px] border-emerald-500/40 text-emerald-400"
                                >
                                  worktree
                                </Badge>
                              )}
                              {dialects.map((d) => (
                                <Badge
                                  key={d}
                                  variant="outline"
                                  className="text-[11px]"
                                >
                                  {d}
                                </Badge>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell>
                            {node.lastHeartbeatAt ? (
                              <div className="flex items-center gap-1 text-xs text-muted-foreground font-mono">
                                <Clock className="w-3 h-3" />
                                {new Date(
                                  node.lastHeartbeatAt,
                                ).toLocaleTimeString()}
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                -
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="instances">
          <Card>
            <CardHeader>
              <CardTitle>OpenClaw 实例</CardTitle>
              <CardDescription>集群中所有注册的计算实例</CardDescription>
            </CardHeader>
            <CardContent>
              {loading && instances.length === 0 ? (
                <div className="text-center py-10">加载中...</div>
              ) : instances.length === 0 ? (
                <div className="text-center py-10">
                  <Server className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">暂无注册实例</p>
                  <Button
                    className="mt-4"
                    onClick={() => setCreateDialogOpen(true)}
                  >
                    注册第一个实例
                  </Button>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>状态</TableHead>
                      <TableHead>名称</TableHead>
                      <TableHead>类型</TableHead>
                      <TableHead>URL</TableHead>
                      <TableHead>区域</TableHead>
                      <TableHead>负载</TableHead>
                      <TableHead>最后心跳</TableHead>
                      <TableHead>操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {instances.map((instance) => {
                      const pct = getLoadPercentage(
                        instance.currentLoad,
                        instance.capacity,
                      );
                      return (
                        <TableRow key={instance.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div
                                className={`w-2 h-2 rounded-full ${getStatusColor(
                                  instance.status,
                                )}`}
                              />
                              <Badge
                                variant={getStatusBadgeVariant(instance.status)}
                              >
                                {instance.status === "online"
                                  ? "在线"
                                  : instance.status === "busy"
                                    ? "忙碌"
                                    : instance.status === "offline"
                                      ? "离线"
                                      : "维护"}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell className="font-medium">
                            {instance.name}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {getTypeLabel(instance.type)}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground truncate max-w-[200px]">
                            {instance.url}
                          </TableCell>
                          <TableCell>{instance.region || "-"}</TableCell>
                          <TableCell>
                            <div className="w-[100px]">
                              <div className="flex justify-between text-xs mb-1">
                                <span>
                                  {instance.currentLoad}/{instance.capacity}
                                </span>
                                <span>{pct}%</span>
                              </div>
                              <Progress value={pct} />
                            </div>
                          </TableCell>
                          <TableCell>
                            {instance.lastHeartbeat ? (
                              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Clock className="w-3 h-3" />
                                {new Date(
                                  instance.lastHeartbeat,
                                ).toLocaleTimeString()}
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                -
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => void handleHeartbeat(instance.id)}
                                title="发送心跳"
                              >
                                <RefreshCw className="w-4 h-4" />
                              </Button>
                              {instance.status !== "maintenance" && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    void handleSetStatus(
                                      instance.id,
                                      "maintenance",
                                    )
                                  }
                                  title="设为维护"
                                >
                                  <Power className="w-4 h-4" />
                                </Button>
                              )}
                              {instance.status === "maintenance" && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    void handleSetStatus(instance.id, "online")
                                  }
                                  title="恢复在线"
                                >
                                  <PowerOff className="w-4 h-4" />
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  void handleDeregister(instance.id)
                                }
                                title="注销实例"
                              >
                                <Trash2 className="w-4 h-4 text-red-500" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="available">
          <Card>
            <CardHeader>
              <CardTitle>可用实例</CardTitle>
              <CardDescription>当前可分配任务的实例</CardDescription>
            </CardHeader>
            <CardContent>
              <AvailableInstanceCard tenantId={tenantId} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function AvailableInstanceCard({ tenantId }: { tenantId: string }) {
  const [available, setAvailable] = useState<OpenClawInstance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAvailable = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await skillMarketplaceApi.getAvailableInstance(tenantId);
      setAvailable(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "查询可用实例失败";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [tenantId]);

  useEffect(() => {
    void loadAvailable();
  }, [loadAvailable]);

  if (loading) {
    return <div className="text-center py-10">加载中...</div>;
  }

  if (error) {
    return (
      <div className="text-center py-8 space-y-3">
        <p className="text-sm text-red-400">查询失败：{error}</p>
        <Button variant="outline" onClick={() => void loadAvailable()}>
          <RefreshCw className="w-4 h-4 mr-2" />
          重试
        </Button>
      </div>
    );
  }

  if (!available) {
    return (
      <div className="text-center py-10">
        <Globe className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">暂无可用实例</p>
        <Button
          className="mt-4"
          variant="outline"
          onClick={() => void loadAvailable()}
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          重试
        </Button>
      </div>
    );
  }

  return (
    <div className="border rounded-lg p-4">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-lg font-semibold">{available.name}</h3>
          <p className="text-sm text-muted-foreground">{available.url}</p>
        </div>
        <Badge variant="default">可用</Badge>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-4">
        <div>
          <div className="text-sm text-muted-foreground">容量</div>
          <div className="text-lg font-medium">{available.capacity}</div>
        </div>
        <div>
          <div className="text-sm text-muted-foreground">当前负载</div>
          <div className="text-lg font-medium">{available.currentLoad}</div>
        </div>
        <div>
          <div className="text-sm text-muted-foreground">可用槽位</div>
          <div className="text-lg font-medium">
            {available.capacity - available.currentLoad}
          </div>
        </div>
      </div>
    </div>
  );
}

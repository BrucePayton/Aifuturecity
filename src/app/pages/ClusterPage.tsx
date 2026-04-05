import { useState, useEffect } from "react";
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
} from "lucide-react";
import {
  skillMarketplaceApi,
  OpenClawInstance,
  OpenClawInstanceInput,
  OpenClawInstanceStatus,
  ClusterStats,
} from "../api/skill-marketplace";

// 当前租户 ID（实际应从 auth context 获取）
const CURRENT_TENANT_ID = "tenant-001";

export function ClusterPage() {
  const [instances, setInstances] = useState<OpenClawInstance[]>([]);
  const [stats, setStats] = useState<ClusterStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newInstance, setNewInstance] = useState<OpenClawInstanceInput>({
    name: "",
    type: "self-hosted",
    url: "",
    capacity: 5,
  });

  useEffect(() => {
    loadData();
    // 定时刷新
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [instancesData, statsData] = await Promise.all([
        skillMarketplaceApi.listClusterInstances(CURRENT_TENANT_ID),
        skillMarketplaceApi.getClusterStats(CURRENT_TENANT_ID),
      ]);
      setInstances(instancesData);
      setStats(statsData);
    } catch (error) {
      console.error("Failed to load cluster data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterInstance = async () => {
    try {
      await skillMarketplaceApi.registerClusterInstance({
        ...newInstance,
        tenantId: CURRENT_TENANT_ID,
      });
      setCreateDialogOpen(false);
      setNewInstance({ name: "", type: "self-hosted", url: "", capacity: 5 });
      loadData();
    } catch (error) {
      console.error("Failed to register instance:", error);
    }
  };

  const handleHeartbeat = async (instanceId: string) => {
    try {
      await skillMarketplaceApi.clusterInstanceHeartbeat(instanceId);
      loadData();
    } catch (error) {
      console.error("Failed to send heartbeat:", error);
    }
  };

  const handleSetStatus = async (instanceId: string, status: OpenClawInstanceStatus) => {
    try {
      await skillMarketplaceApi.setClusterInstanceStatus(instanceId, status);
      loadData();
    } catch (error) {
      console.error("Failed to set status:", error);
    }
  };

  const handleDeregister = async (instanceId: string) => {
    try {
      await skillMarketplaceApi.deregisterClusterInstance(instanceId);
      loadData();
    } catch (error) {
      console.error("Failed to deregister:", error);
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

  const getStatusBadge = (status: OpenClawInstanceStatus) => {
    switch (status) {
      case "online":
        return "default";
      case "busy":
        return "warning";
      case "offline":
        return "destructive";
      case "maintenance":
        return "secondary";
      default:
        return "outline";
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

  const getLoadPercentage = (instance: OpenClawInstance) => {
    if (instance.capacity === 0) return 0;
    return Math.round((instance.currentLoad / instance.capacity) * 100);
  };

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">集群管理</h1>
          <p className="text-muted-foreground">管理 OpenClaw 实例和集群资源</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={loadData} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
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
                <DialogDescription>添加新的 OpenClaw 实例到集群</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="instanceName">实例名称</Label>
                  <Input
                    id="instanceName"
                    value={newInstance.name}
                    onChange={(e) => setNewInstance({ ...newInstance, name: e.target.value })}
                    placeholder="例如: 深圳节点 1"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="instanceType">实例类型</Label>
                  <select
                    id="instanceType"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={newInstance.type}
                    onChange={(e) => setNewInstance({ ...newInstance, type: e.target.value as any })}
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
                    onChange={(e) => setNewInstance({ ...newInstance, url: e.target.value })}
                    placeholder="ws://localhost:18789"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="instanceToken">Token (可选)</Label>
                  <Input
                    id="instanceToken"
                    type="password"
                    value={newInstance.token}
                    onChange={(e) => setNewInstance({ ...newInstance, token: e.target.value })}
                    placeholder="实例认证 Token"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="instanceCapacity">容量</Label>
                  <Input
                    id="instanceCapacity"
                    type="number"
                    value={newInstance.capacity}
                    onChange={(e) => setNewInstance({ ...newInstance, capacity: parseInt(e.target.value) })}
                    min={1}
                    max={100}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="instanceRegion">区域 (可选)</Label>
                  <Input
                    id="instanceRegion"
                    value={newInstance.region}
                    onChange={(e) => setNewInstance({ ...newInstance, region: e.target.value })}
                    placeholder="例如: cn-shenzhen"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleRegisterInstance}>注册</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">总实例数</CardTitle>
              <Server className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
              <p className="text-xs text-muted-foreground">
                容量: {stats.totalCapacity} | 负载: {stats.totalLoad}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">在线</CardTitle>
              <Activity className="w-4 h-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.online}</div>
              <p className="text-xs text-muted-foreground">正常运行中</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">忙碌</CardTitle>
              <Cpu className="w-4 h-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">{stats.busy}</div>
              <p className="text-xs text-muted-foreground">处理任务中</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">离线</CardTitle>
              <PowerOff className="w-4 h-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{stats.offline}</div>
              <p className="text-xs text-muted-foreground">需要检查</p>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="instances" className="w-full">
        <TabsList>
          <TabsTrigger value="instances">实例列表</TabsTrigger>
          <TabsTrigger value="available">可用实例</TabsTrigger>
        </TabsList>

        <TabsContent value="instances">
          <Card>
            <CardHeader>
              <CardTitle>OpenClaw 实例</CardTitle>
              <CardDescription>集群中所有注册的计算实例</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-10">加载中...</div>
              ) : instances.length === 0 ? (
                <div className="text-center py-10">
                  <Server className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">暂无注册实例</p>
                  <Button className="mt-4" onClick={() => setCreateDialogOpen(true)}>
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
                    {instances.map((instance) => (
                      <TableRow key={instance.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${getStatusColor(instance.status)}`} />
                            <Badge variant={getStatusBadge(instance.status)}>
                              {instance.status === "online" ? "在线" :
                               instance.status === "busy" ? "忙碌" :
                               instance.status === "offline" ? "离线" : "维护"}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">{instance.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{getTypeLabel(instance.type)}</Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground truncate max-w-[200px]">
                          {instance.url}
                        </TableCell>
                        <TableCell>{instance.region || "-"}</TableCell>
                        <TableCell>
                          <div className="w-[100px]">
                            <div className="flex justify-between text-xs mb-1">
                              <span>{instance.currentLoad}/{instance.capacity}</span>
                              <span>{getLoadPercentage(instance)}%</span>
                            </div>
                            <Progress value={getLoadPercentage(instance)} />
                          </div>
                        </TableCell>
                        <TableCell>
                          {instance.lastHeartbeat ? (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock className="w-3 h-3" />
                              {new Date(instance.lastHeartbeat).toLocaleTimeString()}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleHeartbeat(instance.id)}
                              title="发送心跳"
                            >
                              <RefreshCw className="w-4 h-4" />
                            </Button>
                            {instance.status !== "maintenance" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleSetStatus(instance.id, "maintenance")}
                                title="设为维护"
                              >
                                <Power className="w-4 h-4" />
                              </Button>
                            )}
                            {instance.status === "maintenance" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleSetStatus(instance.id, "online")}
                                title="恢复在线"
                              >
                                <PowerOff className="w-4 h-4" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeregister(instance.id)}
                              title="注销实例"
                            >
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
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
              <AvailableInstanceCard />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function AvailableInstanceCard() {
  const [available, setAvailable] = useState<OpenClawInstance | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAvailable();
  }, []);

  const loadAvailable = async () => {
    try {
      setLoading(true);
      const data = await skillMarketplaceApi.getAvailableInstance(CURRENT_TENANT_ID);
      setAvailable(data);
    } catch (error) {
      console.error("Failed to load available instance:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-10">加载中...</div>;
  }

  if (!available) {
    return (
      <div className="text-center py-10">
        <Globe className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">暂无可用实例</p>
        <Button className="mt-4" variant="outline" onClick={loadAvailable}>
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
          <div className="text-lg font-medium">{available.capacity - available.currentLoad}</div>
        </div>
      </div>
    </div>
  );
}
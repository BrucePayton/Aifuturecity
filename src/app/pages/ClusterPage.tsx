import { ResourceGuardrails } from '../components/ResourceGuardrails';
import { NodePairingDialog } from '../components/NodePairingDialog';
import { revokeNodeCredential } from '../api/projects';
import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Progress } from '../components/ui/progress';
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
  Zap,
  MousePointerClick,
  HardDrive,
  CalendarClock,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';
import {
  skillMarketplaceApi,
  type OpenClawInstance,
  type OpenClawInstanceInput,
  type OpenClawInstanceStatus,
  type ClusterStats,
} from '../api/skill-marketplace';
import {
  fetchExecutionNodes,
  subscribeNodeUpdates,
  subscribeOrchestrationPreempted,
  triggerSchedulerTick,
  type NodeAvailability,
  type NodeStatus,
  type NodeSummary,
  type OrchestrationPreemptedEventData,
  type SchedulerTickResponse,
} from '../api/orchestration';
import { wsHub } from '../api/ws-hub';
import { useAuth } from '../context/AuthContext';

type AvailabilityFilter = NodeAvailability | 'all';

const AVAILABILITY_FILTER_OPTIONS: Array<{
  value: AvailabilityFilter;
  label: string;
}> = [
  { value: 'all', label: '全部节点' },
  { value: 'idle_ready', label: '闲时就绪 (idle_ready)' },
  { value: 'user_active_busy', label: '员工活跃办公 (user_active_busy)' },
  { value: 'slot_full', label: '槽位已满 (slot_full)' },
  { value: 'outside_window', label: '非接单时段 (outside_window)' },
  { value: 'draining', label: '排空让出 (draining)' },
  { value: 'offline', label: '离线 (offline)' },
];

function resolveEffectiveAvailability(node: NodeSummary): NodeAvailability {
  if (node.availability) return node.availability;
  if (node.status === 'offline') return 'offline';
  if (node.status === 'draining') return 'draining';
  if (node.maxSlots > 0 && node.activeSlots >= node.maxSlots) return 'slot_full';
  return 'idle_ready';
}

function formatIdleDuration(seconds?: number): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) {
    return '未上报';
  }
  const rounded = Math.floor(seconds);
  if (rounded < 60) {
    return `${rounded}s`;
  }
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  if (mins < 60) {
    return `${mins}m ${secs}s (${rounded}s)`;
  }
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hours}h ${remMins}m (${rounded}s)`;
}

function renderAvailabilityBadge(availability: NodeAvailability) {
  switch (availability) {
    case 'idle_ready':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          闲时就绪 · idle_ready
        </span>
      );
    case 'user_active_busy':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/15 text-amber-300 border border-amber-500/35">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
          活跃办公中 · user_active_busy
        </span>
      );
    case 'slot_full':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-500/15 text-blue-300 border border-blue-500/35">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
          槽位已满 · slot_full
        </span>
      );
    case 'outside_window':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-700/40 text-slate-300 border border-slate-600/50">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
          非接单时段 · outside_window
        </span>
      );
    case 'draining':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-500/15 text-orange-300 border border-orange-500/35">
          <span className="w-1.5 h-1.5 rounded-full bg-orange-400" />
          排空让出中 · draining
        </span>
      );
    case 'offline':
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-500/15 text-red-300 border border-red-500/35">
          <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
          已离线 · offline
        </span>
      );
  }
}

function getNodeStatusBadge(status: NodeStatus) {
  switch (status) {
    case 'idle':
      return (
        <Badge variant="outline" className="border-emerald-500/30 text-emerald-300 text-[11px]">
          status: idle
        </Badge>
      );
    case 'busy':
      return (
        <Badge variant="outline" className="border-cyan-500/30 text-cyan-300 text-[11px]">
          status: busy
        </Badge>
      );
    case 'draining':
      return (
        <Badge variant="outline" className="border-orange-500/30 text-orange-300 text-[11px]">
          status: draining
        </Badge>
      );
    case 'offline':
    default:
      return (
        <Badge variant="destructive" className="text-[11px]">
          status: offline
        </Badge>
      );
  }
}

export function ClusterPage() {
  const { tenantId, hasPermission } = useAuth();
  const [revoking, setRevoking] = useState<string>();
  const [nodes, setNodes] = useState<NodeSummary[]>([]);
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>('all');
  const availabilityFilterRef = useRef<AvailabilityFilter>(availabilityFilter);
  availabilityFilterRef.current = availabilityFilter;

  const [instances, setInstances] = useState<OpenClawInstance[]>([]);
  const [stats, setStats] = useState<ClusterStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [schedulingTick, setSchedulingTick] = useState(false);
  const [lastTickResult, setLastTickResult] =
    useState<SchedulerTickResponse | null>(null);
  const [lastPreemptEvent, setLastPreemptEvent] =
    useState<OrchestrationPreemptedEventData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState<boolean>(() =>
    wsHub.isConnected(),
  );
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newInstance, setNewInstance] = useState<OpenClawInstanceInput>({
    name: '',
    type: 'self-hosted',
    url: '',
    capacity: 5,
  });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [nodesData, instancesData, statsData] = await Promise.all([
        fetchExecutionNodes({
          tenantId,
          availability:
            availabilityFilter === 'all' ? undefined : availabilityFilter,
        }),
        skillMarketplaceApi.listClusterInstances(tenantId),
        skillMarketplaceApi.getClusterStats(tenantId),
      ]);
      setNodes(nodesData);
      setInstances(Array.isArray(instancesData) ? instancesData : []);
      setStats(statsData);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '加载集群与节点数据失败';
      setError(msg);
      toast.error(`集群加载失败: ${msg}`);
    } finally {
      setLoading(false);
    }
  }, [tenantId, availabilityFilter]);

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
      const filter = availabilityFilterRef.current;
      const effectiveAvail = resolveEffectiveAvailability(updatedNode);
      setNodes((prev) => {
        const matchesFilter = filter === 'all' || effectiveAvail === filter;
        const idx = prev.findIndex((n) => n.nodeId === updatedNode.nodeId);
        if (!matchesFilter) {
          if (idx === -1) return prev;
          return prev.filter((n) => n.nodeId !== updatedNode.nodeId);
        }
        if (idx === -1) {
          return [updatedNode, ...prev];
        }
        const next = [...prev];
        next[idx] = updatedNode;
        return next;
      });
    });

    const unsubPreempt = subscribeOrchestrationPreempted((ev) => {
      setLastPreemptEvent(ev);
      toast.warning(
        `零打扰让出抢占: 节点 ${ev.nodeId} 检测到员工活跃 (HID 空闲 ${ev.hidIdleSec}s)，任务 ${ev.taskId} 已回退重排 (#${ev.requeueCount ?? 1})`,
      );
      void loadData();
    });

    return () => {
      unsubConn();
      unsubNode();
      unsubPreempt();
    };
  }, [loadData]);

  const handleTriggerSchedulerTick = async () => {
    try {
      setSchedulingTick(true);
      setError(null);
      const result = await triggerSchedulerTick();
      setLastTickResult(result);
      if (result.matched.length > 0) {
        toast.success(
          `智能闲时调度完成：评估 ${result.evaluatedTasks} 个待派任务，成功撮合 ${result.matched.length} 单`,
        );
      } else {
        toast.info(
          `智能闲时调度已执行：评估 ${result.evaluatedTasks} 个任务，在线节点 ${result.onlineNodes} 台，当前无新增匹配单`,
        );
      }
      await loadData();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : '触发智能闲时调度失败';
      setError(msg);
      toast.error(msg);
    } finally {
      setSchedulingTick(false);
    }
  };

  const handleRegisterInstance = async () => {
    try {
      await skillMarketplaceApi.registerClusterInstance({
        ...newInstance,
        tenantId,
      });
      toast.success('OpenClaw 实例注册成功');
      setCreateDialogOpen(false);
      setNewInstance({ name: '', type: 'self-hosted', url: '', capacity: 5 });
      await loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '注册实例失败';
      toast.error(msg);
    }
  };

  const handleHeartbeat = async (instanceId: string) => {
    try {
      await skillMarketplaceApi.clusterInstanceHeartbeat(instanceId);
      toast.success('心跳已上报');
      await loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '发送心跳失败';
      toast.error(msg);
    }
  };

  const handleSetStatus = async (
    instanceId: string,
    status: OpenClawInstanceStatus,
  ) => {
    try {
      await skillMarketplaceApi.setClusterInstanceStatus(instanceId, status);
      toast.success('实例状态已更新');
      await loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '修改状态失败';
      toast.error(msg);
    }
  };

  const handleDeregister = async (instanceId: string) => {
    try {
      await skillMarketplaceApi.deregisterClusterInstance(instanceId);
      toast.success('实例已注销');
      await loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '注销实例失败';
      toast.error(msg);
    }
  };

  const getStatusColor = (status: OpenClawInstanceStatus) => {
    switch (status) {
      case 'online':
        return 'bg-green-500';
      case 'busy':
        return 'bg-yellow-500';
      case 'offline':
        return 'bg-red-500';
      case 'maintenance':
        return 'bg-blue-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getStatusBadgeVariant = (
    status: OpenClawInstanceStatus,
  ): 'default' | 'secondary' | 'destructive' | 'outline' => {
    switch (status) {
      case 'online':
        return 'default';
      case 'busy':
        return 'secondary';
      case 'offline':
        return 'destructive';
      case 'maintenance':
        return 'outline';
      default:
        return 'outline';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'platform':
        return '平台实例';
      case 'self-hosted':
        return '自托管';
      case 'temporary':
        return '临时';
      default:
        return type;
    }
  };

  const getLoadPercentage = (current: number, max: number) => {
    if (!max || max <= 0) return 0;
    return Math.min(100, Math.round((current / max) * 100));
  };

  async function revoke(nodeId: string) {
    if (!window.confirm(`确认吊销 ${nodeId} 的凭证并立即下线？该凭证将无法再次连接。`)) return;
    setRevoking(nodeId);
    try {
      await revokeNodeCredential(nodeId);
      toast.success('节点凭证已吊销');
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '吊销失败');
    } finally {
      setRevoking(undefined);
    }
  }

  const onlineNodes = nodes.filter((n) => n.status !== 'offline');
  const idleReadyNodes = nodes.filter(
    (n) => resolveEffectiveAvailability(n) === 'idle_ready',
  );
  const totalNodeSlots = onlineNodes.reduce((acc, n) => acc + n.maxSlots, 0);
  const activeNodeSlots = onlineNodes.reduce(
    (acc, n) => acc + n.activeSlots,
    0,
  );
  const totalPreemptions = nodes.reduce(
    (acc, n) => acc + (n.telemetry?.preemptCount ?? 0),
    0,
  );

  return (
    <div className="container mx-auto py-6 px-4 space-y-6">
      <ResourceGuardrails />
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3 flex-wrap">
            多终端闲时感知与调度大盘
            <span
              className={`text-xs font-normal px-2.5 py-1 rounded-full border flex items-center gap-1.5 ${
                wsConnected
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                  : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
              }`}
            >
              <Radio className="w-3 h-3" />
              {wsConnected ? 'WS Hub 实时遥测订阅中' : 'WS 重连中'}
            </span>
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            实时监控 AIFutureCity 多终端执行节点闲忙遥测、零打扰让出抢占与 OpenClaw 集群资源 (当前租户:{' '}
            <code className="text-xs font-mono">{tenantId}</code>)
          </p>
        </div>

        <div className="flex gap-2 flex-wrap">
          {hasPermission('node:pair') ? <NodePairingDialog key={tenantId} /> : <Button disabled>配对节点 · 缺少 node:pair 权限</Button>}
          <Button
            variant="default"
            onClick={() => void handleTriggerSchedulerTick()}
            disabled={schedulingTick}
            className="bg-cyan-600 hover:bg-cyan-500 text-white"
          >
            <Zap
              className={`w-4 h-4 mr-2 ${schedulingTick ? 'animate-pulse' : ''}`}
            />
            {schedulingTick ? '正在撮合闲时节点...' : '立即触发智能闲时调度'}
          </Button>
          <Button
            variant="outline"
            onClick={() => void loadData()}
            disabled={loading}
          >
            <RefreshCw
              className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`}
            />
            刷新
          </Button>
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="secondary">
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
                        type: e.target.value as OpenClawInstanceInput['type'],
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
                    value={newInstance.token ?? ''}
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
                    value={newInstance.region ?? ''}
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
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 flex items-center justify-between gap-4">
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

      {/* Manual Scheduler Tick Feedback Banner */}
      {lastTickResult && (
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-xs text-cyan-100 flex items-center justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <div className="font-medium flex items-center gap-2 text-cyan-300">
              <CheckCircle2 className="w-4 h-4" />
              智能闲时调度器回执 (`POST /api/orchestration/scheduler/tick`)
            </div>
            <div className="text-slate-200">
              评估待调度任务 <strong className="font-mono">{lastTickResult.evaluatedTasks}</strong> 个 · 在线节点{' '}
              <strong className="font-mono">{lastTickResult.onlineNodes}</strong> 台 · 本轮撮合派单{' '}
              <strong className="font-mono text-emerald-300">{lastTickResult.matched.length}</strong> 单
              {lastTickResult.matched.length > 0 && (
                <span className="ml-2 font-mono text-cyan-200">
                  (
                  {lastTickResult.matched
                    .map(
                      (m) =>
                        `${m.taskId} → ${m.nodeId} [score=${m.score.toFixed(1)}]`,
                    )
                    .join(' ; ')}
                  )
                </span>
              )}
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLastTickResult(null)}
            className="text-cyan-300 hover:text-white"
          >
            关闭
          </Button>
        </div>
      )}

      {/* Live Preemption Event Banner */}
      {lastPreemptEvent && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-100 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2.5">
            <RotateCcw className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span>
              <strong>零打扰抢占让出 (`orchestration.preempted`)：</strong>
              节点 <code className="font-mono">{lastPreemptEvent.nodeId}</code> 因{' '}
              <code className="font-mono">{lastPreemptEvent.reason}</code> (HID 空闲{' '}
              {lastPreemptEvent.hidIdleSec}s) 主动释放槽位，Dispatch{' '}
              <code className="font-mono">{lastPreemptEvent.dispatchId}</code> 已让出，任务{' '}
              <code className="font-mono">{lastPreemptEvent.taskId}</code> 已重置回 ready 重排 (累计重排 #{lastPreemptEvent.requeueCount ?? 1})
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLastPreemptEvent(null)}
            className="text-amber-300 hover:text-white"
          >
            知道了
          </Button>
        </div>
      )}

      {/* Summary Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              AIFutureCity 在线节点
            </CardTitle>
            <Terminal className="w-4 h-4 text-cyan-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-cyan-400">
              {onlineNodes.length}{' '}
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
            <CardTitle className="text-sm font-medium">
              闲时就绪 (idle_ready)
            </CardTitle>
            <Zap className="w-4 h-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-400">
              {idleReadyNodes.length}
            </div>
            <p className="text-xs text-muted-foreground">
              可立即承接后台闲时任务
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              零打扰让出抢占计数
            </CardTitle>
            <RotateCcw className="w-4 h-4 text-amber-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-400">
              {totalPreemptions}
            </div>
            <p className="text-xs text-muted-foreground">
              员工回归自动优雅让出次数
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
              在线: {stats?.online ?? 0} | 忙碌: {stats?.busy ?? 0}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">集群总容量/负载</CardTitle>
            <Activity className="w-4 h-4 text-violet-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.totalLoad ?? 0}
              <span className="text-sm font-normal text-muted-foreground">
                {' '}
                / {stats?.totalCapacity ?? 0}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              离线实例: {stats?.offline ?? 0}
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="nodes" className="w-full">
        <TabsList>
          <TabsTrigger value="nodes">
            AIFutureCity 多终端执行节点 ({nodes.length})
          </TabsTrigger>
          <TabsTrigger value="instances">
            OpenClaw 实例 ({instances.length})
          </TabsTrigger>
          <TabsTrigger value="available">可用实例探测</TabsTrigger>
        </TabsList>

        <TabsContent value="nodes" className="space-y-4">
          <Card>
            <CardHeader className="space-y-3">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <CardTitle>
                    AIFutureCity 多终端执行节点 (`GET /api/nodes` · `/ws/node-bridge`)
                  </CardTitle>
                  <CardDescription className="mt-1">
                    通过 `aifc-bridge` 或 `/ws/openclaw-inbound` 多连接池注册的执行节点，实时采集 HID 键鼠空闲秒数、CPU/内存水位、接单时间窗与抢占计数
                  </CardDescription>
                </div>
              </div>

              {/* Availability Filter Pills (`GET /api/nodes?availability=...`) */}
              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                <span className="text-xs text-muted-foreground mr-1">
                  可用态筛选 (`availability`):
                </span>
                {AVAILABILITY_FILTER_OPTIONS.map((opt) => {
                  const active = availabilityFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setAvailabilityFilter(opt.value)}
                      className={`px-3 py-1 rounded-full text-xs border transition-colors ${
                        active
                          ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/40 font-medium'
                          : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </CardHeader>

            <CardContent>
              {loading && nodes.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                  正在从网关查询 AIFutureCity 多终端执行节点与闲忙遥测...
                </div>
              ) : nodes.length === 0 ? (
                <div className="text-center py-12 space-y-2.5">
                  <Terminal className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
                  <p className="text-muted-foreground">
                    {availabilityFilter === 'all'
                      ? '当前暂无已接入的 AIFutureCity 多终端执行节点'
                      : `当前没有处于 "${availabilityFilter}" 状态的执行节点`}
                  </p>
                  <p className="text-xs text-muted-foreground font-mono">
                    可通过 `aifc-bridge --gateway ws://127.0.0.1:3001/ws/node-bridge --node-id aifc-node-01 --preempt-on-user-active` 接入
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {nodes.map((node) => {
                    const effectiveAvail = resolveEffectiveAvailability(node);
                    const slotPct = getLoadPercentage(
                      node.activeSlots,
                      node.maxSlots,
                    );
                    const telemetry = node.telemetry;
                    const memFreePct =
                      typeof telemetry?.memoryFreePct === 'number'
                        ? Math.max(
                            0,
                            Math.min(100, Number(telemetry.memoryFreePct.toFixed(1))),
                          )
                        : null;
                    const cpuLoad =
                      typeof telemetry?.cpuLoad1m === 'number'
                        ? telemetry.cpuLoad1m.toFixed(2)
                        : '—';
                    const preemptCount = telemetry?.preemptCount ?? 0;
                    const backends = node.capabilities?.sandboxBackends ?? [];
                    const dialects = node.capabilities?.dialects ?? [];

                    return (
                      <div
                        key={node.nodeId}
                        className="rounded-2xl border border-slate-800/80 bg-[#080e1e]/90 p-5 space-y-4 hover:border-cyan-500/30 transition-colors"
                      >
                        {/* Top Header: Node ID + HostType + Availability Badge */}
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono font-semibold text-base text-white">
                                {node.nodeId}
                              </span>
                              <Badge
                                variant="outline"
                                className="font-mono text-[11px] border-cyan-500/30 text-cyan-300"
                              >
                                {node.hostType}
                              </Badge>
                              {getNodeStatusBadge(node.status)}
                            </div>
                            <div className="text-xs text-slate-400 flex items-center gap-2 flex-wrap">
                              <span>主机: {node.hostname}</span>
                              {node.lastHeartbeatAt > 0 && (
                                <>
                                  <span>·</span>
                                  <span className="flex items-center gap-1 font-mono text-[11px]">
                                    <Clock className="w-3 h-3" />
                                    心跳:{' '}
                                    {new Date(
                                      node.lastHeartbeatAt,
                                    ).toLocaleTimeString()}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          <div>{renderAvailabilityBadge(effectiveAvail)}</div>
                        </div>

                        {/* Real-time Idle & Resource Telemetry Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5 text-xs">
                          <div className="space-y-1">
                            <div className="text-slate-500 flex items-center gap-1 text-[11px]">
                              <MousePointerClick className="w-3.5 h-3.5 text-cyan-400" />
                              键鼠空闲 (`hidIdleSec`)
                            </div>
                            <div className="font-mono text-slate-100 font-medium">
                              {formatIdleDuration(telemetry?.hidIdleSec)}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="text-slate-500 flex items-center gap-1 text-[11px]">
                              <Activity className="w-3.5 h-3.5 text-amber-400" />
                              终端办公状态 (`userActive`)
                            </div>
                            <div
                              className={`font-medium ${
                                telemetry?.userActive
                                  ? 'text-amber-300'
                                  : 'text-emerald-300'
                              }`}
                            >
                              {telemetry === undefined
                                ? '未上报'
                                : telemetry.userActive
                                  ? '员工活跃办公 (true)'
                                  : '键鼠静默空闲 (false)'}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="text-slate-500 flex items-center gap-1 text-[11px]">
                              <CalendarClock className="w-3.5 h-3.5 text-violet-400" />
                              接单时段 (`inAllowedWindow`)
                            </div>
                            <div
                              className={`font-medium ${
                                telemetry?.inAllowedWindow === false
                                  ? 'text-slate-400'
                                  : 'text-emerald-300'
                              }`}
                            >
                              {telemetry === undefined
                                ? '全时段默认允许'
                                : telemetry.inAllowedWindow
                                  ? '允许接单时段内 (true)'
                                  : '非允许接单时段 (false)'}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="text-slate-500 flex items-center gap-1 text-[11px]">
                              <Cpu className="w-3.5 h-3.5 text-sky-400" />
                              1m 平均负载 (`cpuLoad1m`)
                            </div>
                            <div className="font-mono text-slate-100 font-medium">
                              {cpuLoad}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="text-slate-500 flex items-center gap-1 text-[11px]">
                              <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
                              空闲内存 (`memoryFreePct`)
                            </div>
                            <div className="space-y-1">
                              <div className="font-mono text-slate-100 font-medium">
                                {memFreePct !== null ? `${memFreePct}%` : '—'}
                              </div>
                              {memFreePct !== null && (
                                <Progress value={memFreePct} className="h-1.5" />
                              )}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="text-slate-500 flex items-center gap-1 text-[11px]">
                              <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                              累计让出 (`preemptCount`)
                            </div>
                            <div className="font-mono text-amber-300 font-medium">
                              {preemptCount} 次抢占让出
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 items-center text-xs">
                          <span>{[node.os || node.capabilities?.os, node.arch || node.capabilities?.arch].filter(Boolean).join(' / ') || '系统未上报'}</span>
                          {node.capabilities?.supportsEphemeralMirror && (
                            <Badge className="bg-cyan-500/10 text-cyan-300">按需镜像物化</Badge>
                          )}
                          <Button size="sm" variant="ghost" className="ml-auto text-red-400"
                            disabled={!hasPermission('node:revoke') || !!revoking || node.credentialRevoked}
                            onClick={() => void revoke(node.nodeId)}>
                            {!hasPermission('node:revoke') ? '吊销凭证 · 仅组织管理员' : node.credentialRevoked ? '凭证已吊销' : revoking === node.nodeId ? '吊销中…' : '吊销凭证/下线'}
                          </Button>
                        </div>
                        <div className="flex flex-wrap gap-2 text-xs items-center">
                          已探测 Agent
                          {node.capabilities?.detectedAgents?.map(agent => (
                            <Badge key={agent.dialect + agent.binary} variant="outline"
                              title={agent.binary + (agent.supportsNonInteractive ? ' · 支持非交互' : '')}
                              className={agent.available ? 'text-emerald-300' : 'text-slate-400'}>
                              {agent.dialect} {agent.version} {!agent.available && '不可用'}
                            </Badge>
                          ))}
                          {!node.capabilities?.detectedAgents?.length && ' · 暂无记录'}
                        </div>

                        {/* Concurrency Slots + Capabilities + Repo Roots */}
                        <div className="space-y-2.5 text-xs">
                          <div>
                            <div className="flex justify-between text-xs mb-1 font-mono text-slate-300">
                              <span>
                                并发执行槽位: {node.activeSlots} / {node.maxSlots}
                              </span>
                              <span>{slotPct}% 占用</span>
                            </div>
                            <Progress value={slotPct} className="h-2" />
                          </div>

                          <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                            <div className="flex flex-wrap gap-1">
                              {node.capabilities?.supportsWorktree && (
                                <Badge
                                  variant="outline"
                                  className="text-[10px] border-emerald-500/40 text-emerald-300"
                                >
                                  worktree
                                </Badge>
                              )}
                              {backends.map((backend) => (
                                <Badge
                                  key={backend}
                                  variant="secondary"
                                  className="text-[10px] gap-1 font-mono"
                                >
                                  <Shield className="w-2.5 h-2.5 text-cyan-400" />
                                  {backend}
                                </Badge>
                              ))}
                              {dialects.map((d) => (
                                <Badge
                                  key={d}
                                  variant="outline"
                                  className="text-[10px] font-mono"
                                >
                                  {d}
                                </Badge>
                              ))}
                            </div>
                          </div>

                          {node.repoRoots?.length > 0 && (
                            <div
                              className="text-[11px] text-slate-400 font-mono bg-slate-950/50 rounded-lg px-2.5 py-1.5 border border-slate-800/60 truncate"
                              title={node.repoRoots.join(', ')}
                            >
                              白名单仓库 ({node.repoRoots.length}): {node.repoRoots.join(', ')}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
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
                                {instance.status === 'online'
                                  ? '在线'
                                  : instance.status === 'busy'
                                    ? '忙碌'
                                    : instance.status === 'offline'
                                      ? '离线'
                                      : '维护'}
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
                          <TableCell>{instance.region || '-'}</TableCell>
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
                              {instance.status !== 'maintenance' && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    void handleSetStatus(
                                      instance.id,
                                      'maintenance',
                                    )
                                  }
                                  title="设为维护"
                                >
                                  <Power className="w-4 h-4" />
                                </Button>
                              )}
                              {instance.status === 'maintenance' && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    void handleSetStatus(instance.id, 'online')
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
      const msg = err instanceof Error ? err.message : '查询可用实例失败';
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

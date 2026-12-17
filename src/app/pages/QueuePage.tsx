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
import { Badge } from "../components/ui/badge";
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
  ListTodo,
  RefreshCw,
  Play,
  Trash2,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader,
} from "lucide-react";
import {
  skillMarketplaceApi,
  type QueuedTask,
  type TaskQueueStatus,
  type TaskType,
  type TaskQueueStats,
} from "../api/skill-marketplace";
import { useAuth } from "../context/AuthContext";

const TASK_TYPE_LABELS: Record<TaskType, string> = {
  openclaw_dispatch: "OpenClaw 派发",
  skill_purchase: "技能购买",
  match_algorithm: "匹配算法",
  payment_process: "支付处理",
  notification: "通知推送",
};

const STATUS_CONFIG: Record<
  TaskQueueStatus,
  { icon: React.ElementType; color: string; label: string }
> = {
  pending: { icon: Clock, color: "text-yellow-500", label: "等待中" },
  processing: { icon: Loader, color: "text-blue-500", label: "处理中" },
  completed: { icon: CheckCircle, color: "text-green-500", label: "已完成" },
  failed: { icon: XCircle, color: "text-red-500", label: "失败" },
  cancelled: { icon: AlertCircle, color: "text-gray-500", label: "已取消" },
};

export function QueuePage() {
  const { tenantId } = useAuth();
  const [tasks, setTasks] = useState<QueuedTask[]>([]);
  const [stats, setStats] = useState<TaskQueueStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<TaskQueueStatus | "">("");
  const [processing, setProcessing] = useState(false);

  const loadData = useCallback(
    async (silent = false) => {
      try {
        if (!silent) {
          setLoading(true);
        }
        setError(null);
        const [tasksData, statsData] = await Promise.all([
          skillMarketplaceApi.listQueueTasks(
            tenantId,
            statusFilter || undefined,
          ),
          skillMarketplaceApi.getQueueStats(tenantId),
        ]);
        setTasks(Array.isArray(tasksData) ? tasksData : []);
        setStats(statsData);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "加载任务队列失败";
        setError(msg);
        if (!silent) {
          toast.error(`任务队列加载失败: ${msg}`);
        }
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [tenantId, statusFilter],
  );

  // 统一依赖最新 loadData（含最新 tenantId 与 statusFilter），彻底修复 10s 轮询旧闭包覆盖 Bug
  useEffect(() => {
    void loadData(false);
    const interval = setInterval(() => {
      void loadData(true);
    }, 10_000);
    return () => clearInterval(interval);
  }, [loadData]);

  const handleCancel = async (taskId: string) => {
    try {
      await skillMarketplaceApi.cancelQueueTask(taskId);
      toast.success("队列任务已取消");
      await loadData(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "取消任务失败";
      toast.error(msg);
    }
  };

  const handleProcessNext = async () => {
    try {
      setProcessing(true);
      await skillMarketplaceApi.processNextTask(tenantId);
      toast.success("已触发队列任务处理");
      await loadData(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "触发队列处理失败";
      toast.error(msg);
    } finally {
      setProcessing(false);
    }
  };

  const getStatusIcon = (status: TaskQueueStatus) => {
    const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending;
    const Icon = config.icon;
    return <Icon className={`w-4 h-4 ${config.color}`} />;
  };

  const getTotal = () => {
    if (!stats) return 0;
    return stats.pending + stats.processing + stats.completed + stats.failed;
  };

  const getPendingPercentage = () => {
    if (!stats || getTotal() === 0) return 0;
    return Math.round((stats.pending / getTotal()) * 100);
  };

  return (
    <div className="container mx-auto py-6 px-4">
      <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold">任务队列</h1>
          <p className="text-muted-foreground">
            监控异步任务执行状态 (当前租户:{" "}
            <code className="text-xs font-mono">{tenantId}</code>)
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => void handleProcessNext()}
            disabled={processing}
          >
            <Play
              className={`w-4 h-4 mr-2 ${processing ? "animate-pulse" : ""}`}
            />
            处理下一个
          </Button>
          <Button
            variant="outline"
            onClick={() => void loadData(false)}
            disabled={loading}
          >
            <RefreshCw
              className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`}
            />
            刷新
          </Button>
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
            onClick={() => void loadData(false)}
            className="gap-1.5"
          >
            <RefreshCw className="w-4 h-4" />
            重试
          </Button>
        </div>
      )}

      {/* Stats Cards */}
      {stats && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5 mb-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">总计</CardTitle>
              <ListTodo className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{getTotal()}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">等待中</CardTitle>
              <Clock className="w-4 h-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">
                {stats.pending}
              </div>
              <Progress value={getPendingPercentage()} className="mt-2" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">处理中</CardTitle>
              <Loader className="w-4 h-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {stats.processing}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">已完成</CardTitle>
              <CheckCircle className="w-4 h-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {stats.completed}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">失败</CardTitle>
              <XCircle className="w-4 h-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {stats.failed}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs
        value={statusFilter || "all"}
        onValueChange={(val) =>
          setStatusFilter(val === "all" ? "" : (val as TaskQueueStatus))
        }
        className="w-full"
      >
        <TabsList>
          <TabsTrigger value="all">全部</TabsTrigger>
          <TabsTrigger value="pending">等待中</TabsTrigger>
          <TabsTrigger value="processing">处理中</TabsTrigger>
          <TabsTrigger value="completed">已完成</TabsTrigger>
          <TabsTrigger value="failed">失败</TabsTrigger>
        </TabsList>

        <TabsContent value={statusFilter || "all"}>
          <Card>
            <CardHeader>
              <CardTitle>任务列表</CardTitle>
              <CardDescription>
                {statusFilter
                  ? `${STATUS_CONFIG[statusFilter].label}任务`
                  : "所有异步任务"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-10">加载中...</div>
              ) : tasks.length === 0 ? (
                <div className="text-center py-10">
                  <ListTodo className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">暂无任务</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>状态</TableHead>
                      <TableHead>ID</TableHead>
                      <TableHead>类型</TableHead>
                      <TableHead>优先级</TableHead>
                      <TableHead>重试</TableHead>
                      <TableHead>创建时间</TableHead>
                      <TableHead>完成时间</TableHead>
                      <TableHead>错误</TableHead>
                      <TableHead>操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tasks.map((task) => (
                      <TableRow key={task.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getStatusIcon(task.status)}
                            <Badge
                              variant={
                                task.status === "completed"
                                  ? "default"
                                  : task.status === "failed"
                                    ? "destructive"
                                    : task.status === "processing"
                                      ? "secondary"
                                      : "outline"
                              }
                            >
                              {STATUS_CONFIG[task.status]?.label ?? task.status}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {task.id.slice(0, 8)}...
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {TASK_TYPE_LABELS[task.type] || task.type}
                          </Badge>
                        </TableCell>
                        <TableCell>{task.priority}</TableCell>
                        <TableCell>
                          <span
                            className={
                              task.retryCount > 0 ? "text-yellow-500" : ""
                            }
                          >
                            {task.retryCount}/{task.maxRetries}
                          </span>
                        </TableCell>
                        <TableCell className="text-sm">
                          {new Date(task.createdAt).toLocaleString()}
                        </TableCell>
                        <TableCell className="text-sm">
                          {task.completedAt
                            ? new Date(task.completedAt).toLocaleString()
                            : "-"}
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate text-sm text-red-500">
                          {task.error || "-"}
                        </TableCell>
                        <TableCell>
                          {task.status === "pending" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => void handleCancel(task.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

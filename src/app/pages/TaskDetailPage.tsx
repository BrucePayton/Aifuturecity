import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router";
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
import { Progress } from "../components/ui/progress";
import { apiFetch, ApiError } from "../api/client";
import { useRealtimeRefresh } from "../api/realtime";
import { useAuth } from "../context/AuthContext";
import {
  ListTodo,
  Plus,
  RefreshCw,
  CheckCircle,
  Clock,
  User,
  Trash2,
  ArrowLeft,
  Play,
  AlertCircle,
} from "lucide-react";
import { skillMarketplaceApi, type Task } from "../api/skill-marketplace";

interface TaskSubtask {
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

interface TaskProgress {
  total: number;
  pending: number;
  doing: number;
  done: number;
  cancelled: number;
  progressPercent: number;
}

export function TaskDetailPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const { userId: currentUserId, tenantId } = useAuth();

  const [task, setTask] = useState<Task | null>(null);
  const [subtasks, setSubtasks] = useState<TaskSubtask[]>([]);
  const [progress, setProgress] = useState<TaskProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [newSubtaskDesc, setNewSubtaskDesc] = useState("");
  const [batchDialogOpen, setBatchDialogOpen] = useState(false);
  const [batchInput, setBatchInput] = useState("");

  const { refreshKey, connected } = useRealtimeRefresh(tenantId);

  const loadData = useCallback(async () => {
    if (!taskId) {
      setError("缺少任务 ID 参数");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      let foundTask: Task | null = null;
      try {
        foundTask = await apiFetch<Task>(
          `/api/tasks/${encodeURIComponent(taskId)}`,
        );
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          const tasks = await skillMarketplaceApi.listTasks({ limit: 100 });
          foundTask = tasks.items.find((t: Task) => t.id === taskId) || null;
        } else {
          throw err;
        }
      }
      setTask(foundTask);

      const [subtaskData, rawProgress] = await Promise.all([
        apiFetch<TaskSubtask[]>(
          `/api/tasks/${encodeURIComponent(taskId)}/subtasks`,
        ),
        apiFetch<{
          total?: number;
          pending?: number;
          doing?: number;
          done?: number;
          completed?: number;
          cancelled?: number;
          progressPercent?: number;
          percentage?: number;
        }>(`/api/tasks/${encodeURIComponent(taskId)}/progress`),
      ]);

      setSubtasks(Array.isArray(subtaskData) ? subtaskData : []);
      setProgress({
        total: rawProgress?.total ?? 0,
        pending: rawProgress?.pending ?? 0,
        doing: rawProgress?.doing ?? 0,
        done: rawProgress?.done ?? rawProgress?.completed ?? 0,
        cancelled: rawProgress?.cancelled ?? 0,
        progressPercent:
          rawProgress?.progressPercent ?? rawProgress?.percentage ?? 0,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "加载任务详情失败";
      setError(msg);
      toast.error(`加载任务失败: ${msg}`);
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshKey]);

  const handleCreateSubtask = async () => {
    if (!taskId || !newSubtaskTitle.trim()) return;
    try {
      await apiFetch(`/api/subtasks`, {
        method: "POST",
        body: JSON.stringify({
          taskId,
          title: newSubtaskTitle.trim(),
          description: newSubtaskDesc.trim() || undefined,
        }),
      });
      toast.success("子任务已创建");
      setCreateDialogOpen(false);
      setNewSubtaskTitle("");
      setNewSubtaskDesc("");
      await loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "创建子任务失败";
      toast.error(msg);
    }
  };

  const handleBatchCreate = async () => {
    if (!taskId) return;
    const lines = batchInput.split("\n").filter((l) => l.trim());
    if (lines.length === 0) return;

    try {
      const batchItems = lines.map((title, index) => ({
        title: title.trim(),
        orderIndex: index,
      }));

      await apiFetch(`/api/subtasks/batch`, {
        method: "POST",
        body: JSON.stringify({
          taskId,
          subtasks: batchItems,
        }),
      });
      toast.success(`已批量创建 ${batchItems.length} 个子任务`);
      setBatchDialogOpen(false);
      setBatchInput("");
      await loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "批量创建子任务失败";
      toast.error(msg);
    }
  };

  const handleAssignSubtask = async (subtaskId: string) => {
    try {
      await apiFetch(`/api/subtasks/${encodeURIComponent(subtaskId)}/assign`, {
        method: "POST",
        body: JSON.stringify({ userId: currentUserId }),
      });
      toast.success("已认领子任务");
      await loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "认领子任务失败";
      toast.error(msg);
    }
  };

  const handleCompleteSubtask = async (subtaskId: string) => {
    try {
      await apiFetch(
        `/api/subtasks/${encodeURIComponent(subtaskId)}/complete`,
        {
          method: "POST",
          body: JSON.stringify({ result: {} }),
        },
      );
      toast.success("子任务已标记完成");
      await loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "完成子任务失败";
      toast.error(msg);
    }
  };

  const handleDeleteSubtask = async (subtaskId: string) => {
    try {
      await apiFetch(`/api/subtasks/${encodeURIComponent(subtaskId)}`, {
        method: "DELETE",
      });
      toast.success("子任务已删除");
      await loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "删除子任务失败";
      toast.error(msg);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "done":
        return (
          <Badge variant="default" className="bg-green-500">
            已完成
          </Badge>
        );
      case "doing":
        return <Badge variant="secondary">进行中</Badge>;
      case "pending":
        return <Badge variant="outline">待处理</Badge>;
      case "cancelled":
        return <Badge variant="destructive">已取消</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto py-6 px-4">
        <div className="text-center py-10 text-muted-foreground">
          正在从网关加载任务详情...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto py-6 px-4 space-y-4">
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-red-300 text-sm">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
            <span>网关请求失败：{error}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/marketplace")}
            >
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              返回任务市场
            </Button>
            <Button size="sm" onClick={() => void loadData()}>
              <RefreshCw className="w-4 h-4 mr-1.5" />
              重试
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="container mx-auto py-6 px-4">
        <Card>
          <CardContent className="py-10 text-center space-y-4">
            <p className="text-muted-foreground">
              任务不存在或尚未同步至网关 (ID: {taskId || "未知"})
            </p>
            <div className="flex justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/marketplace")}
              >
                <ArrowLeft className="w-4 h-4 mr-1.5" />
                返回任务市场
              </Button>
              <Button size="sm" onClick={() => void loadData()}>
                <RefreshCw className="w-4 h-4 mr-1.5" />
                重新查询
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 px-4">
      <div className="flex items-center justify-between mb-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/marketplace")}
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          返回任务市场
        </Button>
        <Button variant="outline" size="sm" onClick={() => void loadData()}>
          <RefreshCw className="w-4 h-4 mr-1.5" />
          刷新详情
        </Button>
      </div>

      {/* Task Header */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-2xl">{task.title}</CardTitle>
              <CardDescription>{task.description || "无描述"}</CardDescription>
            </div>
            <Badge variant={task.status === "done" ? "default" : "secondary"}>
              {task.status === "done"
                ? "已完成"
                : task.status === "doing"
                  ? "进行中"
                  : "待处理"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">预算:</span>
              <span className="ml-2 font-medium">{task.budget ?? "-"}</span>
            </div>
            <div>
              <span className="text-muted-foreground">截止:</span>
              <span className="ml-2 font-medium">
                {task.deadline
                  ? new Date(task.deadline).toLocaleDateString()
                  : "-"}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">匹配模式:</span>
              <span className="ml-2 font-medium">{task.matchMode}</span>
            </div>
            <div>
              <span className="text-muted-foreground">所需技能:</span>
              <span className="ml-2 font-medium">
                {task.requiredSkills?.join(", ") || "-"}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Progress */}
      {progress && progress.total > 0 && (
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <div className="flex justify-between items-center">
              <CardTitle className="text-lg">任务进度</CardTitle>
              <div className="flex items-center gap-2 text-sm">
                <div
                  className={`w-2 h-2 rounded-full ${
                    connected ? "bg-green-500" : "bg-red-500"
                  }`}
                />
                <span className="text-muted-foreground">
                  {connected ? "实时同步中" : "离线重连中"}
                </span>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <Progress value={progress.progressPercent} className="flex-1" />
              <span className="text-lg font-semibold">
                {progress.progressPercent}%
              </span>
            </div>
            <div className="grid grid-cols-4 gap-4 mt-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>待处理: {progress.pending}</span>
              </div>
              <div className="flex items-center gap-2">
                <Play className="w-4 h-4 text-blue-500" />
                <span>进行中: {progress.doing}</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span>已完成: {progress.done}</span>
              </div>
              <div className="flex items-center gap-2">
                <ListTodo className="w-4 h-4" />
                <span>总计: {progress.total}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Subtasks */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>子任务</CardTitle>
              <CardDescription>任务拆分和管理</CardDescription>
            </div>
            <div className="flex gap-2">
              <Dialog open={batchDialogOpen} onOpenChange={setBatchDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Plus className="w-4 h-4 mr-2" />
                    批量添加
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>批量添加子任务</DialogTitle>
                    <DialogDescription>每行一个任务标题</DialogDescription>
                  </DialogHeader>
                  <textarea
                    className="w-full h-40 p-2 border rounded-md bg-background"
                    placeholder={"任务 1\n任务 2\n任务 3"}
                    value={batchInput}
                    onChange={(e) => setBatchInput(e.target.value)}
                  />
                  <DialogFooter>
                    <Button onClick={() => void handleBatchCreate()}>
                      添加
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              <Dialog
                open={createDialogOpen}
                onOpenChange={setCreateDialogOpen}
              >
                <DialogTrigger asChild>
                  <Button size="sm">
                    <Plus className="w-4 h-4 mr-2" />
                    添加子任务
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>添加子任务</DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label>标题</Label>
                      <Input
                        value={newSubtaskTitle}
                        onChange={(e) => setNewSubtaskTitle(e.target.value)}
                        placeholder="子任务标题"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label>描述</Label>
                      <Input
                        value={newSubtaskDesc}
                        onChange={(e) => setNewSubtaskDesc(e.target.value)}
                        placeholder="可选描述"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button onClick={() => void handleCreateSubtask()}>
                      添加
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {subtasks.length === 0 ? (
            <div className="text-center py-10">
              <ListTodo className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">暂无子任务</p>
              <Button
                className="mt-4"
                onClick={() => setCreateDialogOpen(true)}
              >
                添加第一个子任务
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>状态</TableHead>
                  <TableHead>标题</TableHead>
                  <TableHead>负责人</TableHead>
                  <TableHead>创建时间</TableHead>
                  <TableHead>完成时间</TableHead>
                  <TableHead>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subtasks.map((subtask) => (
                  <TableRow key={subtask.id}>
                    <TableCell>{getStatusBadge(subtask.status)}</TableCell>
                    <TableCell className="font-medium">
                      {subtask.title}
                    </TableCell>
                    <TableCell>
                      {subtask.assigneeId ? (
                        <div className="flex items-center gap-1">
                          <User className="w-4 h-4" />
                          <span>{subtask.assigneeId}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">未分配</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      {new Date(subtask.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-sm">
                      {subtask.completedAt
                        ? new Date(subtask.completedAt).toLocaleDateString()
                        : "-"}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {subtask.status === "pending" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleAssignSubtask(subtask.id)}
                            title="分配给自己"
                          >
                            <User className="w-4 h-4" />
                          </Button>
                        )}
                        {subtask.status === "doing" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              void handleCompleteSubtask(subtask.id)
                            }
                            title="完成"
                          >
                            <CheckCircle className="w-4 h-4 text-green-500" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleDeleteSubtask(subtask.id)}
                          title="删除"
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
    </div>
  );
}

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
import { Progress } from "../components/ui/progress";
import { useRealtimeRefresh } from "../api/realtime";
import { useCurrentUser } from "../context/AuthContext";
import {
  ListTodo,
  Plus,
  RefreshCw,
  CheckCircle,
  Clock,
  User,
  Trash2,
  ArrowRight,
  Play,
} from "lucide-react";
import { skillMarketplaceApi, Task } from "../api/skill-marketplace";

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

// 当前用户 ID
export function TaskDetailPage({ taskId }: { taskId: string }) {
  const { userId: currentUserId } = useCurrentUser();
  const [task, setTask] = useState<Task | null>(null);
  const [subtasks, setSubtasks] = useState<TaskSubtask[]>([]);
  const [progress, setProgress] = useState<TaskProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [newSubtaskDesc, setNewSubtaskDesc] = useState("");
  const [batchDialogOpen, setBatchDialogOpen] = useState(false);
  const [batchInput, setBatchInput] = useState("");

  // 实时事件自动刷新
  const { refreshKey, connected } = useRealtimeRefresh();

  useEffect(() => {
    loadData();
  }, [taskId, refreshKey]);

  const loadData = async () => {
    try {
      setLoading(true);
      // 加载任务详情
      const tasks = await skillMarketplaceApi.listTasks({ tenantId: undefined, limit: 100 });
      const foundTask = tasks.items.find((t: Task) => t.id === taskId);
      setTask(foundTask || null);

      // 加载子任务列表
      const response = await fetch(`${import.meta.env.VITE_GATEWAY_HTTP_URL || 'http://localhost:3001'}/api/tasks/${taskId}/subtasks`);
      const data = await response.json();
      setSubtasks(data);

      // 加载进度
      const progressRes = await fetch(`${import.meta.env.VITE_GATEWAY_HTTP_URL || 'http://localhost:3001'}/api/tasks/${taskId}/progress`);
      const progressData = await progressRes.json();
      setProgress(progressData);
    } catch (error) {
      console.error("Failed to load task data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubtask = async () => {
    try {
      await fetch(`${import.meta.env.VITE_GATEWAY_HTTP_URL || 'http://localhost:3001'}/api/subtasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskId,
          title: newSubtaskTitle,
          description: newSubtaskDesc,
        }),
      });
      setCreateDialogOpen(false);
      setNewSubtaskTitle("");
      setNewSubtaskDesc("");
      loadData();
    } catch (error) {
      console.error("Failed to create subtask:", error);
    }
  };

  const handleBatchCreate = async () => {
    try {
      const lines = batchInput.split("\n").filter((l) => l.trim());
      const subtasks = lines.map((title, index) => ({
        title: title.trim(),
        orderIndex: index,
      }));

      await fetch(`${import.meta.env.VITE_GATEWAY_HTTP_URL || 'http://localhost:3001'}/api/subtasks/batch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskId,
          subtasks,
        }),
      });
      setBatchDialogOpen(false);
      setBatchInput("");
      loadData();
    } catch (error) {
      console.error("Failed to batch create subtasks:", error);
    }
  };

  const handleAssignSubtask = async (subtaskId: string) => {
    try {
      await fetch(`${import.meta.env.VITE_GATEWAY_HTTP_URL || 'http://localhost:3001'}/api/subtasks/${subtaskId}/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: currentUserId }),
      });
      loadData();
    } catch (error) {
      console.error("Failed to assign subtask:", error);
    }
  };

  const handleCompleteSubtask = async (subtaskId: string) => {
    try {
      await fetch(`${import.meta.env.VITE_GATEWAY_HTTP_URL || 'http://localhost:3001'}/api/subtasks/${subtaskId}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ result: {} }),
      });
      loadData();
    } catch (error) {
      console.error("Failed to complete subtask:", error);
    }
  };

  const handleDeleteSubtask = async (subtaskId: string) => {
    try {
      await fetch(`${import.meta.env.VITE_GATEWAY_HTTP_URL || 'http://localhost:3001'}/api/subtasks/${subtaskId}`, {
        method: "DELETE",
      });
      loadData();
    } catch (error) {
      console.error("Failed to delete subtask:", error);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "done":
        return <Badge variant="default" className="bg-green-500">已完成</Badge>;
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
      <div className="container mx-auto py-6">
        <div className="text-center py-10">加载中...</div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center py-10">
          <p className="text-muted-foreground">任务不存在</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6">
      {/* Task Header */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-2xl">{task.title}</CardTitle>
              <CardDescription>{task.description || "无描述"}</CardDescription>
            </div>
            <Badge variant={task.status === "done" ? "default" : "secondary"}>
              {task.status === "done" ? "已完成" : task.status === "doing" ? "进行中" : "待处理"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">预算:</span>
              <span className="ml-2 font-medium">{task.budget || "-"}</span>
            </div>
            <div>
              <span className="text-muted-foreground">截止:</span>
              <span className="ml-2 font-medium">{task.deadline ? new Date(task.deadline).toLocaleDateString() : "-"}</span>
            </div>
            <div>
              <span className="text-muted-foreground">匹配模式:</span>
              <span className="ml-2 font-medium">{task.matchMode}</span>
            </div>
            <div>
              <span className="text-muted-foreground">所需技能:</span>
              <span className="ml-2 font-medium">{task.requiredSkills?.join(", ") || "-"}</span>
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
                <div className={`w-2 h-2 rounded-full ${connected ? "bg-green-500" : "bg-red-500"}`} />
                <span className="text-muted-foreground">{connected ? "实时同步中" : "离线"}</span>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <Progress value={progress.progressPercent} className="flex-1" />
              <span className="text-lg font-semibold">{progress.progressPercent}%</span>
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
                    placeholder="任务 1&#10;任务 2&#10;任务 3"
                    value={batchInput}
                    onChange={(e) => setBatchInput(e.target.value)}
                  />
                  <DialogFooter>
                    <Button onClick={handleBatchCreate}>添加</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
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
                    <Button onClick={handleCreateSubtask}>添加</Button>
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
              <Button className="mt-4" onClick={() => setCreateDialogOpen(true)}>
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
                    <TableCell className="font-medium">{subtask.title}</TableCell>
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
                      {subtask.completedAt ? new Date(subtask.completedAt).toLocaleDateString() : "-"}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {subtask.status === "pending" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleAssignSubtask(subtask.id)}
                            title="分配给自己"
                          >
                            <User className="w-4 h-4" />
                          </Button>
                        )}
                        {subtask.status === "doing" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCompleteSubtask(subtask.id)}
                            title="完成"
                          >
                            <CheckCircle className="w-4 h-4 text-green-500" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteSubtask(subtask.id)}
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
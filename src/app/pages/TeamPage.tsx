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
import {
  Users,
  Plus,
  Copy,
  LogOut,
  Trash2,
  UserPlus,
  Crown,
  Shield,
  User,
  ChevronRight,
} from "lucide-react";
import { skillMarketplaceApi, Team, TeamMember, TeamInput, TeamMemberRole } from "../api/skill-marketplace";

import { useAuth } from "../context/AuthContext";

export function TeamPage() {
  const { userId: CURRENT_USER_ID } = useAuth();
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [joinDialogOpen, setJoinDialogOpen] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [newTeam, setNewTeam] = useState<TeamInput>({
    name: "",
    description: "",
    ownerId: CURRENT_USER_ID,
    maxMembers: 10,
  });
  const [inviteUserId, setInviteUserId] = useState("");

  useEffect(() => {
    loadTeams();
  }, []);

  useEffect(() => {
    if (selectedTeam) {
      loadMembers(selectedTeam.id);
    }
  }, [selectedTeam]);

  const loadTeams = async () => {
    try {
      setLoading(true);
      const data = await skillMarketplaceApi.listUserTeams(CURRENT_USER_ID);
      setTeams(data);
    } catch (error) {
      console.error("Failed to load teams:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadMembers = async (teamId: string) => {
    try {
      const data = await skillMarketplaceApi.listTeamMembers(teamId);
      setMembers(data);
    } catch (error) {
      console.error("Failed to load members:", error);
    }
  };

  const handleCreateTeam = async () => {
    try {
      const team = await skillMarketplaceApi.createTeam(newTeam);
      setTeams([...teams, team]);
      setCreateDialogOpen(false);
      setNewTeam({ name: "", description: "", ownerId: CURRENT_USER_ID, maxMembers: 10 });
    } catch (error) {
      console.error("Failed to create team:", error);
    }
  };

  const handleJoinTeam = async () => {
    try {
      await skillMarketplaceApi.joinTeamByCode(inviteCode, CURRENT_USER_ID);
      setJoinDialogOpen(false);
      setInviteCode("");
      loadTeams();
    } catch (error) {
      console.error("Failed to join team:", error);
      alert("邀请码无效或已过期");
    }
  };

  const handleLeaveTeam = async (teamId: string) => {
    try {
      await skillMarketplaceApi.leaveTeam(teamId, CURRENT_USER_ID);
      loadTeams();
      if (selectedTeam?.id === teamId) {
        setSelectedTeam(null);
      }
    } catch (error) {
      console.error("Failed to leave team:", error);
      alert("无法离开团队（团长需先转让所有权）");
    }
  };

  const handleDissolveTeam = async (teamId: string) => {
    try {
      await skillMarketplaceApi.dissolveTeam(teamId, CURRENT_USER_ID);
      loadTeams();
      if (selectedTeam?.id === teamId) {
        setSelectedTeam(null);
      }
    } catch (error) {
      console.error("Failed to dissolve team:", error);
    }
  };

  const handleInviteMember = async () => {
    if (!selectedTeam) return;
    try {
      await skillMarketplaceApi.inviteTeamMember(selectedTeam.id, inviteUserId);
      setInviteDialogOpen(false);
      setInviteUserId("");
      loadMembers(selectedTeam.id);
    } catch (error) {
      console.error("Failed to invite member:", error);
    }
  };

  const handleRemoveMember = async (teamId: string, userId: string) => {
    try {
      await skillMarketplaceApi.removeTeamMember(teamId, userId, CURRENT_USER_ID);
      loadMembers(teamId);
    } catch (error) {
      console.error("Failed to remove member:", error);
    }
  };

  const copyInviteCode = (code: string) => {
    navigator.clipboard.writeText(code);
    alert("邀请码已复制到剪贴板");
  };

  const getRoleIcon = (role: TeamMemberRole) => {
    switch (role) {
      case "owner":
        return <Crown className="w-4 h-4 text-yellow-500" />;
      case "admin":
        return <Shield className="w-4 h-4 text-blue-500" />;
      default:
        return <User className="w-4 h-4 text-gray-500" />;
    }
  };

  const getRoleBadgeVariant = (role: TeamMemberRole) => {
    switch (role) {
      case "owner":
        return "default";
      case "admin":
        return "secondary";
      default:
        return "outline";
    }
  };

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">团队管理</h1>
          <p className="text-muted-foreground">管理您的临时团队和成员</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={joinDialogOpen} onOpenChange={setJoinDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <LogOut className="w-4 h-4 mr-2" />
                加入团队
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>加入团队</DialogTitle>
                <DialogDescription>输入团队邀请码加入团队</DialogDescription>
              </DialogHeader>
              <div className="py-4">
                <Label htmlFor="inviteCode">邀请码</Label>
                <Input
                  id="inviteCode"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="输入8位邀请码"
                  className="mt-2"
                />
              </div>
              <DialogFooter>
                <Button onClick={handleJoinTeam}>加入</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                创建团队
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>创建新团队</DialogTitle>
                <DialogDescription>创建一个临时团队用于协作</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="teamName">团队名称</Label>
                  <Input
                    id="teamName"
                    value={newTeam.name}
                    onChange={(e) => setNewTeam({ ...newTeam, name: e.target.value })}
                    placeholder="输入团队名称"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="teamDesc">团队描述</Label>
                  <Input
                    id="teamDesc"
                    value={newTeam.description}
                    onChange={(e) => setNewTeam({ ...newTeam, description: e.target.value })}
                    placeholder="可选描述"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="maxMembers">最大成员数</Label>
                  <Input
                    id="maxMembers"
                    type="number"
                    value={newTeam.maxMembers}
                    onChange={(e) => setNewTeam({ ...newTeam, maxMembers: parseInt(e.target.value) })}
                    min={2}
                    max={50}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleCreateTeam}>创建</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="teams" className="w-full">
        <TabsList>
          <TabsTrigger value="teams">我的团队</TabsTrigger>
          <TabsTrigger value="available">抢单大厅</TabsTrigger>
        </TabsList>

        <TabsContent value="teams">
          {loading ? (
            <div className="text-center py-10">加载中...</div>
          ) : teams.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-10">
                <Users className="w-12 h-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">暂无团队</p>
                <Button className="mt-4" onClick={() => setCreateDialogOpen(true)}>
                  创建第一个团队
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {teams.map((team) => (
                <Card
                  key={team.id}
                  className={`cursor-pointer hover:shadow-md transition-shadow ${
                    selectedTeam?.id === team.id ? "ring-2 ring-primary" : ""
                  }`}
                  onClick={() => setSelectedTeam(team)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">{team.name}</CardTitle>
                        <CardDescription>{team.description || "无描述"}</CardDescription>
                      </div>
                      <Badge variant={team.status === "active" ? "default" : "secondary"}>
                        {team.status === "active" ? "活跃" : team.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex justify-between items-center text-sm text-muted-foreground">
                      <span>成员: {team.maxMembers}</span>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                    {team.inviteCode && (
                      <div className="mt-3 flex items-center gap-2">
                        <code className="bg-muted px-2 py-1 rounded text-xs">
                          {team.inviteCode}
                        </code>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            copyInviteCode(team.inviteCode);
                          }}
                        >
                          <Copy className="w-3 h-3" />
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Team Details */}
          {selectedTeam && (
            <Card className="mt-6">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>{selectedTeam.name}</CardTitle>
                    <CardDescription>{selectedTeam.description || "无描述"}</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm">
                          <UserPlus className="w-4 h-4 mr-2" />
                          邀请成员
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>邀请成员</DialogTitle>
                        </DialogHeader>
                        <div className="py-4">
                          <Label htmlFor="userId">用户 ID</Label>
                          <Input
                            id="userId"
                            value={inviteUserId}
                            onChange={(e) => setInviteUserId(e.target.value)}
                            placeholder="输入被邀请用户 ID"
                            className="mt-2"
                          />
                        </div>
                        <DialogFooter>
                          <Button onClick={handleInviteMember}>发送邀请</Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleLeaveTeam(selectedTeam.id)}
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      离开
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDissolveTeam(selectedTeam.id)}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      解散
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>成员</TableHead>
                      <TableHead>角色</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead>加入时间</TableHead>
                      <TableHead>操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {members.map((member) => (
                      <TableRow key={member.id}>
                        <TableCell className="font-medium">{member.userId}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getRoleIcon(member.role)}
                            <Badge variant={getRoleBadgeVariant(member.role)}>
                              {member.role === "owner" ? "团长" : member.role === "admin" ? "管理员" : "成员"}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {member.status === "active" ? "活跃" : member.status === "invited" ? "待确认" : "已离开"}
                          </Badge>
                        </TableCell>
                        <TableCell>{new Date(member.joinedAt).toLocaleDateString()}</TableCell>
                        <TableCell>
                          {member.role !== "owner" && member.status === "active" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveMember(selectedTeam.id, member.userId)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="available">
          <Card>
            <CardHeader>
              <CardTitle>抢单大厅</CardTitle>
              <CardDescription>浏览可接的任务</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-center py-8">
                抢单功能正在开发中，敬请期待...
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
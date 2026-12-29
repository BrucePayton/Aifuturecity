import { ENTERPRISE_ROLES, roleLabels, type EnterpriseRole } from "../api/enterprise";
import { Navigate, NavLink, Outlet, useNavigate, useLocation } from 'react-router';
import { useState, useRef, useEffect } from 'react';
import {
  LayoutDashboard, Bot, Terminal, BarChart3,
  Bell, ChevronRight, Zap, Plus, User,
  PanelLeftClose, PanelLeft, CheckCircle2, AlertTriangle, Clock,
  FolderGit2, Search, Puzzle, Target,
  Users, Server, ListOrdered, KeyRound, RefreshCw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { wsHub } from '../api/ws-hub';
import { useNotifications } from '../hooks/useNotifications';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: '控制台' },
  { to: '/cluster', icon: Server, label: '集群管理' },
  { to: '/bots', icon: Bot, label: '专家 Bot' },
  { to: '/projects', icon: FolderGit2, label: '项目空间' },
  { to: '/workspace', icon: Terminal, label: '协作工作台' },
  { to: '/queue', icon: ListOrdered, label: '任务队列' },
  { to: '/ecosystem', icon: Puzzle, label: 'MCP & Skills 资产库' },
  { to: '/insights', icon: BarChart3, label: '经验与洞察' },
  { to: '/dashboard/assistants', icon: Bot, label: '助手管理',
    training: { to: '/dashboard/training', label: '训练场' } },
  { to: '/teams', icon: Users, label: '团队管理' },
];
const breadcrumbMap: Record<string, string> = {
  '/dashboard/training': '训练场',
  ...Object.fromEntries(navItems.map(item => [item.to, item.label])),
  '/dashboard/assistants/new': '接入 AI 助手',
};

export function Layout() {
  const { loading, isAuthenticated, providers } = useAuth();
  if (loading) return <main className="p-10 text-cyan-300">正在验证企业身份…</main>;
  return isAuthenticated && providers ? <AuthenticatedLayout /> : <Navigate to="/login" replace />;
}

function AuthenticatedLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [connected, setConnected] = useState(() => wsHub.isConnected());
  useEffect(() => wsHub.onConnectionChange(setConnected), []);
  const [showSearch, setShowSearch] = useState(false);
  const [showTenantPopover, setShowTenantPopover] = useState(false);
  const { token, tenantId, userId, user, normalizedRole, devEnabled, switchRole, logout, authError, setTenantId, refreshDevToken } = useAuth();
  const [tenantDraft, setTenantDraft] = useState(tenantId);
  const navigate = useNavigate();
  const location = useLocation();
  const notifRef = useRef<HTMLDivElement>(null);
  const tenantRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTenantDraft(tenantId);
  }, [tenantId]);

  // Close notifications / tenant popover on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
      if (tenantRef.current && !tenantRef.current.contains(e.target as Node)) {
        setShowTenantPopover(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const getBreadcrumb = () => {
    const path = location.pathname;
    if (path.startsWith('/workspace/')) return '协作工作台';
    if (/^\/dashboard\/training\/[^/]+$/.test(path)) return '训练场';
    if (/^\/dashboard\/assistants\/[^/]+\/config$/.test(path)) return '助手配置';
    if (/^\/dashboard\/assistants\/[^/]+\/edit$/.test(path)) return '编辑 AI 助手';
    return breadcrumbMap[path] || '控制台';
  };

  const { notifications, status, markRead } = useNotifications(tenantId, userId);
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="flex h-screen bg-[#060b18] text-white overflow-hidden">
      {/* Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 68 : 240 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="flex-shrink-0 flex flex-col bg-[#03070f]/90 border-r border-slate-800/40 glass-border relative overflow-hidden"
      >
        {/* Ambient glow */}
        <div className="absolute -top-20 -left-20 w-40 h-40 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-10 w-32 h-32 bg-violet-500/5 rounded-full blur-3xl pointer-events-none" />

        {/* Logo */}
        <div className={`px-4 py-4 flex items-center gap-3 border-b border-slate-800/40 ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 flex-shrink-0">
            <Zap size={16} className="text-white" />
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="overflow-hidden whitespace-nowrap"
              >
                <span className="text-white tracking-wide text-sm text-gradient-cyan">AIFutureCity</span>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className={connected ? 'text-xs text-emerald-400' : 'text-xs text-amber-400'}>
                    {connected ? '实时连接正常' : '实时连接未就绪'}
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Quick Action */}
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="px-3 pt-3 overflow-hidden"
            >
              <button
                onClick={() => navigate('/dashboard/assistants/new')}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-600/15 to-violet-600/15 hover:from-cyan-600/25 hover:to-violet-600/25 border border-cyan-500/20 rounded-xl py-2.5 text-sm text-cyan-400 transition-all duration-300 hover:border-cyan-400/40 hover:shadow-lg hover:shadow-cyan-500/10"
              >
                <Plus size={14} />
                接入 AI 助手
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        {collapsed && (
          <div className="px-2 pt-3 flex justify-center">
            <button
              onClick={() => navigate('/dashboard/assistants/new')}
              className="w-10 h-10 flex items-center justify-center bg-cyan-600/15 hover:bg-cyan-600/25 border border-cyan-500/20 rounded-xl text-cyan-400 transition-all"
            >
              <Plus size={16} />
            </button>
          </div>
        )}

        {/* Nav Items */}
        <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
          {navItems.map(({ to, icon: Icon, label, training }) => (
            <div key={to} className={collapsed ? '' : 'flex items-center'}>
              <NavLink
                to={to}
                aria-label={label}
                end={to === '/dashboard'}
                className={({ isActive }) =>
                  `flex flex-1 items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200 group relative ${collapsed ? 'justify-center' : ''} ${
                    isActive
                      ? 'text-cyan-400'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.div
                        layoutId="activeNav"
                        className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 to-violet-500/5 rounded-xl border border-cyan-500/15"
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                      />
                    )}
                    <div className="relative z-10 flex-shrink-0">
                      <Icon size={17} />
                      {isActive && (
                        <div className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-cyan-400" />
                      )}
                    </div>
                    {!collapsed && (
                      <span className="relative z-10 flex-1 truncate">{label}</span>
                    )}
                  </>
                )}
              </NavLink>
              {training && (
                <NavLink to={training.to} aria-label={training.label}
                  className="flex items-center justify-center gap-1 px-3 py-2.5 text-sm text-slate-400 hover:text-white aria-[current=page]:text-cyan-400 rounded-xl aria-[current=page]:bg-cyan-400/10">
                  <Target size={16} />{!collapsed && training.label}
                </NavLink>
              )}
            </div>
          ))}
        </nav>

        {/* Collapse Toggle */}
        <div className="px-3 py-2">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="w-full flex items-center justify-center gap-2 py-2 text-slate-600 hover:text-slate-400 transition-colors rounded-lg hover:bg-slate-800/30"
          >
            {collapsed ? <PanelLeft size={16} /> : <PanelLeftClose size={16} />}
            {!collapsed && <span className="text-xs">收起侧栏</span>}
          </button>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-slate-800/40 p-3 space-y-2">
          <div className="flex items-center gap-3 p-2 text-slate-400">
            <User size={16} />
            {!collapsed && <div className="min-w-0">
              <div className="text-sm truncate">{user?.displayName}</div>
              <div className="text-[11px] font-mono truncate">{tenantId}</div>
            </div>}
          </div>
        </div>
      </motion.aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="h-14 flex items-center justify-between px-6 border-b border-slate-800/40 bg-[#060b18]/80 backdrop-blur-md flex-shrink-0 relative z-30">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span className="text-slate-400">AIFutureCity</span>
            <ChevronRight size={13} className="text-slate-700" />
            <span className="text-cyan-400">{getBreadcrumb()}</span>
          </div>
          <div className="flex items-center gap-2">
            {/* Search */}
            <button
              onClick={() => setShowSearch(!showSearch)}
              className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-800/60 text-slate-500 hover:text-slate-300 transition-colors"
            >
              <Search size={16} />
            </button>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                aria-label={`通知中心，${unreadCount} 未读`}
                onClick={() => setShowNotifications(!showNotifications)}
                className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-800/60 text-slate-500 hover:text-slate-300 transition-colors relative"
              >
                <Bell size={16} />
                {unreadCount > 0 && (
                  <span className="absolute top-0 right-0 px-1 text-[10px] bg-red-500 text-white rounded-full">{unreadCount}</span>
                )}
              </button>

              <AnimatePresence>
                {showNotifications && (
                  <motion.div
                    initial={{ opacity: 0, y: -5, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -5, scale: 0.97 }}
                    className="absolute right-0 top-12 w-80 bg-[#0a1020] border border-slate-700/50 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden z-50"
                  >
                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800/50">
                      <span className="text-sm text-white">通知中心</span>
                      <span className="text-[11px] px-2 py-0.5 bg-cyan-500/10 text-cyan-400 rounded-full">{unreadCount} 未读</span>
                    </div>
                    <div className="max-h-72 overflow-y-auto">
                      {(status || !notifications.length) && <p className="p-4 text-xs text-slate-400">{status || '暂无通知'}</p>}
                      {notifications.map(n => (
                        <button key={n.id} onClick={() => {
                          markRead(n.id);
                          setShowNotifications(false);
                          navigate(n.to);
                        }} className={`w-full text-left px-4 py-3 border-b border-slate-800/30 hover:bg-slate-800/30 transition-colors cursor-pointer ${!n.read ? 'bg-cyan-500/[0.02]' : ''}`}>
                          <div className="flex items-start gap-3">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
                              n.type === 'milestone' ? 'bg-emerald-500/10 text-emerald-400' :
                              n.type === 'highlight' ? 'bg-violet-500/10 text-violet-400' :
                              'bg-amber-500/10 text-amber-400'
                            }`}>
                              {n.type === 'milestone' && <CheckCircle2 size={14} />}
                              {n.type === 'highlight' && <Zap size={14} />}
                              {n.type === 'warning' && <AlertTriangle size={14} />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-xs text-slate-200">{n.title}</div>
                              <div className="text-[11px] text-slate-500 mt-0.5">{n.desc}</div>
                              <div className="flex items-center gap-1 mt-1 text-[10px] text-slate-600">
                                <Clock size={9} /> {n.time}
                              </div>
                            </div>
                            {!n.read && <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-2 flex-shrink-0" />}
                          </div>
                        </button>
                      ))}
                    </div>
                    <div className="px-4 py-2.5 border-t border-slate-800/50">
                      <button onClick={() => markRead()} className="w-full text-center text-xs text-cyan-400 hover:text-cyan-300 transition-colors">
                        全部已读
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Tenant & JWT Context Switcher */}
            <div className="relative" ref={tenantRef}>
              <button
                type="button"
                onClick={() => setShowTenantPopover((v) => !v)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800/40 hover:bg-slate-800/70 border border-slate-700/40 rounded-xl text-xs text-slate-300 transition-colors"
                title={`当前租户: ${tenantId} · 用户: ${userId}`}
              >
                <KeyRound size={13} className={token ? 'text-emerald-400' : 'text-amber-400'} />
                <span className="font-mono max-w-[150px] truncate">{user?.displayName} · {roleLabels[normalizedRole]}</span>
              </button>

              <AnimatePresence>
                {showTenantPopover && (
                  <motion.div
                    initial={{ opacity: 0, y: -5, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -5, scale: 0.97 }}
                    className="absolute right-0 top-11 w-80 bg-[#0a1020] border border-slate-700/50 rounded-2xl shadow-2xl p-4 space-y-3 z-50"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-white">租户与网关鉴权上下文</span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full ${
                          token
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {token ? 'JWT 已就绪' : '未签发 Token'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono truncate">
                      {user?.displayName} · <span className="rounded-full bg-violet-400/15 px-2 py-1 text-violet-200">{roleLabels[normalizedRole]}</span>
                    </div>
                    {devEnabled && <>
                    <select aria-label="切换角色" className="bg-slate-900 rounded-lg px-3 py-2 text-sm text-white w-full" value={normalizedRole}
                      onChange={e=>void switchRole(e.target.value as EnterpriseRole)}>
                      {ENTERPRISE_ROLES.map(role=><option key={role} value={role}>{roleLabels[role]}</option>)}
                    </select>
                    <div className="space-y-1.5">
                      <label className="text-[11px] text-slate-400">切换 X-Tenant-Id</label>
                      <div className="flex gap-1.5">
                        <input
                          value={tenantDraft}
                          onChange={(e) => setTenantDraft(e.target.value)}
                          placeholder="输入租户 UUID 或别名"
                          className="flex-1 bg-slate-950 border border-slate-700/60 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono outline-none focus:border-cyan-500/50"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            void setTenantId(tenantDraft);
                            setShowTenantPopover(false);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 text-xs"
                        >
                          应用
                        </button>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void refreshDevToken()}
                      className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 text-xs transition-colors"
                    >
                      <RefreshCw size={12} />
                      重新签发 Dev Token
                    </button></>}
                    {authError && <p role="alert" className="text-xs text-rose-300">{authError}</p>}
                    <div className="flex justify-between text-xs">
                      <NavLink className="text-cyan-300" to="/login">企业 SSO 登录 / 切换账号</NavLink>
                      <button className="text-rose-300" onClick={logout}>退出登录</button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

          </div>
        </header>

        {/* Global Search Overlay */}
        <AnimatePresence>
          {showSearch && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-start justify-center pt-24"
              onClick={() => setShowSearch(false)}
            >
              <motion.div
                initial={{ opacity: 0, y: -20, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.97 }}
                className="w-full max-w-lg bg-[#0a1020] border border-slate-700/50 rounded-2xl shadow-2xl overflow-hidden"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-800/50">
                  <Search size={18} className="text-slate-500" />
                  <input
                    autoFocus
                    placeholder="搜索任务、助手、工具..."
                    className="flex-1 bg-transparent text-sm text-slate-200 placeholder:text-slate-600 outline-none"
                  />
                  <kbd className="text-[10px] px-1.5 py-0.5 bg-slate-800 text-slate-500 rounded border border-slate-700/50">ESC</kbd>
                </div>
                <div className="p-4 text-center text-xs text-slate-600">
                  输入关键词开始搜索...
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto">
          <Outlet key={[tenantId,userId,normalizedRole].join(":")} />
        </main>
      </div>
    </div>
  );
}
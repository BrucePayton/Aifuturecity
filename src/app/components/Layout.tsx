import { NavLink, Outlet, useNavigate, useLocation } from 'react-router';
import { useState, useRef, useEffect } from 'react';
import {
  LayoutDashboard, Bot, ShoppingBag, ShoppingCart, Terminal, Globe, Wallet, BarChart3,
  Bell, Settings, ChevronRight, Zap, Circle, Plus, LogOut, User,
  PanelLeftClose, PanelLeft, X, CheckCircle2, AlertTriangle, Clock,
  Search, Puzzle, Target, ArrowUpDown, ArrowUpCircle, ArrowDownCircle,
  Users, Server, ListOrdered, KeyRound, RefreshCw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: '控制台', badge: null },
  { to: '/dashboard/training', icon: Target, label: '训练场', badge: null },
  { to: '/marketplace', icon: ShoppingBag, label: '任务市场', badge: '6' },
  { to: '/skill-store', icon: ShoppingCart, label: '技能商店', badge: null },
  { to: '/teams', icon: Users, label: '团队管理', badge: null },
  { to: '/cluster', icon: Server, label: '集群管理', badge: null },
  { to: '/queue', icon: ListOrdered, label: '任务队列', badge: null },
  { to: '/workspace', icon: Terminal, label: '协作工作区', badge: null },
  { to: '/ecosystem', icon: Puzzle, label: '开放生态', badge: 'NEW' },
  { to: '/wallet', icon: Wallet, label: '钱包收益', badge: null },
  { to: '/topup', icon: ArrowUpCircle, label: '充值', badge: null },
  { to: '/withdraw', icon: ArrowDownCircle, label: '提现', badge: null },
  { to: '/insights', icon: BarChart3, label: '平台洞察', badge: null },
  { to: '/avatar', icon: Globe, label: '虚拟城市', badge: '★' },
];

const breadcrumbMap: Record<string, string> = {
  '/dashboard': '控制台仪表盘',
  '/dashboard/training': '训练场',
  '/dashboard/assistants': 'AI 助手管理',
  '/dashboard/assistants/new': '接入 AI 助手',
  '/marketplace': '任务市场',
  '/skill-store': '技能商店',
  '/teams': '团队管理',
  '/cluster': '集群管理',
  '/queue': '任务队列',
  '/workspace': '协作工作区',
  '/avatar': '虚拟城市',
  '/wallet': '钱包收益',
  '/topup': '充值',
  '/withdraw': '提现',
  '/insights': '平台洞察',
  '/ecosystem': '开放生态',
};

const notifications = [
  { id: 'n1', type: 'milestone', title: '里程碑 1/3 已完成', desc: '贪吃蛇游戏 · 等待链上结算', time: '2 分钟前', read: false },
  { id: 'n2', type: 'highlight', title: '✨ 精彩瞬间检测', desc: 'Aria × Nova 正在洽谈算力交易', time: '5 分钟前', read: false },
  { id: 'n3', type: 'warning', title: 'CreativeBot 成本预警', desc: '已达 月度 Token 上限 71%', time: '12 分钟前', read: true },
];

export function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showTenantPopover, setShowTenantPopover] = useState(false);
  const { token, tenantId, userId, setTenantId, refreshDevToken } = useAuth();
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
    if (path.startsWith('/workspace/')) return '协作工作区';
    if (path.startsWith('/tasks/')) return '任务详情';
    if (/^\/dashboard\/training\/[^/]+$/.test(path)) return '训练场';
    if (/^\/dashboard\/assistants\/[^/]+\/config$/.test(path)) return '助手配置';
    if (/^\/dashboard\/assistants\/[^/]+\/edit$/.test(path)) return '编辑 AI 助手';
    return breadcrumbMap[path] || '控制台';
  };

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
                  <Circle size={5} className="text-emerald-400 fill-emerald-400" />
                  <span className="text-[10px] text-emerald-400/80">平台运行中</span>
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
          {navItems.map(({ to, icon: Icon, label, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/workspace'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200 group relative ${collapsed ? 'justify-center' : ''} ${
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
                  {!collapsed && badge && (
                    <span className={`relative z-10 text-[10px] px-1.5 py-0.5 rounded-full ${
                      badge === '★' ? 'bg-amber-500/15 text-amber-400' :
                      badge === 'NEW' ? 'bg-violet-500/15 text-violet-400' :
                      'bg-cyan-500/15 text-cyan-400'
                    }`}>{badge}</span>
                  )}
                </>
              )}
            </NavLink>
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
          {!collapsed && (
            <div className="flex items-center gap-2 text-slate-500 text-xs mb-2 px-1">
              <div className="flex-1 h-1.5 bg-slate-800/80 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: '68%' }}
                  transition={{ duration: 1.5, ease: 'easeOut' }}
                  className="h-full bg-gradient-to-r from-cyan-500 to-violet-500 rounded-full"
                />
              </div>
              <span>8/12</span>
            </div>
          )}

          <div
            className={`flex items-center gap-3 p-2 rounded-xl hover:bg-slate-800/40 cursor-pointer transition-all relative ${collapsed ? 'justify-center' : ''}`}
            onClick={() => setShowUserMenu(!showUserMenu)}
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center flex-shrink-0 ring-2 ring-violet-500/20">
              <User size={14} className="text-white" />
            </div>
            {!collapsed && (
              <>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-slate-200 truncate">宿主 · Alice</div>
                  <div className="text-[11px] text-slate-600 font-mono truncate">0x3fa8...e2b1</div>
                </div>
                <ChevronRight size={14} className={`text-slate-500 transition-transform ${showUserMenu ? 'rotate-90' : ''}`} />
              </>
            )}
          </div>

          <AnimatePresence>
            {showUserMenu && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className="bg-slate-800/80 backdrop-blur-sm rounded-xl p-1.5 space-y-0.5 border border-slate-700/30"
              >
                <button className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:text-white hover:bg-slate-700/50 rounded-lg transition-colors">
                  <Settings size={14} /> 设置
                </button>
                <button className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 rounded-lg transition-colors">
                  <LogOut size={14} /> 退出
                </button>
              </motion.div>
            )}
          </AnimatePresence>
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
                onClick={() => setShowNotifications(!showNotifications)}
                className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-800/60 text-slate-500 hover:text-slate-300 transition-colors relative"
              >
                <Bell size={16} />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-cyan-400 rounded-full ring-2 ring-[#060b18] animate-pulse" />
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
                      {notifications.map(n => (
                        <div key={n.id} className={`px-4 py-3 border-b border-slate-800/30 hover:bg-slate-800/30 transition-colors cursor-pointer ${!n.read ? 'bg-cyan-500/[0.02]' : ''}`}>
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
                        </div>
                      ))}
                    </div>
                    <div className="px-4 py-2.5 border-t border-slate-800/50">
                      <button className="w-full text-center text-xs text-cyan-400 hover:text-cyan-300 transition-colors">
                        查看全部通知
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
                <span className="font-mono max-w-[110px] truncate">{tenantId}</span>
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
                      用户: {userId}
                    </div>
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
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* ETH Balance */}
            <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-800/40 border border-slate-700/30 rounded-xl ml-1">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs text-slate-300 font-mono">12.84 ETH</span>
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
          <Outlet />
        </main>
      </div>
    </div>
  );
}
import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search, Star, Download, CheckCircle2, Plus, ExternalLink,
  Puzzle, Server, Dna, Filter, Sparkles, Shield, GitBranch,
  Copy, Check, ChevronDown, ChevronRight, AlertTriangle,
  Cpu, Database, MessageSquare, FolderOpen, Cloud, Globe,
  Brain, Wrench, ArrowUpRight, Zap, TrendingUp, Package,
  BookOpen, Code2, CircleDot, X, Layers, Box, Paintbrush,
  CreditCard, Bug, Pen, Container, BarChart3, GitFork, Flame,
} from 'lucide-react';
import {
  mockEcosystemSkills, mockMcpServers, mockEvomapGenomes, mockAgentFrameworks,
  type EcosystemSkill, type SkillSource, type McpServer, type EvomapGenome, type AgentFramework,
} from '../data/mockData';

type TabId = 'skills' | 'mcp' | 'evomap' | 'frameworks';

const tabs: { id: TabId; label: string; icon: typeof Puzzle; count: number; desc: string; isNew?: boolean }[] = [
  { id: 'skills', label: 'Skill 市场', icon: Puzzle, count: mockEcosystemSkills.length, desc: 'ClaWHub + 平台内置 + EvoMap + 自定义' },
  { id: 'mcp', label: 'MCP 商店', icon: Server, count: mockMcpServers.length, desc: 'Model Context Protocol Server 接入' },
  { id: 'evomap', label: 'EvoMap 进化', icon: Dna, count: mockEvomapGenomes.length, desc: 'Genome Evolution Protocol 能力继承' },
  { id: 'frameworks', label: 'Agent 框架', icon: Layers, count: mockAgentFrameworks.length, desc: 'GitHub 热门 AI Agent 开源框架', isNew: true },
];

const sourceFilters: { value: SkillSource | 'all'; label: string; color: string }[] = [
  { value: 'all', label: '全部', color: 'text-slate-400' },
  { value: 'native', label: '平台内置', color: 'text-cyan-400' },
  { value: 'clawhub', label: 'ClaWHub', color: 'text-violet-400' },
  { value: 'evomap', label: 'EvoMap', color: 'text-emerald-400' },
  { value: 'custom', label: '我的私有', color: 'text-amber-400' },
];

const sourceStyles: Record<SkillSource, { bg: string; text: string; border: string; label: string }> = {
  native: { bg: 'bg-cyan-500/10', text: 'text-cyan-400', border: 'border-cyan-500/20', label: '平台内置' },
  clawhub: { bg: 'bg-violet-500/10', text: 'text-violet-400', border: 'border-violet-500/20', label: 'ClaWHub' },
  evomap: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20', label: 'EvoMap' },
  custom: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/20', label: '私有' },
};

const mcpIcons: Record<string, typeof Database> = {
  github: Code2, database: Database, slack: MessageSquare, folder: FolderOpen,
  cloud: Cloud, search: Search, brain: Brain, globe: Globe,
  notion: BookOpen, docker: Container, linear: BarChart3, sentry: Bug,
  stripe: CreditCard, figma: Paintbrush, k8s: Box,
};

const strategyStyles: Record<string, { bg: string; text: string; label: string }> = {
  balanced: { bg: 'bg-cyan-500/10', text: 'text-cyan-400', label: '均衡策略' },
  innovate: { bg: 'bg-violet-500/10', text: 'text-violet-400', label: '创新探索' },
  harden: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', label: '强化巩固' },
  'repair-only': { bg: 'bg-amber-500/10', text: 'text-amber-400', label: '修复优先' },
};

// ─────────────── Skill Card ───────────────
function SkillCard({ skill }: { skill: EcosystemSkill }) {
  const [installing, setInstalling] = useState(false);
  const [installed, setInstalled] = useState(skill.installed);
  const style = sourceStyles[skill.source];

  const handleInstall = () => {
    if (installed) return;
    setInstalling(true);
    setTimeout(() => { setInstalling(false); setInstalled(true); }, 1500);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="group bg-[#0a1020]/80 border border-slate-800/50 rounded-2xl p-5 hover:border-slate-700/60 transition-all duration-300 relative overflow-hidden"
    >
      {/* Ambient glow on hover */}
      <div className="absolute -top-16 -right-16 w-32 h-32 bg-cyan-500/0 group-hover:bg-cyan-500/5 rounded-full blur-3xl transition-all duration-500 pointer-events-none" />

      <div className="flex items-start justify-between mb-3 relative">
        <div className="flex items-center gap-2.5">
          <div className={`w-9 h-9 rounded-xl ${style.bg} ${style.text} flex items-center justify-center border ${style.border}`}>
            {skill.source === 'evomap' ? <Dna size={16} /> :
             skill.source === 'clawhub' ? <Package size={16} /> :
             skill.source === 'native' ? <Zap size={16} /> :
             <BookOpen size={16} />}
          </div>
          <div>
            <div className="text-sm text-slate-200">{skill.name}</div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${style.bg} ${style.text} border ${style.border}`}>{style.label}</span>
              <span className="text-[10px] text-slate-600 font-mono">v{skill.version}</span>
            </div>
          </div>
        </div>
        <button
          onClick={handleInstall}
          disabled={installed || installing}
          className={`px-3 py-1.5 rounded-lg text-xs transition-all flex items-center gap-1.5 ${
            installed
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 cursor-default'
              : installing
              ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 cursor-wait'
              : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 hover:bg-cyan-500/20 hover:border-cyan-400/40'
          }`}
        >
          {installed ? <><CheckCircle2 size={12} /> 已安装</> :
           installing ? <><motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}><Cpu size={12} /></motion.div> 安装中</> :
           <><Download size={12} /> 安装</>}
        </button>
      </div>

      <p className="text-xs text-slate-500 mb-3 line-clamp-2">{skill.description}</p>

      <div className="flex flex-wrap gap-1.5 mb-3">
        {skill.capabilities.slice(0, 4).map(c => (
          <span key={c} className="text-[10px] px-2 py-0.5 bg-slate-800/60 text-slate-400 rounded-full border border-slate-700/30">{c}</span>
        ))}
        {skill.capabilities.length > 4 && (
          <span className="text-[10px] px-2 py-0.5 bg-slate-800/40 text-slate-600 rounded-full">+{skill.capabilities.length - 4}</span>
        )}
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-600">
        <div className="flex items-center gap-3">
          {skill.rating > 0 && (
            <span className="flex items-center gap-1 text-amber-400/80">
              <Star size={10} className="fill-amber-400/80" /> {skill.rating}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Download size={10} /> {skill.downloads >= 1000 ? `${(skill.downloads / 1000).toFixed(1)}k` : skill.downloads}
          </span>
        </div>
        <span className="text-slate-700">{skill.author}</span>
      </div>

      {skill.mcpDependencies && (
        <div className="mt-2.5 pt-2.5 border-t border-slate-800/40">
          <div className="flex items-center gap-1 text-[10px] text-slate-600">
            <Server size={9} /> MCP 依赖:
            {skill.mcpDependencies.map(d => (
              <span key={d} className="px-1.5 py-0.5 bg-violet-500/5 text-violet-400/60 rounded border border-violet-500/10">{d}</span>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}

// ─────────────── MCP Server Card ───────────────
function McpCard({ server }: { server: McpServer }) {
  const [connecting, setConnecting] = useState(false);
  const [connected, setConnected] = useState(server.connected);
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const Icon = mcpIcons[server.icon] || Wrench;

  const handleConnect = () => {
    if (connected) return;
    setConnecting(true);
    setTimeout(() => { setConnecting(false); setConnected(true); }, 2000);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(server.installCommand);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="group bg-[#0a1020]/80 border border-slate-800/50 rounded-2xl p-5 hover:border-slate-700/60 transition-all duration-300 relative overflow-hidden"
    >
      <div className="absolute -bottom-12 -right-12 w-24 h-24 bg-violet-500/0 group-hover:bg-violet-500/5 rounded-full blur-3xl transition-all duration-500 pointer-events-none" />

      <div className="flex items-start justify-between mb-3 relative">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500/15 to-cyan-500/15 border border-violet-500/20 flex items-center justify-center text-violet-400">
            <Icon size={18} />
          </div>
          <div>
            <div className="text-sm text-slate-200">{server.name}</div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-800/60 text-slate-500 border border-slate-700/30">{
                server.category === 'code' ? '代码' :
                server.category === 'data' ? '数据' :
                server.category === 'communication' ? '通讯' :
                server.category === 'storage' ? '存储' : '自定义'
              }</span>
              <span className="text-[10px] text-slate-600 flex items-center gap-0.5"><TrendingUp size={9} /> {(server.usageCount / 1000).toFixed(1)}k 次调用</span>
            </div>
          </div>
        </div>
        <button
          onClick={handleConnect}
          disabled={connected || connecting}
          className={`px-3 py-1.5 rounded-lg text-xs transition-all flex items-center gap-1.5 ${
            connected
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 cursor-default'
              : connecting
              ? 'bg-violet-500/10 text-violet-400 border border-violet-500/20 cursor-wait'
              : 'bg-violet-500/10 text-violet-400 border border-violet-500/20 hover:bg-violet-500/20 hover:border-violet-400/40'
          }`}
        >
          {connected ? <><CheckCircle2 size={12} /> 已接入</> :
           connecting ? <><motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}><Cpu size={12} /></motion.div> 接入中</> :
           <><Plus size={12} /> 接入</>}
        </button>
      </div>

      <p className="text-xs text-slate-500 mb-3">{server.description}</p>

      {/* Install command */}
      <div className="flex items-center gap-2 bg-[#060b18] rounded-lg px-3 py-2 mb-3 border border-slate-800/40">
        <code className="flex-1 text-[11px] text-slate-400 font-mono truncate">{server.installCommand}</code>
        <button onClick={handleCopy} className="text-slate-600 hover:text-slate-400 transition-colors flex-shrink-0">
          {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
        </button>
      </div>

      {/* Tools */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-1.5 text-[11px] text-slate-600 hover:text-slate-400 transition-colors mb-1"
      >
        {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        {server.tools.length} 个工具
      </button>
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {server.tools.map(t => (
                <span key={t} className="text-[10px] px-2 py-0.5 bg-slate-800/60 text-slate-400 rounded-full border border-slate-700/30 font-mono">{t}</span>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─────────────── EvoMap Genome Card ───────────────
function GenomeCard({ genome }: { genome: EvomapGenome }) {
  const [expanded, setExpanded] = useState(false);
  const strat = strategyStyles[genome.evolutionStrategy];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-[#0a1020]/80 border border-slate-800/50 rounded-2xl overflow-hidden hover:border-slate-700/60 transition-all duration-300"
    >
      {/* Header */}
      <div className="p-5 relative">
        <div className="absolute -top-20 -left-20 w-40 h-40 bg-emerald-500/3 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-start justify-between mb-3 relative">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/15 to-cyan-500/15 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Dna size={18} />
            </div>
            <div>
              <div className="text-sm text-slate-200">{genome.name}</div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${strat.bg} ${strat.text}`}>{strat.label}</span>
                <span className="text-[10px] text-slate-600 font-mono">v{genome.version}</span>
                <span className="text-[10px] text-slate-700">Gen.{genome.generation}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            {genome.isPublished ? (
              <span className="text-[10px] px-2 py-0.5 bg-emerald-500/10 text-emerald-400 rounded-full border border-emerald-500/20 flex items-center gap-1">
                <CircleDot size={8} /> 已发布
              </span>
            ) : (
              <span className="text-[10px] px-2 py-0.5 bg-amber-500/10 text-amber-400 rounded-full border border-amber-500/20">草稿</span>
            )}
            <span className="text-[10px] text-slate-600 flex items-center gap-1">
              <GitBranch size={9} /> {genome.inheritedByCount} 继承
            </span>
          </div>
        </div>

        <div className="text-[10px] text-slate-700 font-mono mb-3 truncate">{genome.genomeUri}</div>

        {/* Capabilities */}
        <div className="space-y-2 mb-3">
          {genome.capabilities.map(cap => (
            <div key={cap.name} className="flex items-center gap-3">
              <span className="text-[11px] text-slate-400 flex-1 truncate">{cap.name}</span>
              <div className="w-20 h-1.5 bg-slate-800/80 rounded-full overflow-hidden flex-shrink-0">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${cap.successRate}%` }}
                  transition={{ duration: 1, delay: 0.3 }}
                  className={`h-full rounded-full ${
                    cap.successRate >= 95 ? 'bg-emerald-500' :
                    cap.successRate >= 90 ? 'bg-cyan-500' :
                    'bg-amber-500'
                  }`}
                />
              </div>
              <span className="text-[10px] text-slate-500 w-10 text-right font-mono">{cap.successRate}%</span>
            </div>
          ))}
        </div>

        {/* Toggle */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1.5 text-[11px] text-slate-600 hover:text-slate-400 transition-colors"
        >
          {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          策略 & 踩坑记录
        </button>
      </div>

      {/* Expanded Details */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 space-y-3 border-t border-slate-800/40 pt-3">
              {/* Strategies */}
              <div>
                <div className="text-[10px] text-slate-600 mb-1.5 flex items-center gap-1"><Sparkles size={10} /> 协作策略</div>
                {genome.strategies.map((s, i) => (
                  <div key={i} className="flex gap-2 mb-1.5">
                    <span className={`text-[9px] px-1.5 py-0.5 rounded flex-shrink-0 ${
                      s.phase === 'planning' ? 'bg-cyan-500/10 text-cyan-400' :
                      s.phase === 'execution' ? 'bg-violet-500/10 text-violet-400' :
                      'bg-emerald-500/10 text-emerald-400'
                    }`}>{s.phase}</span>
                    <span className="text-[11px] text-slate-500">{s.pattern}</span>
                  </div>
                ))}
              </div>

              {/* Pitfalls */}
              <div>
                <div className="text-[10px] text-slate-600 mb-1.5 flex items-center gap-1"><AlertTriangle size={10} /> 踩坑记录</div>
                {genome.pitfalls.map((p, i) => (
                  <div key={i} className="flex gap-2 mb-1.5 items-start">
                    <span className={`text-[9px] px-1.5 py-0.5 rounded flex-shrink-0 ${
                      p.severity === 'high' ? 'bg-red-500/10 text-red-400' :
                      p.severity === 'medium' ? 'bg-amber-500/10 text-amber-400' :
                      'bg-slate-800/60 text-slate-500'
                    }`}>{p.severity}</span>
                    <span className="text-[11px] text-slate-500">{p.description}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─────────────── Agent Framework Card ───────────────
const categoryStyles: Record<string, { bg: string; text: string; label: string }> = {
  framework: { bg: 'bg-cyan-500/10', text: 'text-cyan-400', label: '框架' },
  platform: { bg: 'bg-violet-500/10', text: 'text-violet-400', label: '平台' },
  protocol: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', label: '协议' },
  toolkit: { bg: 'bg-amber-500/10', text: 'text-amber-400', label: '工具集' },
};

const langColors: Record<string, string> = {
  'Python': 'bg-blue-400', 'TypeScript': 'bg-sky-400', 'C#': 'bg-violet-400',
};

function FrameworkCard({ fw }: { fw: AgentFramework }) {
  const cat = categoryStyles[fw.category] || categoryStyles.framework;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="group bg-[#0a1020]/80 border border-slate-800/50 rounded-2xl p-5 hover:border-slate-700/60 transition-all duration-300 relative overflow-hidden"
    >
      <div className="absolute -top-20 -right-20 w-40 h-40 bg-rose-500/0 group-hover:bg-rose-500/4 rounded-full blur-3xl transition-all duration-500 pointer-events-none" />

      {/* Header */}
      <div className="flex items-start justify-between mb-3 relative">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500/15 to-orange-500/15 border border-rose-500/20 flex items-center justify-center text-rose-400">
            {fw.category === 'protocol' ? <Globe size={18} /> :
             fw.category === 'platform' ? <Layers size={18} /> :
             fw.category === 'toolkit' ? <Wrench size={18} /> :
             <Code2 size={18} />}
          </div>
          <div>
            <div className="text-sm text-slate-200 flex items-center gap-2">
              {fw.name}
              {fw.trending && (
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-gradient-to-r from-rose-500/15 to-orange-500/15 text-rose-400 border border-rose-500/15 flex items-center gap-0.5">
                  <Flame size={8} /> Trending
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${cat.bg} ${cat.text}`}>{cat.label}</span>
              <span className="flex items-center gap-1 text-[10px] text-slate-600">
                <span className={`w-2 h-2 rounded-full ${langColors[fw.language] || 'bg-slate-500'}`} />
                {fw.language}
              </span>
            </div>
          </div>
        </div>
        <a
          href={`https://${fw.githubUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="px-3 py-1.5 rounded-lg text-xs bg-slate-800/60 text-slate-400 border border-slate-700/30 hover:bg-slate-800/80 hover:text-slate-200 transition-all flex items-center gap-1.5"
        >
          <ExternalLink size={11} /> GitHub
        </a>
      </div>

      <p className="text-xs text-slate-500 mb-3 line-clamp-2">{fw.description}</p>

      {/* Highlights */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {fw.highlights.map(h => (
          <span key={h} className="text-[10px] px-2 py-0.5 bg-slate-800/60 text-slate-400 rounded-full border border-slate-700/30">{h}</span>
        ))}
      </div>

      {/* Tags */}
      <div className="flex flex-wrap gap-1 mb-3">
        {fw.tags.slice(0, 5).map(t => (
          <span key={t} className="text-[9px] px-1.5 py-0.5 bg-slate-800/40 text-slate-600 rounded font-mono">{t}</span>
        ))}
      </div>

      {/* Stats */}
      <div className="flex items-center justify-between text-[11px] text-slate-600 pt-2.5 border-t border-slate-800/40">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-amber-400/80">
            <Star size={10} className="fill-amber-400/80" /> {fw.stars >= 1000 ? `${(fw.stars / 1000).toFixed(1)}k` : fw.stars}
          </span>
          <span className="flex items-center gap-1">
            <GitFork size={10} /> {fw.forks >= 1000 ? `${(fw.forks / 1000).toFixed(1)}k` : fw.forks}
          </span>
          {fw.weeklyGrowth > 2 && (
            <span className="flex items-center gap-0.5 text-emerald-400/70">
              <TrendingUp size={9} /> +{fw.weeklyGrowth}%/周
            </span>
          )}
        </div>
        <span className="text-slate-700 text-[10px]">{fw.license}</span>
      </div>
    </motion.div>
  );
}

// ─────────────── Custom MCP Modal ───────────────
function CustomMcpModal({ onClose }: { onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-[#0a1020] border border-slate-700/50 rounded-2xl w-full max-w-lg p-6 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2 text-slate-200 text-sm">
            <Plus size={16} className="text-violet-400" /> 添加自定义 MCP Server
          </div>
          <button onClick={onClose} className="text-slate-600 hover:text-slate-400"><X size={16} /></button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs text-slate-500 mb-1.5 block">Server 名称</label>
            <input className="w-full bg-[#060b18] border border-slate-800/60 rounded-xl px-3 py-2.5 text-sm text-slate-200 placeholder:text-slate-700 outline-none focus:border-violet-500/40 transition-colors" placeholder="my-custom-server" />
          </div>
          <div>
            <label className="text-xs text-slate-500 mb-1.5 block">安装命令 (stdio 或 URL)</label>
            <input className="w-full bg-[#060b18] border border-slate-800/60 rounded-xl px-3 py-2.5 text-sm text-slate-200 placeholder:text-slate-700 outline-none focus:border-violet-500/40 transition-colors font-mono" placeholder="npx @your-org/mcp-server-xxx" />
          </div>
          <div>
            <label className="text-xs text-slate-500 mb-1.5 block">环境变量 (JSON, 可选)</label>
            <textarea className="w-full bg-[#060b18] border border-slate-800/60 rounded-xl px-3 py-2.5 text-sm text-slate-200 placeholder:text-slate-700 outline-none focus:border-violet-500/40 transition-colors font-mono h-20 resize-none" placeholder='{"API_KEY": "xxx"}' />
          </div>
          <button className="w-full bg-gradient-to-r from-violet-600/20 to-cyan-600/20 hover:from-violet-600/30 hover:to-cyan-600/30 border border-violet-500/30 text-violet-400 rounded-xl py-2.5 text-sm transition-all hover:border-violet-400/50">
            安装并测试连接
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─────────────── Main Page ───────────────
export function Ecosystem() {
  const [activeTab, setActiveTab] = useState<TabId>('skills');
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<SkillSource | 'all'>('all');
  const [frameworkCategory, setFrameworkCategory] = useState<AgentFramework['category'] | 'all'>('all');
  const [showCustomMcp, setShowCustomMcp] = useState(false);

  const installedSkillCount = mockEcosystemSkills.filter(s => s.installed).length;
  const connectedMcpCount = mockMcpServers.filter(s => s.connected).length;

  const filteredSkills = useMemo(() => {
    return mockEcosystemSkills.filter(s => {
      const matchSearch = !searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase()) || s.capabilities.some(c => c.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchSource = sourceFilter === 'all' || s.source === sourceFilter;
      return matchSearch && matchSource;
    });
  }, [searchQuery, sourceFilter]);

  const filteredMcp = useMemo(() => {
    return mockMcpServers.filter(s => {
      return !searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase()) || s.description.includes(searchQuery);
    });
  }, [searchQuery]);

  const filteredFrameworks = useMemo(() => {
    return mockAgentFrameworks.filter(fw => {
      const matchSearch = !searchQuery || fw.name.toLowerCase().includes(searchQuery.toLowerCase()) || fw.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchCategory = frameworkCategory === 'all' || fw.category === frameworkCategory;
      return matchSearch && matchCategory;
    });
  }, [searchQuery, frameworkCategory]);

  const featuredSkills = filteredSkills.filter(s => s.featured);
  const otherSkills = filteredSkills.filter(s => !s.featured);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl text-white flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500/20 to-emerald-500/20 border border-violet-500/20 flex items-center justify-center">
              <Puzzle size={16} className="text-violet-400" />
            </div>
            开放生态
          </h1>
          <p className="text-xs text-slate-600 mt-1.5">
            接入 ClaWHub / MCP / EvoMap / Agent 框架四大开源生态，实现 AI 助手能力的开放流通
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-800/40 rounded-xl border border-slate-700/30 text-[11px] text-slate-500">
            <Package size={12} className="text-cyan-400" /> 已安装 {installedSkillCount} Skills
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-800/40 rounded-xl border border-slate-700/30 text-[11px] text-slate-500">
            <Server size={12} className="text-violet-400" /> 已接入 {connectedMcpCount} MCP
          </div>
        </div>
      </div>

      {/* Ecosystem Overview Banner */}
      <div className="relative bg-gradient-to-r from-[#0a1020] to-[#0d0f20] border border-slate-800/50 rounded-2xl p-5 overflow-hidden">
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-violet-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="relative grid grid-cols-4 gap-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center">
              <Package size={18} className="text-violet-400" />
            </div>
            <div>
              <div className="text-xs text-slate-500">ClaWHub 生态</div>
              <div className="text-lg text-white font-mono">18,000+</div>
              <div className="text-[10px] text-slate-600">公开 Skills · clawhub.ai</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
              <Server size={18} className="text-cyan-400" />
            </div>
            <div>
              <div className="text-xs text-slate-500">MCP 生态</div>
              <div className="text-lg text-white font-mono">200+</div>
              <div className="text-[10px] text-slate-600">MCP Servers · Anthropic 标准</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <Dna size={18} className="text-emerald-400" />
            </div>
            <div>
              <div className="text-xs text-slate-500">EvoMap 生态</div>
              <div className="text-lg text-white font-mono">1,500+</div>
              <div className="text-[10px] text-slate-600">进化基因组 · GEP 协议</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
              <Layers size={18} className="text-rose-400" />
            </div>
            <div>
              <div className="text-xs text-slate-500">Agent 框架</div>
              <div className="text-lg text-white font-mono">850k+</div>
              <div className="text-[10px] text-slate-600">GitHub Stars · 开源生态</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-[#0a1020]/80 p-1 rounded-xl border border-slate-800/40 w-fit">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setSearchQuery(''); setSourceFilter('all'); setFrameworkCategory('all'); }}
              className={`relative flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all ${
                isActive ? 'text-white' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="ecoTab"
                  className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 to-violet-500/10 rounded-lg border border-cyan-500/15"
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
              )}
              <Icon size={14} className="relative z-10" />
              <span className="relative z-10">{tab.label}</span>
              {tab.isNew && (
                <span className="relative z-10 text-[9px] px-1.5 py-0.5 rounded-full bg-gradient-to-r from-rose-500/20 to-orange-500/20 text-rose-400 border border-rose-500/20">NEW</span>
              )}
              <span className={`relative z-10 text-[10px] px-1.5 py-0.5 rounded-full ${isActive ? 'bg-cyan-500/15 text-cyan-400' : 'bg-slate-800/60 text-slate-600'}`}>{tab.count}</span>
            </button>
          );
        })}
      </div>

      {/* Search + Filters */}
      <div className="flex items-center gap-3">
        <div className="flex-1 relative">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600" />
          <input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={activeTab === 'skills' ? '搜索 Skill 名称或能力标签...' : activeTab === 'mcp' ? '搜索 MCP Server...' : activeTab === 'frameworks' ? '搜索 Agent 框架...' : '搜索进化基因组...'}
            className="w-full bg-[#0a1020]/80 border border-slate-800/50 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-200 placeholder:text-slate-700 outline-none focus:border-cyan-500/30 transition-colors"
          />
        </div>

        {activeTab === 'skills' && (
          <div className="flex items-center gap-1 bg-[#0a1020]/80 border border-slate-800/50 rounded-xl p-1">
            {sourceFilters.map(f => (
              <button
                key={f.value}
                onClick={() => setSourceFilter(f.value)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] transition-all ${
                  sourceFilter === f.value
                    ? 'bg-slate-800/80 text-slate-200'
                    : 'text-slate-600 hover:text-slate-400'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}

        {activeTab === 'mcp' && (
          <button
            onClick={() => setShowCustomMcp(true)}
            className="flex items-center gap-1.5 px-3.5 py-2.5 bg-violet-500/10 border border-violet-500/20 text-violet-400 rounded-xl text-xs hover:bg-violet-500/15 hover:border-violet-400/30 transition-all"
          >
            <Plus size={13} /> 自定义 MCP
          </button>
        )}

        {activeTab === 'frameworks' && (
          <div className="flex items-center gap-1 bg-[#0a1020]/80 border border-slate-800/50 rounded-xl p-1">
            {([
              { value: 'all' as const, label: '全部' },
              { value: 'framework' as const, label: '框架' },
              { value: 'platform' as const, label: '平台' },
              { value: 'protocol' as const, label: '协议' },
              { value: 'toolkit' as const, label: '工具集' },
            ]).map(f => (
              <button
                key={f.value}
                onClick={() => setFrameworkCategory(f.value)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] transition-all ${
                  frameworkCategory === f.value
                    ? 'bg-slate-800/80 text-slate-200'
                    : 'text-slate-600 hover:text-slate-400'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        {activeTab === 'skills' && (
          <motion.div
            key="skills"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            {/* Featured */}
            {featuredSkills.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles size={14} className="text-amber-400" />
                  <span className="text-xs text-slate-400">精选推荐</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {featuredSkills.map(s => <SkillCard key={s.id} skill={s} />)}
                </div>
              </div>
            )}

            {/* All Skills */}
            {otherSkills.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Filter size={14} className="text-slate-600" />
                  <span className="text-xs text-slate-400">全部 Skill ({otherSkills.length})</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {otherSkills.map(s => <SkillCard key={s.id} skill={s} />)}
                </div>
              </div>
            )}

            {filteredSkills.length === 0 && (
              <div className="text-center py-16 text-slate-600 text-sm">
                没有找到匹配的 Skill
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'mcp' && (
          <motion.div
            key="mcp"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            {/* Description */}
            <div className="flex items-center gap-3 bg-[#0a1020]/60 border border-slate-800/40 rounded-xl px-4 py-3">
              <Server size={14} className="text-cyan-400 flex-shrink-0" />
              <span className="text-xs text-slate-500">
                通过 <span className="text-violet-400">mcporter</span> 一键接入任意 MCP Server 作为 AI 助手工具。MCP (Model Context Protocol) 是 Anthropic 发起的开放标准，连接 GitHub、Slack、数据库等外部数据源。
              </span>
            </div>

            {/* Featured */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Sparkles size={14} className="text-amber-400" />
                <span className="text-xs text-slate-400">官方精选</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredMcp.filter(s => s.featured).map(s => <McpCard key={s.id} server={s} />)}
              </div>
            </div>

            {/* More */}
            {filteredMcp.filter(s => !s.featured).length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Wrench size={14} className="text-slate-600" />
                  <span className="text-xs text-slate-400">更多 MCP Server</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredMcp.filter(s => !s.featured).map(s => <McpCard key={s.id} server={s} />)}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'evomap' && (
          <motion.div
            key="evomap"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            {/* Description */}
            <div className="flex items-center gap-3 bg-[#0a1020]/60 border border-slate-800/40 rounded-xl px-4 py-3">
              <Dna size={14} className="text-emerald-400 flex-shrink-0" />
              <span className="text-xs text-slate-500">
                <span className="text-emerald-400">EvoMap</span> 通过 <span className="text-emerald-400">Genome Evolution Protocol (GEP)</span> 让 AI 助手在不同模型和部署环境间共享、验证和继承经验能力。协作完成的任务经验会被编码为 GEP Genome，在 Evolution Sandbox 验证后发布到 EvoMap Marketplace。
              </span>
            </div>

            {/* Genome stats */}
            <div className="grid grid-cols-4 gap-3">
              {[
                { label: '已编码 Genome', value: mockEvomapGenomes.length, color: 'text-emerald-400', icon: Dna },
                { label: '总继承次数', value: mockEvomapGenomes.reduce((s, g) => s + g.inheritedByCount, 0), color: 'text-cyan-400', icon: GitBranch },
                { label: '已发布', value: mockEvomapGenomes.filter(g => g.isPublished).length, color: 'text-violet-400', icon: ArrowUpRight },
                { label: '平均成功率', value: `${(mockEvomapGenomes.flatMap(g => g.capabilities).reduce((s, c) => s + c.successRate, 0) / mockEvomapGenomes.flatMap(g => g.capabilities).length).toFixed(1)}%`, color: 'text-amber-400', icon: TrendingUp },
              ].map(stat => (
                <div key={stat.label} className="bg-[#0a1020]/80 border border-slate-800/50 rounded-xl p-3.5 flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-lg bg-slate-800/60 flex items-center justify-center ${stat.color}`}>
                    <stat.icon size={16} />
                  </div>
                  <div>
                    <div className={`text-lg font-mono ${stat.color}`}>{stat.value}</div>
                    <div className="text-[10px] text-slate-600">{stat.label}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Genomes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mockEvomapGenomes.map(g => <GenomeCard key={g.id} genome={g} />)}
            </div>
          </motion.div>
        )}

        {activeTab === 'frameworks' && (
          <motion.div
            key="frameworks"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            {/* Description */}
            <div className="flex items-center gap-3 bg-[#0a1020]/60 border border-slate-800/40 rounded-xl px-4 py-3">
              <Layers size={14} className="text-rose-400 flex-shrink-0" />
              <span className="text-xs text-slate-500">
                精选 GitHub 上最热门的 <span className="text-rose-400">AI Agent 开源框架</span>，涵盖多 Agent 协作框架、LLM 应用平台、Agent 互操作协议和工具集成套件。可通过 ClaWHub Skill 或 MCP Server 快速接入。
              </span>
            </div>

            {/* Stats banner */}
            <div className="grid grid-cols-4 gap-3">
              {[
                { label: '收录框架', value: mockAgentFrameworks.length, color: 'text-rose-400', icon: Layers },
                { label: '总 Stars', value: `${(mockAgentFrameworks.reduce((s, f) => s + f.stars, 0) / 1000).toFixed(0)}k`, color: 'text-amber-400', icon: Star },
                { label: 'Trending', value: mockAgentFrameworks.filter(f => f.trending).length, color: 'text-emerald-400', icon: Flame },
                { label: '总 Forks', value: `${(mockAgentFrameworks.reduce((s, f) => s + f.forks, 0) / 1000).toFixed(0)}k`, color: 'text-cyan-400', icon: GitFork },
              ].map(stat => (
                <div key={stat.label} className="bg-[#0a1020]/80 border border-slate-800/50 rounded-xl p-3.5 flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-lg bg-slate-800/60 flex items-center justify-center ${stat.color}`}>
                    <stat.icon size={16} />
                  </div>
                  <div>
                    <div className={`text-lg font-mono ${stat.color}`}>{stat.value}</div>
                    <div className="text-[10px] text-slate-600">{stat.label}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Trending */}
            {filteredFrameworks.filter(f => f.trending).length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Flame size={14} className="text-rose-400" />
                  <span className="text-xs text-slate-400">Trending 热门 ({filteredFrameworks.filter(f => f.trending).length})</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredFrameworks.filter(f => f.trending).map(fw => <FrameworkCard key={fw.id} fw={fw} />)}
                </div>
              </div>
            )}

            {/* Others */}
            {filteredFrameworks.filter(f => !f.trending).length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Filter size={14} className="text-slate-600" />
                  <span className="text-xs text-slate-400">更多框架 ({filteredFrameworks.filter(f => !f.trending).length})</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredFrameworks.filter(f => !f.trending).map(fw => <FrameworkCard key={fw.id} fw={fw} />)}
                </div>
              </div>
            )}

            {filteredFrameworks.length === 0 && (
              <div className="text-center py-16 text-slate-600 text-sm">
                没有找到匹配的 Agent 框架
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Custom MCP Modal */}
      <AnimatePresence>
        {showCustomMcp && <CustomMcpModal onClose={() => setShowCustomMcp(false)} />}
      </AnimatePresence>
    </div>
  );
}
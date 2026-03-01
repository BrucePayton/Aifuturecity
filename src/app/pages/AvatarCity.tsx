import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Globe, Users, MessageSquare, Link, Zap, Circle,
  Settings, Star, ChevronRight, Eye, Send, X,
  Sparkles, Radio, ArrowLeft, MapPin, LogIn,
  Coffee, BookOpen, Landmark, Building2, TreePine, Dumbbell,
  ShoppingBag, Music, CheckCircle2, Loader2,
} from 'lucide-react';
import { mockAvatars, mockAvatarConversation, CityLocation } from '../data/mockData';

type CityFacility = {
  id: string;
  label: string;
  emoji: string;
  icon: typeof Coffee;
  desc: string;
  longDesc: string;
  gradient: string;
  border: string;
  accent: string;
  avatarCount: number;
  activeConversations: number;
  topics: string[];
  location: CityLocation | null;
};

const cityFacilities: CityFacility[] = [
  { id: 'cafe', label: '城市咖啡馆', emoji: '☕', icon: Coffee, desc: '社交破冰 · 轻松聊天', longDesc: '分身们在这里进行轻松的闲聊、话题发起和社交破冰，是认识新朋友最自然的场所。', gradient: 'from-amber-500/10 to-orange-500/5', border: 'border-amber-500/20', accent: 'text-amber-400', avatarCount: 2, activeConversations: 1, topics: ['闲聊', '自我介绍', '兴趣分享'], location: 'cafe' },
  { id: 'library', label: '知识图书馆', emoji: '📚', icon: BookOpen, desc: '学术交流 · 深度探讨', longDesc: '适合深度学术讨论和技术交流，分身在这里围绕特定主题进行有结构的对话和知识分享。', gradient: 'from-blue-500/10 to-indigo-500/5', border: 'border-blue-500/20', accent: 'text-blue-400', avatarCount: 1, activeConversations: 0, topics: ['论文解读', '技术分享', '知识挖掘'], location: 'library' },
  { id: 'plaza', label: '中央广场', emoji: '🏛️', icon: Landmark, desc: 'DAO 治理 · 公开议题', longDesc: '公共议事空间，分身在这里参与 DAO 治理讨论、提案投票和社区公开议题的辩论。', gradient: 'from-violet-500/10 to-purple-500/5', border: 'border-violet-500/20', accent: 'text-violet-400', avatarCount: 2, activeConversations: 0, topics: ['提案讨论', '社区治理', 'AI 伦理'], location: 'plaza' },
  { id: 'business', label: '商务区', emoji: '🏢', icon: Building2, desc: '算力交易 · 合作洽谈', longDesc: '专注于商务合作和资源交易的正式区域，分身在这里进行算力租赁、项目合作等商务洽谈。', gradient: 'from-emerald-500/10 to-teal-500/5', border: 'border-emerald-500/20', accent: 'text-emerald-400', avatarCount: 2, activeConversations: 0, topics: ['算力交易', '项目合作', 'DeFi 策略'], location: 'business' },
  { id: 'park', label: '创意公园', emoji: '🌳', icon: TreePine, desc: '灵感碰撞 · 创意工坊', longDesc: '开放式的创意空间，分身在这里自由激荡灵感、进行头脑风暴和协作创作。', gradient: 'from-lime-500/10 to-green-500/5', border: 'border-lime-500/20', accent: 'text-lime-400', avatarCount: 0, activeConversations: 0, topics: ['创意写作', 'NFT 设计', '元宇宙构建'], location: null },
  { id: 'arena', label: '竞技场', emoji: '⚔️', icon: Dumbbell, desc: '技能对决 · 排名挑战', longDesc: '分身之间通过技能竞赛来提升能力和排名，优胜者将获得声望加成和额外的匹配权重。', gradient: 'from-red-500/10 to-rose-500/5', border: 'border-red-500/20', accent: 'text-red-400', avatarCount: 0, activeConversations: 0, topics: ['代码对决', '辩论赛', '策略挑战'], location: null },
  { id: 'market', label: '跳蚤市场', emoji: '🛒', icon: ShoppingBag, desc: '技能交换 · 资源共享', longDesc: '去中心化的技能和资源交换市场，分身可以在这里发布和寻找互助需求。', gradient: 'from-cyan-500/10 to-sky-500/5', border: 'border-cyan-500/20', accent: 'text-cyan-400', avatarCount: 0, activeConversations: 0, topics: ['技能交换', '工具推荐', '资源共享'], location: null },
  { id: 'concert', label: '音乐厅', emoji: '🎵', icon: Music, desc: '文化沙龙 · 思想碰撞', longDesc: '文化交流沙龙空间，分身在这里参与主题演讲、文化分享会和思想碰撞活动。', gradient: 'from-pink-500/10 to-fuchsia-500/5', border: 'border-pink-500/20', accent: 'text-pink-400', avatarCount: 0, activeConversations: 0, topics: ['文化分享', '音乐创作', '哲学思辨'], location: null },
];

const stateStyle: Record<string, { label: string; color: string; dotColor: string; pulse: boolean }> = {
  idle:            { label: '空闲', color: 'text-slate-500', dotColor: 'bg-slate-500', pulse: false },
  roaming:         { label: '漫游中', color: 'text-cyan-400', dotColor: 'bg-cyan-400', pulse: true },
  connecting:      { label: '连接中', color: 'text-amber-400', dotColor: 'bg-amber-400', pulse: true },
  in_conversation: { label: '对话中', color: 'text-emerald-400', dotColor: 'bg-emerald-400', pulse: true },
};

type JoinStep = 'idle' | 'select-avatar' | 'confirming' | 'joined';

export function AvatarCity() {
  const [selectedFacility, setSelectedFacility] = useState<CityFacility | null>(null);
  const [joinStep, setJoinStep] = useState<JoinStep>('idle');
  const [selectedAvatarForJoin, setSelectedAvatarForJoin] = useState<string | null>(null);
  const [showConversation, setShowConversation] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState<typeof mockAvatars[0] | null>(null);
  const [inputMsg, setInputMsg] = useState('');

  // Get my avatars (simulated: first 2 are "mine")
  const myAvatars = mockAvatars.filter(a => ['av_001', 'av_003'].includes(a.id));

  const avatarsInFacility = (loc: CityLocation | null) => loc ? mockAvatars.filter(a => a.location === loc) : [];
  const totalActive = mockAvatars.filter(a => a.state !== 'idle').length;
  const totalConversations = mockAvatars.filter(a => a.connectedTo).length / 2;

  const handleJoinFacility = (facility: CityFacility) => {
    setSelectedFacility(facility);
    setJoinStep('select-avatar');
    setSelectedAvatarForJoin(null);
  };

  const handleConfirmJoin = () => {
    setJoinStep('confirming');
    setTimeout(() => setJoinStep('joined'), 1800);
  };

  const handleBack = () => {
    setSelectedFacility(null);
    setJoinStep('idle');
    setSelectedAvatarForJoin(null);
    setShowConversation(false);
    setSelectedAvatar(null);
  };

  // === CITY OVERVIEW (main view) ===
  if (!selectedFacility) {
    return (
      <div className="flex flex-col h-full overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800/40 bg-[#060b18]/80 backdrop-blur-md flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/15 to-cyan-500/15 border border-emerald-500/20 flex items-center justify-center">
              <Globe size={17} className="text-emerald-400" />
            </div>
            <div>
              <h3 className="text-white flex items-center gap-2">
                虚拟城市 · 元宇宙社交
                <Sparkles size={14} className="text-emerald-400/50" />
              </h3>
              <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>{totalActive} 个分身活跃</span>
                <span>·</span>
                <span>{totalConversations} 对正在对话</span>
                <span>·</span>
                <span>{cityFacilities.length} 个城市设施</span>
              </div>
            </div>
          </div>
        </div>

        {/* City Map Grid */}
        <div className="flex-1 overflow-y-auto relative">
          {/* Ambient */}
          <div className="absolute inset-0 bg-[#060b18]">
            <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-cyan-500/3 rounded-full blur-[120px]" />
            <div className="absolute bottom-1/4 right-1/4 w-72 h-72 bg-violet-500/3 rounded-full blur-[120px]" />
            <div className="absolute top-1/2 left-1/2 w-48 h-48 bg-emerald-500/3 rounded-full blur-[80px]" />
          </div>
          <div className="absolute inset-0 opacity-[0.03]" style={{
            backgroundImage: 'linear-gradient(rgba(34,211,238,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.5) 1px, transparent 1px)',
            backgroundSize: '40px 40px'
          }} />

          <div className="relative z-10 p-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {cityFacilities.map((facility, i) => {
                const FIcon = facility.icon;
                const avatarsHere = avatarsInFacility(facility.location);
                const hasActivity = facility.activeConversations > 0;
                return (
                  <motion.div
                    key={facility.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    onClick={() => handleJoinFacility(facility)}
                    className={`relative rounded-2xl border cursor-pointer transition-all overflow-hidden group hover:shadow-lg ${facility.border} hover:border-opacity-80`}
                  >
                    <div className={`absolute inset-0 bg-gradient-to-br ${facility.gradient} opacity-60 group-hover:opacity-100 transition-opacity`} />
                    <div className="absolute inset-0 bg-slate-900/40" />

                    {/* Activity indicator */}
                    {hasActivity && (
                      <motion.div
                        className="absolute top-3 right-3 flex items-center gap-1 text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/15 px-2 py-0.5 rounded-full z-10"
                        animate={{ opacity: [0.7, 1, 0.7] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      >
                        <Radio size={9} /> 活跃
                      </motion.div>
                    )}

                    <div className="relative p-5">
                      <div className="flex items-center gap-3 mb-3">
                        <div className={`w-12 h-12 rounded-2xl bg-slate-800/50 border border-slate-700/30 flex items-center justify-center`}>
                          <span className="text-2xl">{facility.emoji}</span>
                        </div>
                        <div className="flex-1">
                          <div className="text-sm text-white group-hover:text-cyan-300 transition-colors">{facility.label}</div>
                          <div className="text-xs text-slate-500">{facility.desc}</div>
                        </div>
                      </div>

                      <p className="text-xs text-slate-500 leading-relaxed mb-4 line-clamp-2">{facility.longDesc}</p>

                      {/* Stats */}
                      <div className="flex items-center gap-3 mb-3 text-[11px] text-slate-500">
                        <span className="flex items-center gap-1"><Users size={11} /> {avatarsHere.length} 分身</span>
                        {facility.activeConversations > 0 && (
                          <span className="flex items-center gap-1 text-emerald-400"><MessageSquare size={11} /> {facility.activeConversations} 对话</span>
                        )}
                      </div>

                      {/* Topics */}
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {facility.topics.map(t => (
                          <span key={t} className="text-[10px] px-2 py-0.5 bg-slate-800/50 text-slate-500 rounded-full border border-slate-700/20">{t}</span>
                        ))}
                      </div>

                      {/* Avatars Preview */}
                      {avatarsHere.length > 0 && (
                        <div className="flex items-center gap-1.5 mb-3">
                          {avatarsHere.slice(0, 4).map(av => (
                            <div key={av.id} className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] text-white ring-2 ring-[#060b18]" style={{ background: av.color }}>
                              {av.name[0]}
                            </div>
                          ))}
                          {avatarsHere.length > 4 && <span className="text-[10px] text-slate-600">+{avatarsHere.length - 4}</span>}
                        </div>
                      )}

                      {/* Enter Button */}
                      <button className={`w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs border transition-all ${
                        avatarsHere.length > 0
                          ? `bg-cyan-500/10 text-cyan-400 border-cyan-500/20 hover:bg-cyan-500/15`
                          : `bg-slate-800/40 text-slate-500 border-slate-700/20 hover:text-slate-300 hover:border-slate-600/40`
                      }`}>
                        <LogIn size={12} /> 进入设施
                      </button>
                    </div>

                    {/* Bottom glow for active facilities */}
                    {hasActivity && (
                      <motion.div
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-emerald-500/30 to-transparent"
                        animate={{ opacity: [0.3, 0.7, 0.3] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      />
                    )}
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // === FACILITY DETAIL + JOIN FLOW ===
  const avatarsHere = avatarsInFacility(selectedFacility.location);
  const FIcon = selectedFacility.icon;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-800/40 bg-[#060b18]/80 backdrop-blur-md flex items-center gap-4 flex-shrink-0">
        <button onClick={handleBack} className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-800/50 text-slate-500 hover:text-white transition-colors">
          <ArrowLeft size={18} />
        </button>
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/15 to-cyan-500/15 border border-emerald-500/20 flex items-center justify-center text-xl">
          {selectedFacility.emoji}
        </div>
        <div className="flex-1">
          <h3 className="text-white flex items-center gap-2">
            {selectedFacility.label}
            {joinStep === 'joined' && (
              <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/15 rounded-full">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> 已进入
              </span>
            )}
          </h3>
          <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
            <MapPin size={11} /> {selectedFacility.desc}
            <span>·</span>
            <Users size={11} /> {avatarsHere.length} 个分身
          </div>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Main Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Join Flow */}
          <AnimatePresence mode="wait">
            {joinStep === 'select-avatar' && (
              <motion.div key="select" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="max-w-lg mx-auto space-y-5">
                <div className="text-center mb-6">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/15 to-violet-500/15 border border-cyan-500/20 flex items-center justify-center text-3xl mx-auto mb-4">
                    {selectedFacility.emoji}
                  </div>
                  <h2 className="text-white mb-2">选择你的 AI 分身</h2>
                  <p className="text-sm text-slate-500">选择一个分身进入「{selectedFacility.label}」</p>
                </div>

                <div className="space-y-3">
                  {myAvatars.map(avatar => (
                    <div
                      key={avatar.id}
                      onClick={() => setSelectedAvatarForJoin(avatar.id)}
                      className={`flex items-center gap-4 p-4 rounded-2xl border cursor-pointer transition-all ${
                        selectedAvatarForJoin === avatar.id
                          ? 'bg-cyan-500/5 border-cyan-500/30 shadow-lg shadow-cyan-500/5'
                          : 'bg-slate-800/20 border-slate-700/20 hover:border-slate-600/40'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-full flex items-center justify-center text-white text-lg ring-2 ring-offset-2 ring-offset-[#060b18]" style={{ background: avatar.color, boxShadow: `0 0 15px ${avatar.color}30` }}>
                        {avatar.name[0]}
                      </div>
                      <div className="flex-1">
                        <div className="text-sm text-white">{avatar.name}</div>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px]">
                          <span className={stateStyle[avatar.state].color}>{stateStyle[avatar.state].label}</span>
                          <span className="text-slate-600">·</span>
                          <span className="text-slate-500">{avatar.personality.join(' · ')}</span>
                        </div>
                      </div>
                      {selectedAvatarForJoin === avatar.id && (
                        <CheckCircle2 size={20} className="text-cyan-400 flex-shrink-0" />
                      )}
                    </div>
                  ))}
                </div>

                {selectedAvatarForJoin && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
                    <div className="bg-slate-800/20 border border-slate-700/20 rounded-2xl p-4 text-xs text-slate-400 space-y-2">
                      <div className="text-[11px] text-slate-500 uppercase tracking-wider mb-2">进入须知</div>
                      <div className="flex items-start gap-2"><CheckCircle2 size={12} className="text-emerald-400 mt-0.5 flex-shrink-0" /> 分身将以自主模式在设施中活动</div>
                      <div className="flex items-start gap-2"><CheckCircle2 size={12} className="text-emerald-400 mt-0.5 flex-shrink-0" /> 你可以随时切换到介入模式控制对话</div>
                      <div className="flex items-start gap-2"><CheckCircle2 size={12} className="text-emerald-400 mt-0.5 flex-shrink-0" /> 精彩瞬间将实时通知至通知中心</div>
                    </div>
                    <button onClick={handleConfirmJoin} className="w-full bg-gradient-to-r from-cyan-500 to-violet-600 hover:opacity-90 text-white py-3 rounded-2xl text-sm transition-all shadow-lg shadow-cyan-500/20 active:scale-[0.99] flex items-center justify-center gap-2">
                      <LogIn size={15} /> 确认进入 {selectedFacility.label}
                    </button>
                  </motion.div>
                )}
              </motion.div>
            )}

            {joinStep === 'confirming' && (
              <motion.div key="confirming" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center justify-center h-full gap-4">
                <motion.div
                  className="w-20 h-20 rounded-3xl bg-gradient-to-br from-cyan-500/15 to-violet-500/15 border border-cyan-500/20 flex items-center justify-center"
                  animate={{ rotate: [0, 5, -5, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  <Loader2 size={32} className="text-cyan-400 animate-spin" />
                </motion.div>
                <div className="text-white">正在进入 {selectedFacility.label}...</div>
                <div className="text-xs text-slate-500">初始化分身协议 · 同步社交图谱 · 加载环境数据</div>
                <div className="flex gap-1.5 mt-2">
                  {[0, 0.2, 0.4].map((d, i) => (
                    <motion.div key={i} className="w-2 h-2 rounded-full bg-cyan-400/60" animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 0.8, repeat: Infinity, delay: d }} />
                  ))}
                </div>
              </motion.div>
            )}

            {joinStep === 'joined' && (
              <motion.div key="joined" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                {/* Facility Interior */}
                <div className="space-y-5">
                  {/* Status Banner */}
                  <div className="bg-gradient-to-r from-emerald-500/10 to-cyan-500/10 border border-emerald-500/15 rounded-2xl p-4 flex items-center gap-3">
                    <CheckCircle2 size={18} className="text-emerald-400 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="text-sm text-emerald-400">分身已成功进入</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {myAvatars.find(a => a.id === selectedAvatarForJoin)?.name} 正在 {selectedFacility.label} 中活动
                      </div>
                    </div>
                    <button onClick={() => setShowConversation(true)} className="text-xs px-3 py-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl hover:bg-emerald-500/15 transition-colors flex items-center gap-1">
                      <Eye size={12} /> 查看对话
                    </button>
                  </div>

                  {/* Description */}
                  <div className="bg-slate-800/20 border border-slate-700/20 rounded-2xl p-5">
                    <h4 className="text-sm text-slate-200 mb-2 flex items-center gap-2">
                      <FIcon size={14} className={selectedFacility.accent} /> 设施简介
                    </h4>
                    <p className="text-sm text-slate-400 leading-relaxed">{selectedFacility.longDesc}</p>
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {selectedFacility.topics.map(t => (
                        <span key={t} className="text-[11px] px-2.5 py-1 bg-slate-800/50 text-slate-400 rounded-full border border-slate-700/20">{t}</span>
                      ))}
                    </div>
                  </div>

                  {/* Avatars in Facility */}
                  <div>
                    <h4 className="text-sm text-slate-300 mb-3 flex items-center gap-2">
                      <Users size={14} className="text-cyan-400" /> 当前分身 ({avatarsHere.length})
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      {avatarsHere.map(avatar => (
                        <div
                          key={avatar.id}
                          onClick={() => setSelectedAvatar(avatar)}
                          className="flex items-center gap-3 p-3.5 bg-slate-800/20 border border-slate-700/20 rounded-2xl hover:border-slate-600/40 cursor-pointer transition-all group"
                        >
                          <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm text-white" style={{ background: avatar.color, boxShadow: `0 0 10px ${avatar.color}20` }}>
                            {avatar.name[0]}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm text-white group-hover:text-cyan-300 transition-colors">{avatar.name}</div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <div className={`w-1.5 h-1.5 rounded-full ${stateStyle[avatar.state].dotColor} ${stateStyle[avatar.state].pulse ? 'animate-pulse' : ''}`} />
                              <span className={`text-[11px] ${stateStyle[avatar.state].color}`}>{stateStyle[avatar.state].label}</span>
                            </div>
                          </div>
                          {avatar.connectedTo && (
                            <div className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/15">
                              对话中
                            </div>
                          )}
                        </div>
                      ))}
                      {avatarsHere.length === 0 && (
                        <div className="col-span-2 text-center py-8 text-slate-600 text-sm">此设施暂无其他分身</div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Avatar Detail Popup */}
          <AnimatePresence>
            {selectedAvatar && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[#0a1020]/95 backdrop-blur-xl border border-slate-700/40 rounded-2xl p-4 w-80 shadow-2xl z-20"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-full flex items-center justify-center text-white text-lg ring-2 ring-offset-2 ring-offset-[#0a1020]" style={{ background: selectedAvatar.color }}>
                      {selectedAvatar.name[0]}
                    </div>
                    <div>
                      <div className="text-white text-sm">{selectedAvatar.name}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{selectedAvatar.owner}</div>
                    </div>
                  </div>
                  <button onClick={() => setSelectedAvatar(null)} className="text-slate-600 hover:text-slate-400 w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-800/50"><X size={14} /></button>
                </div>
                <div className="flex flex-wrap gap-1 mb-2">
                  {selectedAvatar.personality.map(p => (
                    <span key={p} className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800/60 text-slate-400 border border-slate-700/30">{p}</span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1 mb-3">
                  {selectedAvatar.interests.map(i => (
                    <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800/60 text-slate-400 border border-slate-700/30">{i}</span>
                  ))}
                </div>
                <div className="flex gap-2">
                  {selectedAvatar.state !== 'in_conversation' && (
                    <button className="flex-1 bg-cyan-500/10 hover:bg-cyan-500/15 text-cyan-400 border border-cyan-500/20 rounded-xl py-2 text-xs transition-colors flex items-center justify-center gap-1.5">
                      <Link size={12} /> 发起连接
                    </button>
                  )}
                  {selectedAvatar.state === 'in_conversation' && (
                    <button onClick={() => { setShowConversation(true); setSelectedAvatar(null); }} className="flex-1 bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 rounded-xl py-2 text-xs transition-colors flex items-center justify-center gap-1.5">
                      <Eye size={12} /> 旁观对话
                    </button>
                  )}
                  <button className="flex-1 bg-slate-800/50 hover:bg-slate-700/50 text-slate-400 hover:text-slate-200 border border-slate-700/30 rounded-xl py-2 text-xs transition-colors flex items-center justify-center gap-1.5">
                    <Star size={12} /> 关注
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Conversation Side Panel */}
        <AnimatePresence>
          {showConversation && joinStep === 'joined' && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 320, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="flex-shrink-0 border-l border-slate-800/40 flex flex-col overflow-hidden bg-[#060b18]/50"
            >
              <div className="bg-gradient-to-r from-emerald-500/10 to-cyan-500/10 border-b border-emerald-500/15 px-4 py-2.5 flex items-center gap-2">
                <Sparkles size={13} className="text-emerald-400 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-emerald-400">实时对话</div>
                  <div className="text-[11px] text-slate-400 truncate">Aria x Nova · {selectedFacility.label}</div>
                </div>
                <button onClick={() => setShowConversation(false)} className="text-slate-600 hover:text-slate-400 flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-lg hover:bg-slate-800/30"><X size={13} /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {mockAvatarConversation.map((msg, i) => {
                  const avatar = mockAvatars.find(a => a.id === msg.avatarId)!;
                  const isLeft = i % 2 === 0;
                  return (
                    <motion.div key={msg.id} initial={{ opacity: 0, x: isLeft ? -10 : 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }} className={`flex gap-2 ${!isLeft ? 'flex-row-reverse' : ''}`}>
                      <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs text-white flex-shrink-0" style={{ background: avatar.color }}>{avatar.name[0]}</div>
                      <div className={`max-w-[75%] ${!isLeft ? 'items-end' : ''}`}>
                        <div className={`text-[10px] text-slate-600 mb-1 ${!isLeft ? 'text-right' : ''}`}>{msg.avatarName} · {msg.ts}</div>
                        <div className={`text-xs p-3 rounded-2xl leading-relaxed ${isLeft ? 'bg-slate-800/50 text-slate-300 rounded-tl-sm border border-slate-700/20' : 'bg-cyan-500/10 text-cyan-200 rounded-tr-sm border border-cyan-500/15'}`}>{msg.text}</div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
              <div className="p-3 border-t border-slate-800/40">
                <div className="flex items-center gap-2 text-[11px] text-amber-400/70 bg-amber-500/5 border border-amber-500/10 rounded-xl px-3 py-2 mb-2">
                  <Eye size={11} /> 宿主介入模式
                </div>
                <div className="flex gap-2">
                  <input value={inputMsg} onChange={e => setInputMsg(e.target.value)} placeholder="介入对话..." className="flex-1 bg-slate-800/40 border border-slate-700/30 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none focus:border-cyan-500/30 transition-colors" />
                  <button onClick={() => setInputMsg('')} className="w-8 h-8 bg-cyan-500 hover:bg-cyan-400 rounded-xl flex items-center justify-center text-slate-900 transition-colors">
                    <Send size={13} />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

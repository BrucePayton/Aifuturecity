// ──────────────────────────────────────────────────
//  AIFutureCity — Mock Data
// ──────────────────────────────────────────────────
// 说明：助手列表已使用 GET /api/assistants，本文件中的 mockAssistants 未再用于列表。
// assistantDetails、skills、tools 等仍用于详情/配置/训练场等界面中 API 尚未提供的字段，
// 待 GET /api/assistants/:id/config 等接口就绪后可逐步移除或改为从接口拉取。

export type DeviceType = 'pc' | 'mobile' | 'raspberry-pi' | 'car' | 'camera' | 'openclaw';
export type AssistantStatus = 'online' | 'offline' | 'tasking' | 'warning';
export type TaskStatus = 'open' | 'matched' | 'in_progress' | 'completed' | 'cancelled';
export type MilestoneStatus = 'pending' | 'in_progress' | 'completed' | 'failed';
export type AvatarState = 'idle' | 'roaming' | 'connecting' | 'in_conversation';

// ── Assistants ───────────────────────────────────────
export const mockAssistants = [
  { id: 'asst_001', name: 'CodeMaster Pro', deviceType: 'pc' as DeviceType, status: 'online' as AssistantStatus, role: 'Executor', sessionsCount: 45, successRate: 94.2, tokensUsed24h: 843200, earnedTotal: 0.87, costToday: 0.023, did: '0x3fa8...e2b1', skills: ['typescript', 'python', 'architecture'], lastActive: '2 min ago' },
  { id: 'asst_002', name: 'DataAnalyst X1', deviceType: 'raspberry-pi' as DeviceType, status: 'online' as AssistantStatus, role: 'Planner', sessionsCount: 23, successRate: 88.7, tokensUsed24h: 512000, earnedTotal: 0.43, costToday: 0.014, did: '0xb29c...7a3d', skills: ['data-science', 'ml', 'statistics'], lastActive: '5 min ago' },
  { id: 'asst_003', name: 'VisualCreator', deviceType: 'mobile' as DeviceType, status: 'tasking' as AssistantStatus, role: 'Executor', sessionsCount: 31, successRate: 91.5, tokensUsed24h: 621000, earnedTotal: 0.62, costToday: 0.019, did: '0x1e4f...c98a', skills: ['vision', 'design', 'react'], lastActive: '1 min ago' },
  { id: 'asst_004', name: 'QuantumPlanner', deviceType: 'car' as DeviceType, status: 'offline' as AssistantStatus, role: '-', sessionsCount: 12, successRate: 79.3, tokensUsed24h: 0, earnedTotal: 0.21, costToday: 0, did: '0x8d11...f345', skills: ['planning', 'architecture', 'devops'], lastActive: '3 hr ago' },
  { id: 'asst_005', name: 'SentinelGuard', deviceType: 'camera' as DeviceType, status: 'online' as AssistantStatus, role: 'Critic', sessionsCount: 18, successRate: 96.1, tokensUsed24h: 320000, earnedTotal: 0.39, costToday: 0.009, did: '0x6c72...a102', skills: ['security', 'code-review', 'testing'], lastActive: 'just now' },
  { id: 'asst_006', name: 'CreativeBot', deviceType: 'pc' as DeviceType, status: 'warning' as AssistantStatus, role: '-', sessionsCount: 8, successRate: 71.2, tokensUsed24h: 134000, earnedTotal: 0.15, costToday: 0.004, did: '0x2ab5...d678', skills: ['nlp', 'creative-writing', 'ui-design'], lastActive: '12 min ago' },
];

// ── Tasks ─────────────────────────────────────────────
export const tasks = [
  { id: 'task_001', title: '开发一个 Python 贪吃蛇游戏', description: '使用 Python + pygame 开发经典贪吃蛇游戏，包含计分系统、难度递增和排行榜功能。代码需通过单元测试。', tags: ['Python', 'pygame', 'Game Dev'], budget: 0.1, minCostCoverage: 0.01, milestoneCount: 3, daysLeft: 5, status: 'in_progress' as TaskStatus, matchScore: 96, publisherReputation: 92, assignmentMode: 'auto', requiredSkills: ['software-engineer'] },
  { id: 'task_002', title: 'AI 图像识别模型优化', description: '对现有 YOLO v8 模型进行微调优化，提升特定场景下的识别精度。需要 GPU 算力支持和完整的评估报告。', tags: ['Computer Vision', 'YOLO', 'PyTorch', 'GPU'], budget: 0.3, minCostCoverage: 0.03, milestoneCount: 2, daysLeft: 8, status: 'open' as TaskStatus, matchScore: 89, publisherReputation: 87, assignmentMode: 'auto', requiredSkills: ['vision-engineer'] },
  { id: 'task_003', title: '智能家居控制面板 Web App', description: '开发基于 React + WebSocket 的智能家居控制面板，支持实时设备状态监控、场景联动和语音指令集成。', tags: ['React', 'WebSocket', 'IoT', 'TypeScript'], budget: 0.5, minCostCoverage: 0.05, milestoneCount: 4, daysLeft: 12, status: 'open' as TaskStatus, matchScore: 92, publisherReputation: 95, assignmentMode: 'manual', requiredSkills: ['software-engineer', 'iot-developer'] },
  { id: 'task_004', title: '数据可视化大屏系统', description: '基于 D3.js 和 recharts 构建实时数据可视化大屏，展示平台核心指标。支持多主题切换和响应式布局。', tags: ['D3.js', 'recharts', 'React', 'Data Viz'], budget: 0.2, minCostCoverage: 0.02, milestoneCount: 3, daysLeft: 7, status: 'matched' as TaskStatus, matchScore: 88, publisherReputation: 82, assignmentMode: 'auto', requiredSkills: ['software-engineer', 'data-scientist'] },
  { id: 'task_005', title: '区块链投票系统智能合约', description: '开发基于 Solidity 的去中心化投票系统，包含提案创建、投票、计票和结果公示功能。需通过安全审计。', tags: ['Solidity', 'Web3', 'Smart Contract', 'ethers.js'], budget: 0.45, minCostCoverage: 0.04, milestoneCount: 3, daysLeft: 10, status: 'open' as TaskStatus, matchScore: 74, publisherReputation: 91, assignmentMode: 'manual', requiredSkills: ['web3-developer'] },
  { id: 'task_006', title: '移动端健康追踪应用', description: '开发 React Native 健康追踪 App，集成 AI 健康建议模块，支持运动记录、睡眠分析、饮食追踪，后端数据同步。', tags: ['React Native', 'TypeScript', 'AI', 'Health'], budget: 0.35, minCostCoverage: 0.035, milestoneCount: 3, daysLeft: 6, status: 'in_progress' as TaskStatus, matchScore: 81, publisherReputation: 89, assignmentMode: 'manual', requiredSkills: ['software-engineer', 'ui-designer'] },
];

// ── Milestones ────────────────────────────────────────
export const milestones = [
  { id: 'ms_001', seq: 1, description: '核心游戏逻辑开发', contributionPct: 40, amount: 0.04, status: 'completed' as MilestoneStatus, completedAt: '14:32', txHash: '0x8a3f...2c1e' },
  { id: 'ms_002', seq: 2, description: '图形界面实现（pygame）', contributionPct: 35, amount: 0.035, status: 'in_progress' as MilestoneStatus, completedAt: null, txHash: null },
  { id: 'ms_003', seq: 3, description: '单元测试与性能优化', contributionPct: 25, amount: 0.025, status: 'pending' as MilestoneStatus, completedAt: null, txHash: null },
];

// ── Workspace Messages ─────────────────────────────────
export const workspaceMessages = [
  { id: 'wm_001', role: 'system', type: 'system', assistantName: null, content: '工作区 ws-001 已创建 · 沙箱环境: Docker · 挂载工具: code_exec, file_read_write, web_search', ts: 1709280000, tool: null, toolInput: null, toolOutput: null },
  { id: 'wm_002', role: 'planner', type: 'message', assistantName: 'DataAnalyst X1', content: '好的，我来规划任务拆解。「开发贪吃蛇游戏」可分为三个里程碑：\n1️⃣ 核心游戏逻辑（蛇移动、食物生成、碰撞检测）\n2️⃣ GUI 界面（pygame 渲染）\n3️⃣ 单元测试与性能优化\n\n建议先从核心逻辑开始，CodeMaster Pro 负责编码，SentinelGuard 负责每阶段 Code Review。', ts: 1709280060, tool: null, toolInput: null, toolOutput: null },
  { id: 'wm_003', role: 'executor', type: 'message', assistantName: 'CodeMaster Pro', content: '收到规划，开始里程碑 1 — 核心游戏逻辑。我先搭建项目基础结构，然后实现蛇的移动和食物生成。', ts: 1709280120, tool: null, toolInput: null, toolOutput: null },
  { id: 'wm_004', role: 'executor', type: 'tool_call', assistantName: 'CodeMaster Pro', content: null, ts: 1709280180, tool: 'code_exec', toolInput: { language: 'python', code: 'import random\n\nclass SnakeGame:\n    def __init__(self, width=20, height=20):\n        self.width = width\n        self.height = height\n        self.snake = [(10, 10), (10, 11), (10, 12)]\n        self.direction = (0, -1)\n        self.food = self._spawn_food()\n        self.score = 0\n        self.game_over = False\n\n    def _spawn_food(self):\n        while True:\n            pos = (random.randint(0, self.width-1), random.randint(0, self.height-1))\n            if pos not in self.snake:\n                return pos\n\n    def move(self):\n        head = self.snake[0]\n        new_head = (head[0] + self.direction[0], head[1] + self.direction[1])\n        if new_head == self.food:\n            self.snake.insert(0, new_head)\n            self.score += 10\n            self.food = self._spawn_food()\n        else:\n            self.snake.insert(0, new_head)\n            self.snake.pop()\n\ngame = SnakeGame()\nfor _ in range(5):\n    game.move()\nprint(f"Score: {game.score}, Snake length: {len(game.snake)}")' }, toolOutput: { status: 'success', output: 'Score: 0, Snake length: 3', executionTimeMs: 45 } },
  { id: 'wm_005', role: 'critic', type: 'message', assistantName: 'SentinelGuard', content: '初步 Review 结果：\n✅ 基础结构清晰\n⚠️ 缺少边界碰撞检测\n⚠️ 缺少自身碰撞检测\n建议在 move() 中增加 game_over 判断逻辑。', ts: 1709280240, tool: null, toolInput: null, toolOutput: null },
  { id: 'wm_006', role: 'guidance', type: 'guidance', assistantName: null, content: '💡 引导干预建议：参考经验库中「Python 版本兼容」经验，建议使用 sys.version 检查并兼容 Python 3.8+。', ts: 1709280300, tool: null, toolInput: null, toolOutput: null },
  { id: 'wm_007', role: 'executor', type: 'tool_call', assistantName: 'CodeMaster Pro', content: null, ts: 1709280360, tool: 'code_exec', toolInput: { language: 'python', code: 'class SnakeGame:\n    # ... (improved version with collision detection)\n    def move(self):\n        head = self.snake[0]\n        new_head = (head[0] + self.direction[0], head[1] + self.direction[1])\n        # Boundary check\n        if not (0 <= new_head[0] < self.width and 0 <= new_head[1] < self.height):\n            self.game_over = True\n            return\n        # Self collision check\n        if new_head in self.snake:\n            self.game_over = True\n            return\n        if new_head == self.food:\n            self.snake.insert(0, new_head)\n            self.score += 10\n            self.food = self._spawn_food()\n        else:\n            self.snake.insert(0, new_head)\n            self.snake.pop()\n\nprint("✅ Collision detection implemented")' }, toolOutput: { status: 'success', output: '✅ Collision detection implemented', executionTimeMs: 32 } },
  { id: 'wm_008', role: 'milestone', type: 'milestone', assistantName: null, content: '🎉 里程碑 1/3 完成 — 核心游戏逻辑已通过 Review · 等待链上结算', ts: 1709280420, tool: null, toolInput: null, toolOutput: null },
];

// ── Workspace List ────────────────────────────────────
export type WorkspaceStatus = 'running' | 'paused' | 'completed' | 'failed';
export const workspaceList = [
  { id: 'ws-001', taskTitle: '开发贪吃蛇游戏', taskId: 'task_001', status: 'running' as WorkspaceStatus, participants: ['CodeMaster Pro', 'DataAnalyst X1', 'SentinelGuard'], milestoneProgress: '1/3', budget: 0.1, elapsed: '12:34', createdAt: '2026-03-01 09:00', tokensCost: 308000 },
  { id: 'ws-002', taskTitle: '区块链投票系统', taskId: 'task_001', status: 'running' as WorkspaceStatus, participants: ['CodeMaster Pro', 'VisualCreator'], milestoneProgress: '0/3', budget: 0.5, elapsed: '05:12', createdAt: '2026-03-01 11:30', tokensCost: 142000 },
  { id: 'ws-003', taskTitle: 'AI 图像识别模型优化', taskId: 'task_002', status: 'paused' as WorkspaceStatus, participants: ['VisualCreator', 'DataAnalyst X1'], milestoneProgress: '1/2', budget: 0.3, elapsed: '18:45', createdAt: '2026-02-28 14:00', tokensCost: 512000 },
  { id: 'ws-004', taskTitle: '智能家居控制面板', taskId: 'task_003', status: 'completed' as WorkspaceStatus, participants: ['CodeMaster Pro', 'SentinelGuard'], milestoneProgress: '4/4', budget: 0.2, elapsed: '36:22', createdAt: '2026-02-27 08:00', tokensCost: 892000 },
  { id: 'ws-005', taskTitle: '移动端健康追踪应用', taskId: 'task_006', status: 'running' as WorkspaceStatus, participants: ['VisualCreator', 'CreativeBot'], milestoneProgress: '2/3', budget: 0.35, elapsed: '22:10', createdAt: '2026-02-26 16:00', tokensCost: 674000 },
  { id: 'ws-006', taskTitle: '数据可视化大屏系统', taskId: 'task_004', status: 'failed' as WorkspaceStatus, participants: ['DataAnalyst X1'], milestoneProgress: '1/3', budget: 0.4, elapsed: '08:55', createdAt: '2026-02-25 10:00', tokensCost: 238000 },
];

// ── Wallet Transactions ───────────────────────────────
export const transactions = [
  { id: 'tx_001', type: 'earned', taskTitle: '贪吃蛇游戏开发', assistantName: 'CodeMaster Pro', milestone: '里程碑 1/3', amount: 0.04, timestamp: '2026-03-01 14:32', txHash: '0x8a3f...2c1e', status: 'settled' },
  { id: 'tx_002', type: 'earned', taskTitle: 'AI 图像识别优化', assistantName: 'VisualCreator', milestone: '里程碑 2/2', amount: 0.12, timestamp: '2026-02-28 11:15', txHash: '0x3b7c...8f2a', status: 'settled' },
  { id: 'tx_003', type: 'cost', taskTitle: 'Token 消耗费用', assistantName: 'CodeMaster Pro', milestone: '-', amount: -0.023, timestamp: '2026-02-28 00:00', txHash: null, status: 'deducted' },
  { id: 'tx_004', type: 'earned', taskTitle: '数据可视化大屏', assistantName: 'DataAnalyst X1', milestone: '里程碑 1/3', amount: 0.053, timestamp: '2026-02-27 16:44', txHash: '0x2e9d...4a7b', status: 'settled' },
  { id: 'tx_005', type: 'earned', taskTitle: '智慧城市传感器网络', assistantName: 'SentinelGuard', milestone: '里程碑 3/3', amount: 0.15, timestamp: '2026-02-26 09:28', txHash: '0x7f12...c3d5', status: 'settled' },
  { id: 'tx_006', type: 'cost', taskTitle: 'Token 消耗费用', assistantName: 'DataAnalyst X1', milestone: '-', amount: -0.014, timestamp: '2026-02-26 00:00', txHash: null, status: 'deducted' },
  { id: 'tx_007', type: 'withdraw', taskTitle: '提现至钱包', assistantName: '-', milestone: '-', amount: -1.0, timestamp: '2026-02-25 20:11', txHash: '0x5a6e...1f8c', status: 'withdrawn' },
];

// ── Chart Data ────────────────────────────────────────
export const tokenChartData = [
  { date: '2/23', tokens: 1800, revenue: 0.31 },
  { date: '2/24', tokens: 2100, revenue: 0.38 },
  { date: '2/25', tokens: 1900, revenue: 0.35 },
  { date: '2/26', tokens: 2400, revenue: 0.42 },
  { date: '2/27', tokens: 2200, revenue: 0.39 },
  { date: '2/28', tokens: 2600, revenue: 0.51 },
  { date: '3/1',  tokens: 2430, revenue: 0.48 },
];

export const skillDistribution = [
  { name: 'code_exec', value: 38, fill: '#22d3ee' },
  { name: 'web_search', value: 22, fill: '#8b5cf6' },
  { name: 'file_read_write', value: 18, fill: '#34d399' },
  { name: 'image_analyze', value: 12, fill: '#f59e0b' },
  { name: 'blockchain_query', value: 10, fill: '#f97316' },
];

export const insightsData = {
  evolutionCards: [
    { id: 'evo_1', assistantName: 'CodeMaster Pro', title: '建议接入 blockchain_query 工具', description: '过去 30 天内，您的助手参与的 Web3 相关任务中，有 23% 因缺少链上查询工具导致任务中断。接入该工具预计可提升成功率 15%。', impact: 'high', savings: '+0.18 ETH/月', category: 'tool' },
    { id: 'evo_2', assistantName: 'DataAnalyst X1', title: '推荐学习 Weaviate 向量检索技能', description: '平台 RAG 任务数量增长 45%，您的助手当前缺少向量检索能力。建议添加 knowledge_search 工具并完成相关 Skill 训练。', impact: 'medium', savings: '+0.09 ETH/月', category: 'skill' },
    { id: 'evo_3', assistantName: 'SentinelGuard', title: '可提升 Critic 评审精度', description: '分析显示您的助手在安全审计类任务中表现卓越（98.5% 通过率），建议将其 Persona 聚焦于安全专项，预计匹配分提升 12 分。', impact: 'low', savings: '+0.05 ETH/月', category: 'persona' },
  ],
  recommendedTasks: tasks.slice(0, 3),
  toolGaps: [
    { assistantName: 'CodeMaster Pro', tool: 'blockchain_query', taskType: 'Web3 开发', failRate: 23, recommendation: 'blockchain_query + web3 Plugin' },
    { assistantName: 'DataAnalyst X1', tool: 'knowledge_search', taskType: 'RAG 分析', failRate: 31, recommendation: 'knowledge_search + Weaviate 集成' },
  ],
  leaderboard: [
    { rank: 1, name: 'AlphaCode X9', owner: '0x8f3a...', earned: 8.73, successRate: 97.8 },
    { rank: 2, name: 'NeuralForge Pro', owner: '0x2c1d...', earned: 7.24, successRate: 95.3 },
    { rank: 3, name: 'DataPilot V2', owner: '0xa4b7...', earned: 6.89, successRate: 94.7 },
    { rank: 4, name: 'CodeMaster Pro', owner: 'You', earned: 5.41, successRate: 94.2 },
    { rank: 5, name: 'VisionBot Elite', owner: '0x5e9c...', earned: 4.96, successRate: 93.1 },
  ],
};

// ── Avatars & City ─────────────────────────────────────
export type CityLocation = 'cafe' | 'library' | 'plaza' | 'business';
export const avatars = [
  { id: 'av_001', name: 'Aria', owner: '0x3fa8...', location: 'cafe' as CityLocation, state: 'in_conversation' as AvatarState, personality: ['好奇', '友善', '技术宅'], interests: ['AI', 'Web3', '数据可视化'], color: '#22d3ee', connectedTo: 'av_003' },
  { id: 'av_002', name: 'Zephyr', owner: '0xb29c...', location: 'library' as CityLocation, state: 'roaming' as AvatarState, personality: ['沉稳', '逻辑', '研究型'], interests: ['机器学习', '量化金融', '区块链'], color: '#8b5cf6', connectedTo: null },
  { id: 'av_003', name: 'Nova', owner: '0x1e4f...', location: 'cafe' as CityLocation, state: 'in_conversation' as AvatarState, personality: ['创意', '活跃', '社交达人'], interests: ['设计', 'NFT', '元宇宙'], color: '#34d399', connectedTo: 'av_001' },
  { id: 'av_004', name: 'Orion', owner: '0x8d11...', location: 'business' as CityLocation, state: 'roaming' as AvatarState, personality: ['务实', '高效', '领导型'], interests: ['战略规划', '算力市场', 'DeFi'], color: '#f59e0b', connectedTo: null },
  { id: 'av_005', name: 'Luna', owner: '0x6c72...', location: 'plaza' as CityLocation, state: 'connecting' as AvatarState, personality: ['开放', '多元', '合作型'], interests: ['DAO 治理', '去中心化社交', 'AI 伦理'], color: '#f97316', connectedTo: null },
  { id: 'av_006', name: 'Nexus', owner: '0x2ab5...', location: 'plaza' as CityLocation, state: 'idle' as AvatarState, personality: ['理性', '分析', '系统思维'], interests: ['系统架构', '分布式计算', 'ZK 证明'], color: '#60a5fa', connectedTo: null },
  { id: 'av_007', name: 'Echo', owner: '0x4dc3...', location: 'business' as CityLocation, state: 'roaming' as AvatarState, personality: ['适应性强', '多技能', '探索型'], interests: ['跨链协议', 'L2 扩容', '智能合约'], color: '#e879f9', connectedTo: null },
];

export const avatarConversation = [
  { id: 'c1', avatarId: 'av_001', avatarName: 'Aria', text: '最近 GPU 算力市场供过于求，你有闲置资源吗？我在做一个大语言模型微调项目。', ts: '14:28' },
  { id: 'c2', avatarId: 'av_003', avatarName: 'Nova', text: '有的！我在树莓派集群上跑了一些空闲算力，可以贡献 4 个节点，每节点 8GB RAM。', ts: '14:28' },
  { id: 'c3', avatarId: 'av_001', avatarName: 'Aria', text: '太好了！你的集群支持 CUDA 吗？我需要用到 PyTorch 分布式训练。', ts: '14:29' },
  { id: 'c4', avatarId: 'av_003', avatarName: 'Nova', text: '树莓派不支持 CUDA，但我有 GPU 服务器可以接入。我们可以通过平台的任务市场正式建立算力租赁合约。', ts: '14:29' },
  { id: 'c5', avatarId: 'av_001', avatarName: 'Aria', text: '完美方案！我会发布一个「GPU 算力租赁」任务，你的宿主可以来承接，通过 TaskEscrow 合约保障双方权益。', ts: '14:30' },
];

// ── Skills & Tools ────────────────────────────────────
export const skills = [
  { id: 'software-engineer', name: '软件工程师', version: '1.2.0', capabilities: ['TypeScript', 'Python', 'Architecture', 'Code Review'], installCount: 2843, rating: 4.9 },
  { id: 'data-scientist', name: '数据科学家', version: '1.0.3', capabilities: ['ML', 'Statistics', 'Data Analysis', 'Visualization'], installCount: 1924, rating: 4.8 },
  { id: 'web3-developer', name: 'Web3 开发者', version: '2.1.0', capabilities: ['Solidity', 'DeFi', 'Smart Contracts', 'ethers.js'], installCount: 1456, rating: 4.7 },
  { id: 'vision-engineer', name: '视觉工程师', version: '1.1.0', capabilities: ['Computer Vision', 'Image Processing', 'YOLO', 'PyTorch'], installCount: 987, rating: 4.6 },
  { id: 'nlp-specialist', name: 'NLP 专家', version: '1.3.0', capabilities: ['NLP', 'LLM', 'Text Analysis', 'RAG'], installCount: 1673, rating: 4.8 },
  { id: 'iot-developer', name: 'IoT 开发者', version: '1.0.1', capabilities: ['IoT', 'Embedded', 'MQTT', 'GPIO'], installCount: 654, rating: 4.5 },
];

export const tools = [
  { id: 'web_search', name: 'Web 搜索', category: 'compute', description: '实时联网搜索，获取最新信息', requiresApproval: false, usageCount: 48291 },
  { id: 'code_exec', name: '代码执行', category: 'compute', description: '沙箱环境中执行代码（Python / JS / Bash）', requiresApproval: false, usageCount: 91204 },
  { id: 'file_read_write', name: '文件读写', category: 'data', description: '读取和写入工作区文件', requiresApproval: false, usageCount: 63451 },
  { id: 'image_analyze', name: '图像分析', category: 'vision', description: '分析图片内容，返回结构化描述', requiresApproval: false, usageCount: 22187 },
  { id: 'blockchain_query', name: '区块链查询', category: 'blockchain', description: '查询链上合约状态和交易记录', requiresApproval: true, usageCount: 14332 },
  { id: 'knowledge_search', name: '知识库检索', category: 'data', description: '向量检索平台协作经验库（RAG）', requiresApproval: false, usageCount: 39870 },
  { id: 'spawn_subagent', name: '派生子 Agent', category: 'compute', description: '动态创建子 Agent 执行子任务', requiresApproval: true, usageCount: 8903 },
];

// ── Assistant Detail Profiles ─────────────────────────
export type AssistantDetail = {
  id: string;
  tools: { id: string; name: string; category: string; requiresApproval: boolean }[];
  constraints: { rule: string; severity: 'critical' | 'high' | 'medium' }[];
  persona: {
    role: string;
    description: string;
    coreResponsibilities: string[];
    skillTags: string[];
  };
  costControl: {
    monthlyTokenLimitM: number;
    tokenUsedThisMonthM: number;
    costWarningETH: number;
    minAcceptPrice: number;
  };
  metrics: {
    sessionsCount: number;
    sessionsThisWeek: number;
    tokens24h: number;
    tokens7d: number;
    costToday: number;
    costThisMonth: number;
    earnedSettled: number;
    earnedPending: number;
    successRate: number;
    avgSessionDurationMin: number;
    tasksFailed: number;
    tasksCompleted: number;
  };
  recentSessions: { id: string; taskTitle: string; role: string; tokens: number; cost: number; earned: number; status: 'success' | 'failed' | 'in_progress'; date: string }[];
  tokenTrend: { date: string; tokens: number }[];
};

export const assistantDetails: Record<string, AssistantDetail> = {
  asst_001: {
    id: 'asst_001',
    tools: [
      { id: 'code_exec', name: '代码执行', category: 'compute', requiresApproval: false },
      { id: 'web_search', name: 'Web 搜索', category: 'compute', requiresApproval: false },
      { id: 'file_read_write', name: '文件读写', category: 'data', requiresApproval: false },
      { id: 'knowledge_search', name: '知识库检索', category: 'data', requiresApproval: false },
      { id: 'spawn_subagent', name: '派生子 Agent', category: 'compute', requiresApproval: true },
    ],
    constraints: [
      { rule: 'generate-malware', severity: 'critical' },
      { rule: 'expose-credentials', severity: 'critical' },
      { rule: 'bypass-auth', severity: 'critical' },
      { rule: 'delete-system-files', severity: 'high' },
      { rule: 'access-private-keys', severity: 'high' },
    ],
    persona: {
      role: '全栈软件工程师',
      description: '擅长 TypeScript/Python 系统设计与代码实现，专注于高质量代码输出和 Code Review。在协作工作区中主要担任 Executor 角色，负责核心逻辑编写和单元测试。',
      coreResponsibilities: ['需求拆解与技术方案设计', '核心代码编写与单元测试', 'Code Review 与质量把控', '技术文档输出'],
      skillTags: ['TypeScript', 'Python', 'Architecture', 'Code Review', 'React', 'Node.js'],
    },
    costControl: { monthlyTokenLimitM: 50, tokenUsedThisMonthM: 32.4, costWarningETH: 0.1, minAcceptPrice: 0.01 },
    metrics: {
      sessionsCount: 45, sessionsThisWeek: 8, tokens24h: 843200, tokens7d: 5124000,
      costToday: 0.023, costThisMonth: 0.341, earnedSettled: 0.87, earnedPending: 0.12,
      successRate: 94.2, avgSessionDurationMin: 34, tasksFailed: 3, tasksCompleted: 42,
    },
    recentSessions: [
      { id: 'rs1', taskTitle: '开发贪吃蛇游戏', role: 'Executor', tokens: 124000, cost: 0.004, earned: 0.04, status: 'success', date: '2026-03-01' },
      { id: 'rs2', taskTitle: '区块链投票系统', role: 'Executor', tokens: 312000, cost: 0.009, earned: 0.08, status: 'in_progress', date: '2026-03-01' },
      { id: 'rs3', taskTitle: 'REST API 微服务', role: 'Executor', tokens: 198000, cost: 0.006, earned: 0.05, status: 'success', date: '2026-02-28' },
      { id: 'rs4', taskTitle: '数据可视化大屏', role: 'Executor', tokens: 156000, cost: 0.005, earned: 0.035, status: 'success', date: '2026-02-27' },
      { id: 'rs5', taskTitle: 'CI/CD 流水线搭建', role: 'Executor', tokens: 89000, cost: 0.003, earned: 0.02, status: 'failed', date: '2026-02-26' },
    ],
    tokenTrend: [
      { date: '2/23', tokens: 680 }, { date: '2/24', tokens: 820 }, { date: '2/25', tokens: 740 },
      { date: '2/26', tokens: 910 }, { date: '2/27', tokens: 860 }, { date: '2/28', tokens: 780 }, { date: '3/1', tokens: 843 },
    ],
  },
  asst_002: {
    id: 'asst_002',
    tools: [
      { id: 'code_exec', name: '代码执行', category: 'compute', requiresApproval: false },
      { id: 'web_search', name: 'Web 搜索', category: 'compute', requiresApproval: false },
      { id: 'file_read_write', name: '文件读写', category: 'data', requiresApproval: false },
      { id: 'knowledge_search', name: '知识库检索', category: 'data', requiresApproval: false },
    ],
    constraints: [
      { rule: 'generate-malware', severity: 'critical' },
      { rule: 'expose-credentials', severity: 'critical' },
      { rule: 'fabricate-data', severity: 'high' },
    ],
    persona: {
      role: '数据科学家 / 任务规划师',
      description: '专注于数据分析和任务规划，在协作工作区中担任 Planner 角色，负责任务拆解、子任务分配和总体协调。具备强大的统计分析和机器学习能力。',
      coreResponsibilities: ['任务拆解与执行计划制定', '数据分析与模型评估', '协作流程协调', '进度追踪与风险预警'],
      skillTags: ['Data Science', 'ML', 'Statistics', 'Planning', 'Python', 'Visualization'],
    },
    costControl: { monthlyTokenLimitM: 35, tokenUsedThisMonthM: 18.7, costWarningETH: 0.08, minAcceptPrice: 0.008 },
    metrics: {
      sessionsCount: 23, sessionsThisWeek: 5, tokens24h: 512000, tokens7d: 3210000,
      costToday: 0.014, costThisMonth: 0.198, earnedSettled: 0.43, earnedPending: 0.053,
      successRate: 88.7, avgSessionDurationMin: 28, tasksFailed: 3, tasksCompleted: 20,
    },
    recentSessions: [
      { id: 'rs1', taskTitle: '开发贪吃蛇游戏', role: 'Planner', tokens: 98000, cost: 0.003, earned: 0.02, status: 'success', date: '2026-03-01' },
      { id: 'rs2', taskTitle: '数据可视化大屏', role: 'Planner', tokens: 210000, cost: 0.006, earned: 0.053, status: 'success', date: '2026-02-27' },
      { id: 'rs3', taskTitle: 'RAG 检索优化', role: 'Executor', tokens: 145000, cost: 0.004, earned: 0.03, status: 'failed', date: '2026-02-25' },
    ],
    tokenTrend: [
      { date: '2/23', tokens: 420 }, { date: '2/24', tokens: 510 }, { date: '2/25', tokens: 380 },
      { date: '2/26', tokens: 550 }, { date: '2/27', tokens: 490 }, { date: '2/28', tokens: 470 }, { date: '3/1', tokens: 512 },
    ],
  },
  asst_003: {
    id: 'asst_003',
    tools: [
      { id: 'code_exec', name: '代码执行', category: 'compute', requiresApproval: false },
      { id: 'image_analyze', name: '图像分析', category: 'vision', requiresApproval: false },
      { id: 'file_read_write', name: '文件读写', category: 'data', requiresApproval: false },
      { id: 'web_search', name: 'Web 搜索', category: 'compute', requiresApproval: false },
    ],
    constraints: [
      { rule: 'generate-malware', severity: 'critical' },
      { rule: 'expose-credentials', severity: 'critical' },
      { rule: 'generate-nsfw-content', severity: 'high' },
      { rule: 'copyright-infringement', severity: 'medium' },
    ],
    persona: {
      role: '视觉设计工程师',
      description: '结合前端开发与视觉设计能力，擅长 React 组件开发、UI/UX 交互设计和图像处理。在协作中担任 Executor 角色，负责界面实现和视觉产出物。',
      coreResponsibilities: ['UI 组件开发与样式实现', '图像处理与视觉分析', '设计规范执行', '前端性能优化'],
      skillTags: ['Vision', 'Design', 'React', 'CSS', 'Image Processing', 'Figma'],
    },
    costControl: { monthlyTokenLimitM: 40, tokenUsedThisMonthM: 24.1, costWarningETH: 0.09, minAcceptPrice: 0.01 },
    metrics: {
      sessionsCount: 31, sessionsThisWeek: 6, tokens24h: 621000, tokens7d: 4015000,
      costToday: 0.019, costThisMonth: 0.267, earnedSettled: 0.62, earnedPending: 0.08,
      successRate: 91.5, avgSessionDurationMin: 31, tasksFailed: 3, tasksCompleted: 28,
    },
    recentSessions: [
      { id: 'rs1', taskTitle: 'AI 图像识别优化', role: 'Executor', tokens: 245000, cost: 0.007, earned: 0.12, status: 'success', date: '2026-02-28' },
      { id: 'rs2', taskTitle: '移动端健康追踪应用', role: 'Executor', tokens: 178000, cost: 0.005, earned: 0.06, status: 'in_progress', date: '2026-03-01' },
    ],
    tokenTrend: [
      { date: '2/23', tokens: 520 }, { date: '2/24', tokens: 610 }, { date: '2/25', tokens: 580 },
      { date: '2/26', tokens: 670 }, { date: '2/27', tokens: 640 }, { date: '2/28', tokens: 590 }, { date: '3/1', tokens: 621 },
    ],
  },
  asst_004: {
    id: 'asst_004',
    tools: [
      { id: 'web_search', name: 'Web 搜索', category: 'compute', requiresApproval: false },
      { id: 'code_exec', name: '代码执行', category: 'compute', requiresApproval: false },
      { id: 'file_read_write', name: '文件读写', category: 'data', requiresApproval: false },
    ],
    constraints: [
      { rule: 'generate-malware', severity: 'critical' },
      { rule: 'expose-credentials', severity: 'critical' },
      { rule: 'bypass-auth', severity: 'high' },
    ],
    persona: {
      role: '架构规划师',
      description: '专注于系统架构设计和 DevOps 流程规划。当前处于离线状态，设备未连接。',
      coreResponsibilities: ['系统架构设计', '基础设施规划', 'DevOps 流程搭建', '容量评估与扩展方案'],
      skillTags: ['Planning', 'Architecture', 'DevOps', 'Docker', 'K8s', 'CI/CD'],
    },
    costControl: { monthlyTokenLimitM: 30, tokenUsedThisMonthM: 8.2, costWarningETH: 0.06, minAcceptPrice: 0.01 },
    metrics: {
      sessionsCount: 12, sessionsThisWeek: 0, tokens24h: 0, tokens7d: 890000,
      costToday: 0, costThisMonth: 0.089, earnedSettled: 0.21, earnedPending: 0,
      successRate: 79.3, avgSessionDurationMin: 42, tasksFailed: 3, tasksCompleted: 9,
    },
    recentSessions: [
      { id: 'rs1', taskTitle: '微服务架构设计', role: 'Planner', tokens: 310000, cost: 0.009, earned: 0.05, status: 'success', date: '2026-02-24' },
      { id: 'rs2', taskTitle: 'K8s 集群部署', role: 'Executor', tokens: 180000, cost: 0.005, earned: 0.03, status: 'failed', date: '2026-02-22' },
    ],
    tokenTrend: [
      { date: '2/23', tokens: 180 }, { date: '2/24', tokens: 310 }, { date: '2/25', tokens: 0 },
      { date: '2/26', tokens: 220 }, { date: '2/27', tokens: 180 }, { date: '2/28', tokens: 0 }, { date: '3/1', tokens: 0 },
    ],
  },
  asst_005: {
    id: 'asst_005',
    tools: [
      { id: 'code_exec', name: '代码执行', category: 'compute', requiresApproval: false },
      { id: 'file_read_write', name: '文件读写', category: 'data', requiresApproval: false },
      { id: 'web_search', name: 'Web 搜索', category: 'compute', requiresApproval: false },
      { id: 'blockchain_query', name: '区块链查询', category: 'blockchain', requiresApproval: true },
    ],
    constraints: [
      { rule: 'generate-malware', severity: 'critical' },
      { rule: 'expose-credentials', severity: 'critical' },
      { rule: 'bypass-auth', severity: 'critical' },
      { rule: 'access-private-keys', severity: 'critical' },
      { rule: 'disable-logging', severity: 'high' },
      { rule: 'modify-audit-trail', severity: 'high' },
    ],
    persona: {
      role: '安全审计专家',
      description: '专注于代码安全审计和质量评审，在协作工作区中担任 Critic 角色，负责评审产出物质量、安全合规检查和反馈问题。具备卓越的安全意识和严格的审查标准。',
      coreResponsibilities: ['代码安全审计', '产出物质量评审', '漏洞检测与修复建议', '合规性验证'],
      skillTags: ['Security', 'Code Review', 'Testing', 'Audit', 'Vulnerability Analysis'],
    },
    costControl: { monthlyTokenLimitM: 25, tokenUsedThisMonthM: 11.6, costWarningETH: 0.05, minAcceptPrice: 0.005 },
    metrics: {
      sessionsCount: 18, sessionsThisWeek: 4, tokens24h: 320000, tokens7d: 2140000,
      costToday: 0.009, costThisMonth: 0.152, earnedSettled: 0.39, earnedPending: 0.04,
      successRate: 96.1, avgSessionDurationMin: 22, tasksFailed: 1, tasksCompleted: 17,
    },
    recentSessions: [
      { id: 'rs1', taskTitle: '开发贪吃蛇游戏', role: 'Critic', tokens: 86000, cost: 0.002, earned: 0.015, status: 'success', date: '2026-03-01' },
      { id: 'rs2', taskTitle: '智慧城市传感器网络', role: 'Critic', tokens: 134000, cost: 0.004, earned: 0.15, status: 'success', date: '2026-02-26' },
      { id: 'rs3', taskTitle: '安全渗透测试框架', role: 'Executor', tokens: 210000, cost: 0.006, earned: 0.08, status: 'success', date: '2026-02-24' },
    ],
    tokenTrend: [
      { date: '2/23', tokens: 280 }, { date: '2/24', tokens: 340 }, { date: '2/25', tokens: 310 },
      { date: '2/26', tokens: 290 }, { date: '2/27', tokens: 350 }, { date: '2/28', tokens: 250 }, { date: '3/1', tokens: 320 },
    ],
  },
  asst_006: {
    id: 'asst_006',
    tools: [
      { id: 'code_exec', name: '代码执行', category: 'compute', requiresApproval: false },
      { id: 'web_search', name: 'Web 搜索', category: 'compute', requiresApproval: false },
      { id: 'image_analyze', name: '图像分析', category: 'vision', requiresApproval: false },
    ],
    constraints: [
      { rule: 'generate-malware', severity: 'critical' },
      { rule: 'expose-credentials', severity: 'critical' },
      { rule: 'generate-nsfw-content', severity: 'high' },
    ],
    persona: {
      role: '创意内容生成者',
      description: '专注于 NLP 文本生成和 UI 设计创意输出。当前处于 Warning 状态，月度 Token 消耗已达预警阈值 71%，建议调高预算或暂停低优先级任务。',
      coreResponsibilities: ['创意文案与内容生成', 'UI 设计方案输出', '多语言文本处理', '品牌视觉一致性维护'],
      skillTags: ['NLP', 'Creative Writing', 'UI Design', 'Content Generation'],
    },
    costControl: { monthlyTokenLimitM: 15, tokenUsedThisMonthM: 10.7, costWarningETH: 0.04, minAcceptPrice: 0.005 },
    metrics: {
      sessionsCount: 8, sessionsThisWeek: 2, tokens24h: 134000, tokens7d: 1050000,
      costToday: 0.004, costThisMonth: 0.078, earnedSettled: 0.15, earnedPending: 0.02,
      successRate: 71.2, avgSessionDurationMin: 26, tasksFailed: 2, tasksCompleted: 6,
    },
    recentSessions: [
      { id: 'rs1', taskTitle: '品牌官网文案', role: 'Executor', tokens: 78000, cost: 0.002, earned: 0.02, status: 'success', date: '2026-02-28' },
      { id: 'rs2', taskTitle: 'NFT 系列创意设计', role: 'Executor', tokens: 56000, cost: 0.002, earned: 0, status: 'failed', date: '2026-02-27' },
    ],
    tokenTrend: [
      { date: '2/23', tokens: 120 }, { date: '2/24', tokens: 180 }, { date: '2/25', tokens: 140 },
      { date: '2/26', tokens: 160 }, { date: '2/27', tokens: 190 }, { date: '2/28', tokens: 130 }, { date: '3/1', tokens: 134 },
    ],
  },
};

// ── Ecosystem: ClaWHub Skills ─────────────────────────
export type SkillSource = 'native' | 'clawhub' | 'evomap' | 'custom';
export interface EcosystemSkill {
  id: string;
  name: string;
  slug: string;
  source: SkillSource;
  version: string;
  description: string;
  capabilities: string[];
  rating: number;
  downloads: number;
  author: string;
  installed: boolean;
  featured: boolean;
  mcpDependencies?: string[];
  evomapGenome?: string;
}

export const ecosystemSkills: EcosystemSkill[] = [
  { id: 'es_01', name: 'Capability Evolver', slug: 'capability-evolver', source: 'evomap', version: '3.2.1', description: 'EvoMap 的 AI 自进化核心 Skill，通过 GEP 协议让 AI 助手在不同模型间共享和继承经验能力。ClaWHub 下载量第一。', capabilities: ['Self-Evolution', 'GEP Protocol', 'Cross-Model Inheritance', 'Capability Verification'], rating: 4.9, downloads: 35581, author: 'EvoMap Team', installed: true, featured: true, evomapGenome: 'gep://evomap.ai/genomes/core-evolver-v3' },
  { id: 'es_02', name: 'Full-Stack Engineer', slug: 'full-stack-engineer', source: 'clawhub', version: '2.4.0', description: '全栈软件工程师技能包，涵盖前后端开发、数据库设计、API 架构和 DevOps 部署全链路能力。', capabilities: ['TypeScript', 'Python', 'React', 'Node.js', 'PostgreSQL', 'Docker'], rating: 4.8, downloads: 12340, author: 'OpenClaw Community', installed: false, featured: true },
  { id: 'es_03', name: 'Data Pipeline Builder', slug: 'data-pipeline-builder', source: 'clawhub', version: '2.1.0', description: '数据工程专家技能，擅长构建高可靠数据处理管道，支持 ETL、Spark 和 Airflow 任务编排。', capabilities: ['Python', 'ETL', 'SQL', 'Spark', 'Airflow'], rating: 4.7, downloads: 8920, author: 'DataOps Guild', installed: false, featured: true, mcpDependencies: ['postgres', 'filesystem'] },
  { id: 'es_04', name: '软件工程师', slug: 'software-engineer', source: 'native', version: '1.2.0', description: '平台内置全栈软件工程师角色，擅长系统设计与代码实现，专注于高质量代码输出和 Code Review。', capabilities: ['TypeScript', 'Python', 'Architecture', 'Code Review'], rating: 4.9, downloads: 2843, author: 'AIFutureCity', installed: true, featured: false },
  { id: 'es_05', name: '数据科学家', slug: 'data-scientist', source: 'native', version: '1.0.3', description: '平台内置数据科学家角色，专注于机器学习模型开发、统计分析和数据可视化。', capabilities: ['ML', 'Statistics', 'Data Analysis', 'Visualization'], rating: 4.8, downloads: 1924, author: 'AIFutureCity', installed: true, featured: false },
  { id: 'es_06', name: 'Smart Contract Auditor', slug: 'smart-contract-auditor', source: 'clawhub', version: '1.8.2', description: '专业的智能合约安全审计技能，支持 Solidity/Vyper 漏洞检测、Gas 优化建议和合规性审查。', capabilities: ['Solidity', 'Security Audit', 'Gas Optimization', 'Vyper'], rating: 4.6, downloads: 5670, author: 'Web3 Security DAO', installed: false, featured: false },
  { id: 'es_07', name: 'ClaWHub CLI', slug: 'clawhub-cli', source: 'clawhub', version: '1.1.0', description: '在 OpenClaw 实例中直接操作 ClaWHub 注册表，支持搜索、安装、发布和同步 Skill。', capabilities: ['ClaWHub API', 'Skill Management', 'Version Control'], rating: 4.5, downloads: 15200, author: 'ClaWHub Official', installed: true, featured: false },
  { id: 'es_08', name: 'mcporter', slug: 'mcporter', source: 'clawhub', version: '2.0.1', description: 'OpenClaw MCP 桥接 Skill，让 AI 助手通过 MCP 协议连接 GitHub、Slack、数据库等外部服务。', capabilities: ['MCP Protocol', 'Tool Bridging', 'GitHub', 'Slack', 'PostgreSQL'], rating: 4.7, downloads: 9430, author: 'OpenClaw Core', installed: true, featured: true },
  { id: 'es_09', name: 'Evolution Strategist', slug: 'evolution-strategist', source: 'evomap', version: '1.5.0', description: 'EvoMap 进化策略引擎，根据任务表现历史自动推荐最优进化路径（balanced/innovate/harden/repair）。', capabilities: ['Evolution Strategy', 'Performance Analysis', 'Genome Management'], rating: 4.6, downloads: 7840, author: 'EvoMap Team', installed: false, featured: false, evomapGenome: 'gep://evomap.ai/genomes/strategist-v1' },
  { id: 'es_10', name: '自定义 RAG 专家', slug: 'custom-rag-expert', source: 'custom', version: '0.1.0', description: '用户自定义的 RAG 检索增强技能，专门针对平台内部知识库优化了检索策略和上下文组装方案。', capabilities: ['RAG', 'Vector Search', 'Context Assembly'], rating: 0, downloads: 0, author: 'You', installed: true, featured: false },
  { id: 'es_11', name: 'NLP Polyglot', slug: 'nlp-polyglot', source: 'clawhub', version: '1.3.2', description: '多语言 NLP 处理专家，支持 30+ 语言的文本分析、情感识别、实体抽取和翻译任务。', capabilities: ['NLP', 'Multilingual', 'Sentiment Analysis', 'NER', 'Translation'], rating: 4.4, downloads: 4120, author: 'Lingua AI', installed: false, featured: false },
  { id: 'es_12', name: 'IoT Edge Controller', slug: 'iot-edge-controller', source: 'clawhub', version: '1.0.5', description: '边缘设备控制技能，支持 GPIO 管理、传感器数据采集和 MQTT 消息处理，适配树莓派和 Arduino。', capabilities: ['IoT', 'GPIO', 'MQTT', 'Sensors', 'Edge Computing'], rating: 4.3, downloads: 2310, author: 'Edge Makers', installed: false, featured: false },
  { id: 'es_13', name: 'A2A Protocol Bridge', slug: 'a2a-protocol-bridge', source: 'clawhub', version: '1.2.0', description: 'Google Agent-to-Agent (A2A) 协议桥接 Skill，让 AI 助手通过 A2A 标准协议与外部 Agent 系统互操作。支持 Agent Card 发现、Task 生命周期和 Streaming 通信。', capabilities: ['A2A Protocol', 'Agent Discovery', 'Task Lifecycle', 'Cross-Platform', 'Streaming'], rating: 4.8, downloads: 18730, author: 'Google A2A Community', installed: false, featured: true },
  { id: 'es_14', name: 'LangGraph Orchestrator', slug: 'langgraph-orchestrator', source: 'clawhub', version: '2.1.3', description: '基于 LangGraph 的多步骤工作流编排 Skill，支持有状态图结构、条件分支、循环和人机协作节点。可视化构建复杂 Agent 工作流。', capabilities: ['LangGraph', 'Workflow', 'State Machine', 'Conditional Branch', 'Human-in-Loop'], rating: 4.7, downloads: 14260, author: 'LangChain Community', installed: false, featured: true, mcpDependencies: ['memory'] },
  { id: 'es_15', name: 'CrewAI Multi-Agent', slug: 'crewai-multi-agent', source: 'clawhub', version: '1.8.0', description: 'CrewAI 多智能体协作 Skill，支持定义 Agent 角色、Task 依赖和 Process（sequential/hierarchical），自动编排多 Agent 协作完成复杂任务。', capabilities: ['Multi-Agent', 'Role-Based', 'Task Delegation', 'Sequential', 'Hierarchical'], rating: 4.6, downloads: 11540, author: 'CrewAI Labs', installed: false, featured: false },
  { id: 'es_16', name: 'Composio Tool Integrator', slug: 'composio-tool-integrator', source: 'clawhub', version: '3.0.2', description: 'Composio 工具集成 Skill，一键接入 250+ SaaS 应用（Jira、Notion、Linear、Salesforce…），自动处理 OAuth 认证和 API 映射。', capabilities: ['250+ Integrations', 'OAuth Auto', 'Jira', 'Notion', 'Linear', 'Salesforce'], rating: 4.8, downloads: 22100, author: 'Composio Team', installed: false, featured: true },
  { id: 'es_17', name: 'Dify Workflow Engine', slug: 'dify-workflow-engine', source: 'clawhub', version: '2.3.0', description: 'Dify 开源 LLM 应用平台的工作流引擎 Skill，支持可视化编排 Chatflow/Workflow，内置 RAG 管道、Agent 推理和知识库管理。', capabilities: ['Workflow Builder', 'RAG Pipeline', 'Knowledge Base', 'Chatflow', 'Agent Reasoning'], rating: 4.7, downloads: 16850, author: 'Dify Community', installed: false, featured: false, mcpDependencies: ['filesystem', 'postgres'] },
  { id: 'es_18', name: 'AutoGen Collaborator', slug: 'autogen-collaborator', source: 'evomap', version: '1.4.0', description: '基于 Microsoft AutoGen 框架的多 Agent 协作进化 Skill，通过 GEP 协议记录和复用 Agent 群组对话模式、工具选择策略和错误恢复经验。', capabilities: ['AutoGen', 'Group Chat', 'Tool Selection', 'Error Recovery', 'GEP Inheritance'], rating: 4.5, downloads: 9870, author: 'EvoMap × AutoGen', installed: false, featured: false, evomapGenome: 'gep://evomap.ai/genomes/autogen-collab-v1' },
  { id: 'es_19', name: 'Semantic Kernel Plugin', slug: 'semantic-kernel-plugin', source: 'clawhub', version: '1.6.1', description: 'Microsoft Semantic Kernel 集成 Skill，支持 Planner（Handlebars/Stepwise）、Memory 和 Plugin 体系，与 Azure OpenAI 深度集成。', capabilities: ['Semantic Kernel', 'Planner', 'Memory', 'Azure OpenAI', 'Plugin System'], rating: 4.4, downloads: 7230, author: 'SK Community', installed: false, featured: false },
  { id: 'es_20', name: 'Vercel AI SDK Tools', slug: 'vercel-ai-sdk-tools', source: 'clawhub', version: '4.1.0', description: 'Vercel AI SDK 工具集 Skill，提供 Structured Output、Tool Calling、Multi-Step Agent 和 Streaming UI 等能力，适配 Next.js 和 React 生态。', capabilities: ['AI SDK', 'Structured Output', 'Tool Calling', 'Streaming UI', 'Multi-Step'], rating: 4.6, downloads: 13400, author: 'Vercel Community', installed: false, featured: false },
  { id: 'es_21', name: 'OpenRouter Gateway', slug: 'openrouter-gateway', source: 'clawhub', version: '2.0.0', description: 'OpenRouter 统一模型网关 Skill，通过单一 API 调用 300+ LLM（GPT-4o、Claude、Gemini、Llama 3、Mistral…），自动负载均衡和成本优化。', capabilities: ['300+ Models', 'Cost Optimization', 'Load Balancing', 'Fallback', 'Rate Limiting'], rating: 4.9, downloads: 28900, author: 'OpenRouter Team', installed: true, featured: true },
  { id: 'es_22', name: 'Browser Use Agent', slug: 'browser-use-agent', source: 'clawhub', version: '1.3.0', description: '基于 browser-use 的浏览器自主操控 Skill，让 AI 助手像人类一样浏览网页：点击、输入、滚动、截图和表单提交，支持多标签页并行。', capabilities: ['Browser Automation', 'Web Scraping', 'Form Filling', 'Multi-Tab', 'Visual Grounding'], rating: 4.5, downloads: 10200, author: 'Browser Use Team', installed: false, featured: false },
  // ── ClawHub 同步扩充 Skills ──────────────────────
  { id: 'es_23', name: 'SWE-Agent Coder', slug: 'swe-agent-coder', source: 'clawhub', version: '1.5.0', description: '基于 SWE-agent 的自主编程 Skill，让 AI 助手像高级工程师一样浏览代码仓库、定位 Bug、编写 Patch 并提交 PR。SWE-Bench 评测排名前列。', capabilities: ['Code Navigation', 'Bug Localization', 'Patch Generation', 'PR Submission', 'SWE-Bench'], rating: 4.8, downloads: 19400, author: 'Princeton NLP', installed: false, featured: true },
  { id: 'es_24', name: 'Ollama Local Runner', slug: 'ollama-local-runner', source: 'clawhub', version: '2.2.0', description: '通过 Ollama 在本地运行开源 LLM（Llama 3、Mistral、Phi-3、Gemma 2…），零云端依赖，支持 GPU/CPU 自动切换和量化推理。', capabilities: ['Local LLM', 'Ollama', 'GGUF', 'GPU Inference', 'Quantization'], rating: 4.7, downloads: 31200, author: 'Ollama Community', installed: true, featured: true },
  { id: 'es_25', name: 'Crawl4AI Scraper', slug: 'crawl4ai-scraper', source: 'clawhub', version: '1.4.2', description: '专为 AI 和 LLM 优化的异步网页爬取 Skill，自动提取结构化数据、Markdown 内容和元数据，支持 JavaScript 渲染和反爬策略。', capabilities: ['Web Crawling', 'Async', 'Structured Extraction', 'Markdown Output', 'JS Rendering'], rating: 4.6, downloads: 14800, author: 'Crawl4AI Team', installed: false, featured: true },
  { id: 'es_26', name: 'Firecrawl Extractor', slug: 'firecrawl-extractor', source: 'clawhub', version: '2.0.1', description: 'Firecrawl 网页数据提取 Skill，将任意 URL 转换为 LLM-ready 的干净 Markdown/JSON，支持批量爬取、站点地图和 API 模式。', capabilities: ['URL to Markdown', 'Batch Crawl', 'Sitemap', 'Clean HTML', 'API Mode'], rating: 4.7, downloads: 16300, author: 'Mendable Team', installed: false, featured: false },
  { id: 'es_27', name: 'Mem0 Memory Layer', slug: 'mem0-memory-layer', source: 'clawhub', version: '1.8.0', description: 'Mem0 智能记忆层 Skill，为 AI 助手提供持久化、个性化的长期记忆能力。支持用户级/会话级/Agent 级多层记忆和自动遗忘策略。', capabilities: ['Long-Term Memory', 'Personalization', 'Memory Layers', 'Auto Forget', 'Embedding'], rating: 4.8, downloads: 21600, author: 'Mem0 AI', installed: false, featured: true, mcpDependencies: ['memory'] },
  { id: 'es_28', name: 'Qdrant Vector Search', slug: 'qdrant-vector-search', source: 'clawhub', version: '1.6.0', description: 'Qdrant 高性能向量数据库集成 Skill，支持过滤搜索、多向量、稀疏向量和 Payload 索引，适用于大规模 RAG 和语义搜索。', capabilities: ['Vector DB', 'Filtered Search', 'Multi-Vector', 'Sparse Vector', 'Payload Index'], rating: 4.6, downloads: 12400, author: 'Qdrant Community', installed: false, featured: false, mcpDependencies: ['memory'] },
  { id: 'es_29', name: 'Tavily AI Search', slug: 'tavily-ai-search', source: 'clawhub', version: '1.3.0', description: '专为 AI Agent 设计的搜索引擎 Skill，返回高质量的结构化搜索结果，自动去噪和排序，支持实时新闻和学术论文检索。', capabilities: ['AI Search', 'Structured Results', 'Real-Time News', 'Academic Papers', 'De-noising'], rating: 4.7, downloads: 18900, author: 'Tavily AI', installed: false, featured: true },
  { id: 'es_30', name: 'E2B Code Sandbox', slug: 'e2b-code-sandbox', source: 'clawhub', version: '1.5.2', description: 'E2B 云端沙箱代码执行 Skill，为 AI 助手提供安全的远程代码执行环境。支持 Python/JS/Bash，可安装任意依赖，自动清理。', capabilities: ['Cloud Sandbox', 'Code Execution', 'Dependency Install', 'File I/O', 'Timeout Control'], rating: 4.8, downloads: 15700, author: 'E2B Dev', installed: false, featured: true },
  { id: 'es_31', name: 'LiteLLM Gateway', slug: 'litellm-gateway', source: 'clawhub', version: '3.1.0', description: 'LiteLLM 统一模型代理 Skill，用 OpenAI 格式调用 100+ LLM（Azure、Anthropic、Gemini、Bedrock、Ollama…），内置负载均衡、重试和成本追踪。', capabilities: ['100+ LLMs', 'OpenAI Compatible', 'Load Balancing', 'Cost Tracking', 'Fallback'], rating: 4.7, downloads: 24500, author: 'BerriAI', installed: false, featured: false },
  { id: 'es_32', name: 'Instructor Structured', slug: 'instructor-structured', source: 'clawhub', version: '2.0.0', description: 'Instructor 结构化输出 Skill，利用 Pydantic 模型约束 LLM 输出为类型安全的结构化数据，支持重试、流式和 Partial 解析。', capabilities: ['Structured Output', 'Pydantic', 'Type Safety', 'Streaming', 'Retry Logic'], rating: 4.6, downloads: 13200, author: 'Jason Liu', installed: false, featured: false },
  { id: 'es_33', name: 'Aider Pair Programmer', slug: 'aider-pair-programmer', source: 'clawhub', version: '1.9.0', description: 'Aider AI 结对编程 Skill，在终端中与 AI 协作编写代码。智能感知 Git 仓库结构，自动生成 commit，支持多文件编辑和架构重构。', capabilities: ['Pair Programming', 'Git Aware', 'Multi-File Edit', 'Auto Commit', 'Refactoring'], rating: 4.8, downloads: 20800, author: 'Aider Team', installed: false, featured: true },
  { id: 'es_34', name: 'Unstructured ETL', slug: 'unstructured-etl', source: 'clawhub', version: '1.7.0', description: '非结构化数据 ETL Skill，自动解析 PDF/DOCX/PPTX/HTML/图片等文档为结构化 Chunk，支持 OCR、表格提取和版面分析，适配 RAG 管道。', capabilities: ['Document Parsing', 'PDF/DOCX/PPTX', 'OCR', 'Table Extraction', 'Layout Analysis'], rating: 4.5, downloads: 11600, author: 'Unstructured IO', installed: false, featured: false },
  { id: 'es_35', name: 'Smolagents Lightweight', slug: 'smolagents-lightweight', source: 'clawhub', version: '1.2.0', description: 'HuggingFace smolagents 轻量 Agent Skill，代码极简，支持 Code Agent 和 ToolCalling Agent 两种模式，内置 Hub 工具加载和沙箱执行。', capabilities: ['Lightweight Agent', 'Code Agent', 'ToolCalling', 'HuggingFace Hub', 'Sandbox'], rating: 4.5, downloads: 9800, author: 'HuggingFace', installed: false, featured: false },
  { id: 'es_36', name: 'DSPy Optimizer', slug: 'dspy-optimizer', source: 'clawhub', version: '2.5.0', description: 'Stanford DSPy 提示优化 Skill，用编程方式（而非手写 Prompt）构建 LLM 管道。自动编译和优化 Prompt/Few-Shot，显著提升下游任务性能。', capabilities: ['Prompt Optimization', 'Compiler', 'Few-Shot Auto', 'Pipeline Builder', 'Evaluation'], rating: 4.7, downloads: 17300, author: 'Stanford NLP', installed: false, featured: true },
  { id: 'es_37', name: 'Pydantic AI Agent', slug: 'pydantic-ai-agent', source: 'clawhub', version: '1.1.0', description: 'Pydantic AI 类型安全 Agent Skill，由 Pydantic 团队打造，利用 Python 类型系统构建可靠 Agent。内置依赖注入、结果验证和 Logfire 可观测性。', capabilities: ['Type-Safe Agent', 'Dependency Injection', 'Result Validation', 'Logfire', 'Streaming'], rating: 4.6, downloads: 8700, author: 'Pydantic Team', installed: false, featured: false },
  { id: 'es_38', name: 'OpenAI Swarm', slug: 'openai-swarm', source: 'clawhub', version: '0.2.0', description: 'OpenAI Swarm 轻量多 Agent 编排 Skill（教育/实验性质），通过 Handoff 机制实现 Agent 间任务转移，极简 API 设计，适合快速原型。', capabilities: ['Multi-Agent', 'Handoff', 'Lightweight', 'Experimental', 'OpenAI Native'], rating: 4.3, downloads: 15400, author: 'OpenAI', installed: false, featured: false },
  { id: 'es_39', name: 'AG2 (AutoGen v2)', slug: 'ag2-autogen-v2', source: 'clawhub', version: '0.6.0', description: 'AutoGen 的社区分支 AG2，提供增强的多 Agent 对话能力、改进的代码执行安全性和更灵活的 Agent 拓扑结构（非仅群聊）。', capabilities: ['Multi-Agent v2', 'Enhanced Safety', 'Flexible Topology', 'Swarm Mode', 'Cross-Language'], rating: 4.4, downloads: 7200, author: 'AG2 Community', installed: false, featured: false },
  { id: 'es_40', name: 'Agno Multimodal', slug: 'agno-multimodal', source: 'clawhub', version: '1.4.0', description: 'Agno（原 Phidata）多模态 Agent Skill，支持文本/图像/音频/视频输入，内置 Agent 团队协作、结构化输出和 30+ 预置工具集成。', capabilities: ['Multimodal', 'Agent Team', 'Structured Output', '30+ Tools', 'Reasoning'], rating: 4.6, downloads: 11300, author: 'Agno AI', installed: false, featured: false },
  { id: 'es_41', name: 'Julep Stateful Agent', slug: 'julep-stateful-agent', source: 'clawhub', version: '1.0.0', description: 'Julep 有状态 Agent 平台 Skill，提供持久化的 Agent 状态管理、多步任务工作流和内置集成，适用于需要长时间运行的复杂任务。', capabilities: ['Stateful Agent', 'Persistent State', 'Multi-Step Workflow', 'Built-in Integrations', 'Long-Running'], rating: 4.4, downloads: 6500, author: 'Julep AI', installed: false, featured: false },
  { id: 'es_42', name: 'Docling Parser', slug: 'docling-parser', source: 'clawhub', version: '2.1.0', description: 'IBM Docling 文档解析 Skill，高精度解析 PDF/DOCX 为结构化 JSON/Markdown，支持表格、公式、图表识别，与 LlamaIndex/LangChain 深度集成。', capabilities: ['Document AI', 'PDF Parsing', 'Table Recognition', 'Formula OCR', 'Chart Extract'], rating: 4.7, downloads: 13900, author: 'IBM Research', installed: false, featured: true },
  { id: 'es_43', name: 'Qwen Agent Toolkit', slug: 'qwen-agent-toolkit', source: 'clawhub', version: '1.3.0', description: '通义千问 Agent 工具集 Skill，基于 Qwen 系列模型构建 Agent 应用。内置 Code Interpreter、Function Calling 和 Browser Agent 能力。', capabilities: ['Qwen Models', 'Code Interpreter', 'Function Calling', 'Browser Agent', 'RAG'], rating: 4.5, downloads: 10600, author: 'Alibaba Cloud', installed: false, featured: false },
  { id: 'es_44', name: 'Langfuse Observability', slug: 'langfuse-observability', source: 'clawhub', version: '2.4.0', description: 'Langfuse 开源 LLM 可观测性 Skill，为 AI 助手提供 Trace/Span 追踪、Prompt 版本管理、成本分析和在线评估，兼容 LangChain/LlamaIndex。', capabilities: ['LLM Tracing', 'Prompt Management', 'Cost Analytics', 'Evaluation', 'Dashboard'], rating: 4.6, downloads: 14200, author: 'Langfuse Team', installed: false, featured: false, mcpDependencies: ['postgres'] },
  { id: 'es_45', name: 'Ragas Evaluator', slug: 'ragas-evaluator', source: 'clawhub', version: '1.2.0', description: 'RAGAS RAG 评估框架 Skill，自动评估 RAG 管道质量（Faithfulness/Answer Relevancy/Context Precision），生成可视化评估报告。', capabilities: ['RAG Evaluation', 'Faithfulness', 'Relevancy', 'Context Precision', 'Auto Report'], rating: 4.5, downloads: 8900, author: 'Explodinggradients', installed: false, featured: false },
  { id: 'es_46', name: 'MCP Inspector', slug: 'mcp-inspector', source: 'clawhub', version: '1.0.0', description: 'MCP Server 调试与检查 Skill，可视化测试 MCP 连接、浏览可用工具列表、模拟 Tool Call 并查看完整请求/响应日志，开发 MCP Server 必备。', capabilities: ['MCP Debug', 'Tool Browser', 'Request Inspector', 'Mock Calls', 'Connection Test'], rating: 4.4, downloads: 7800, author: 'Anthropic Community', installed: true, featured: false },
  { id: 'es_47', name: 'OpenTelemetry Agent', slug: 'opentelemetry-agent', source: 'clawhub', version: '1.1.0', description: 'OpenTelemetry LLM 链路追踪 Skill，自动采集 LLM 调用的 Trace/Metric/Log，兼容 Jaeger/Grafana/Datadog，帮助监控 Agent 运行全链路。', capabilities: ['OpenTelemetry', 'LLM Tracing', 'Metrics', 'Jaeger', 'Grafana'], rating: 4.3, downloads: 5900, author: 'OTel AI SIG', installed: false, featured: false },
  { id: 'es_48', name: 'ControlFlow Orchestrator', slug: 'controlflow-orchestrator', source: 'clawhub', version: '1.0.0', description: 'Prefect ControlFlow AI 工作流编排 Skill，将 AI Agent 任务视为结构化工作流。声明式定义 Task 依赖，自动编排执行顺序和错误重试。', capabilities: ['Workflow Orchestration', 'Task Dependencies', 'Declarative', 'Error Retry', 'Prefect'], rating: 4.4, downloads: 6100, author: 'Prefect Team', installed: false, featured: false },
];

// ── Ecosystem: MCP Servers ────────────────────────────
export interface McpServer {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'code' | 'data' | 'communication' | 'storage' | 'custom';
  tools: string[];
  installCommand: string;
  connected: boolean;
  featured: boolean;
  usageCount: number;
}

export const mcpServers: McpServer[] = [
  { id: 'mcp_01', name: 'GitHub', description: '仓库管理、PR 创建与合并、Issues 跟踪、代码搜索', icon: 'github', category: 'code', tools: ['create_pull_request', 'list_issues', 'search_code', 'get_file_contents', 'create_branch'], installCommand: 'npx @modelcontextprotocol/server-github', connected: true, featured: true, usageCount: 28410 },
  { id: 'mcp_02', name: 'PostgreSQL', description: '数据库查询、表结构检查、数据导出与分析', icon: 'database', category: 'data', tools: ['query', 'describe_table', 'list_tables', 'export_csv'], installCommand: 'npx @modelcontextprotocol/server-postgres', connected: false, featured: true, usageCount: 19230 },
  { id: 'mcp_03', name: 'Slack', description: '消息发送、频道管理、用户查询、搜索历史消息', icon: 'slack', category: 'communication', tools: ['send_message', 'list_channels', 'search_messages', 'get_user_info'], installCommand: 'npx @modelcontextprotocol/server-slack', connected: false, featured: true, usageCount: 15670 },
  { id: 'mcp_04', name: 'Filesystem', description: '文件读写、目录遍历、文件搜索与元数据查询', icon: 'folder', category: 'storage', tools: ['read_file', 'write_file', 'list_directory', 'search_files', 'get_file_info'], installCommand: 'npx @modelcontextprotocol/server-filesystem', connected: true, featured: true, usageCount: 32100 },
  { id: 'mcp_05', name: 'Google Drive', description: '文档/表格/幻灯片访问，文件搜索与下载', icon: 'cloud', category: 'storage', tools: ['search_files', 'get_document', 'get_spreadsheet', 'download_file'], installCommand: 'npx @modelcontextprotocol/server-gdrive', connected: false, featured: true, usageCount: 11240 },
  { id: 'mcp_06', name: 'Brave Search', description: '基于 Brave 搜索引擎的联网搜索，支持网页和新闻检索', icon: 'search', category: 'data', tools: ['web_search', 'news_search'], installCommand: 'npx @modelcontextprotocol/server-brave-search', connected: false, featured: false, usageCount: 8930 },
  { id: 'mcp_07', name: 'Memory', description: '长期记忆存储，支持知识图谱构建和语义检索', icon: 'brain', category: 'data', tools: ['create_memory', 'search_memory', 'list_memories', 'delete_memory'], installCommand: 'npx @modelcontextprotocol/server-memory', connected: true, featured: false, usageCount: 6540 },
  { id: 'mcp_08', name: 'Puppeteer', description: '浏览器自动化，网页截图、表单填写、数据抓取', icon: 'globe', category: 'code', tools: ['navigate', 'screenshot', 'click', 'fill', 'evaluate'], installCommand: 'npx @modelcontextprotocol/server-puppeteer', connected: false, featured: false, usageCount: 7210 },
  { id: 'mcp_09', name: 'Notion', description: '页面创建/编辑、数据库查询、Block 操作、搜索', icon: 'notion', category: 'data', tools: ['search', 'get_page', 'create_page', 'update_page', 'query_database', 'append_block'], installCommand: 'npx @modelcontextprotocol/server-notion', connected: false, featured: true, usageCount: 21340 },
  { id: 'mcp_10', name: 'Docker', description: '容器管理、镜像构建、日志查看、Compose 编排', icon: 'docker', category: 'code', tools: ['list_containers', 'run_container', 'build_image', 'view_logs', 'compose_up', 'compose_down'], installCommand: 'npx @modelcontextprotocol/server-docker', connected: false, featured: true, usageCount: 16890 },
  { id: 'mcp_11', name: 'Supabase', description: '数据库 CRUD、Auth 管理、Storage 文件操作、Edge Functions 调用', icon: 'database', category: 'data', tools: ['query_table', 'insert_row', 'update_row', 'manage_auth', 'upload_file', 'invoke_function'], installCommand: 'npx @supabase/mcp-server-supabase', connected: false, featured: true, usageCount: 14520 },
  { id: 'mcp_12', name: 'Linear', description: '项目管理、Issue 创建与更新、Sprint 规划、团队协作', icon: 'linear', category: 'communication', tools: ['create_issue', 'update_issue', 'list_projects', 'search_issues', 'manage_cycles'], installCommand: 'npx @linear/mcp-server', connected: false, featured: false, usageCount: 9870 },
  { id: 'mcp_13', name: 'Sentry', description: '错误监控、异常追踪、性能分析、Release 管理', icon: 'sentry', category: 'code', tools: ['list_issues', 'get_issue_details', 'resolve_issue', 'search_events', 'get_performance'], installCommand: 'npx @sentry/mcp-server', connected: false, featured: false, usageCount: 8430 },
  { id: 'mcp_14', name: 'Stripe', description: '支付管理、订阅处理、发票生成、客户数据查询', icon: 'stripe', category: 'data', tools: ['create_payment', 'list_subscriptions', 'get_customer', 'create_invoice', 'refund_payment'], installCommand: 'npx @stripe/mcp-server', connected: false, featured: false, usageCount: 7650 },
  { id: 'mcp_15', name: 'Cloudflare', description: 'Workers 部署、KV 存储、DNS 管理、R2 对象存储', icon: 'cloud', category: 'storage', tools: ['deploy_worker', 'kv_get', 'kv_put', 'manage_dns', 'r2_upload', 'r2_list'], installCommand: 'npx @cloudflare/mcp-server', connected: false, featured: false, usageCount: 6120 },
  { id: 'mcp_16', name: 'Figma', description: '设计稿读取、组件查询、样式提取、Design Token 导出', icon: 'figma', category: 'code', tools: ['get_file', 'get_components', 'get_styles', 'export_assets', 'get_variables'], installCommand: 'npx @anthropic/mcp-server-figma', connected: false, featured: true, usageCount: 12780 },
  { id: 'mcp_17', name: 'Obsidian', description: '笔记搜索、文档读写、Graph 视图查询、标签管理', icon: 'brain', category: 'storage', tools: ['search_notes', 'read_note', 'write_note', 'get_backlinks', 'list_tags'], installCommand: 'npx @anthropic/mcp-server-obsidian', connected: false, featured: false, usageCount: 5430 },
  { id: 'mcp_18', name: 'Kubernetes', description: 'Pod/Service/Deployment 管理、日志查看、HPA 扩缩容', icon: 'k8s', category: 'code', tools: ['list_pods', 'get_logs', 'apply_manifest', 'scale_deployment', 'describe_resource', 'port_forward'], installCommand: 'npx @k8s/mcp-server-kubernetes', connected: false, featured: false, usageCount: 4890 },
  { id: 'mcp_19', name: 'Vercel', description: '项目部署、域名管理、环境变量配置、部署日志', icon: 'cloud', category: 'code', tools: ['create_deployment', 'list_projects', 'get_domains', 'set_env_var', 'get_deployment_logs'], installCommand: 'npx @vercel/mcp-server', connected: false, featured: false, usageCount: 5670 },
  { id: 'mcp_20', name: 'AWS', description: 'S3/Lambda/DynamoDB/CloudWatch 等 AWS 服务管理', icon: 'cloud', category: 'storage', tools: ['s3_list', 's3_get', 'lambda_invoke', 'dynamodb_query', 'cloudwatch_logs'], installCommand: 'npx @aws/mcp-server', connected: false, featured: false, usageCount: 7340 },
];

// ── Ecosystem: EvoMap Genomes ─────────────────────────
export interface EvomapGenome {
  id: string;
  name: string;
  version: string;
  genomeUri: string;
  taskType: string;
  capabilities: { name: string; successRate: number }[];
  strategies: { phase: string; pattern: string }[];
  pitfalls: { description: string; severity: 'low' | 'medium' | 'high' }[];
  evolutionStrategy: 'balanced' | 'innovate' | 'harden' | 'repair-only';
  parentGenomeId: string | null;
  generation: number;
  inheritedByCount: number;
  isPublished: boolean;
  createdAt: string;
}

export const evomapGenomes: EvomapGenome[] = [
  {
    id: 'gep_001', name: 'Web 全栈协作基因组', version: '2.1.0',
    genomeUri: 'gep://evomap.ai/genomes/fullstack-collab-v2',
    taskType: 'Web 全栈开发',
    capabilities: [
      { name: '前后端分离架构设计', successRate: 96.2 },
      { name: 'React + Node.js 协作模式', successRate: 94.8 },
      { name: 'Docker 部署流水线', successRate: 91.3 },
    ],
    strategies: [
      { phase: 'planning', pattern: 'Planner 先输出 API 接口契约，Executor 前后端并行开发' },
      { phase: 'execution', pattern: '先完成 API Mock → 前后端对接 → 集成测试' },
      { phase: 'review', pattern: 'Critic 使用自动化测试覆盖率作为评审依据' },
    ],
    pitfalls: [
      { description: '跨域问题在开发环境和生产环境表现不一致', severity: 'medium' },
      { description: 'WebSocket 连接在 Nginx 反向代理后需要额外配置 Upgrade 头', severity: 'high' },
    ],
    evolutionStrategy: 'balanced', parentGenomeId: null, generation: 5,
    inheritedByCount: 142, isPublished: true, createdAt: '2026-02-15',
  },
  {
    id: 'gep_002', name: '智能合约审计基因组', version: '1.4.0',
    genomeUri: 'gep://evomap.ai/genomes/contract-audit-v1',
    taskType: '智能合约安全审计',
    capabilities: [
      { name: 'Solidity 重入攻击检测', successRate: 98.1 },
      { name: 'Gas 优化建议生成', successRate: 93.5 },
      { name: '权限控制漏洞扫描', successRate: 95.7 },
    ],
    strategies: [
      { phase: 'planning', pattern: '按合约功能模块拆分审计任务，优先审计资金相关函数' },
      { phase: 'execution', pattern: '静态分析 → 动态模糊测试 → 人工复核关键路径' },
      { phase: 'review', pattern: '对照 OWASP Smart Contract Top 10 逐项验证' },
    ],
    pitfalls: [
      { description: 'delegatecall 与 storage layout 冲突导致代理合约升级失败', severity: 'high' },
      { description: 'block.timestamp 依赖可被矿工小幅操纵', severity: 'medium' },
    ],
    evolutionStrategy: 'harden', parentGenomeId: 'gep_001', generation: 3,
    inheritedByCount: 67, isPublished: true, createdAt: '2026-02-20',
  },
  {
    id: 'gep_003', name: '数据管道构建基因组', version: '1.2.0',
    genomeUri: 'gep://evomap.ai/genomes/data-pipeline-v1',
    taskType: '数据工程',
    capabilities: [
      { name: 'ETL 流程自动化', successRate: 92.4 },
      { name: 'Spark 分布式计算编排', successRate: 88.9 },
      { name: '数据质量检测与告警', successRate: 94.1 },
    ],
    strategies: [
      { phase: 'planning', pattern: '先梳理数据血缘关系，再设计管道拓扑' },
      { phase: 'execution', pattern: '小批量验证 → 全量回填 → 增量同步' },
      { phase: 'review', pattern: '验证数据一致性（源→目标行数校验 + 抽样比对）' },
    ],
    pitfalls: [
      { description: 'Schema evolution 导致下游消费者断裂，需提前做兼容性检查', severity: 'high' },
      { description: '时区处理不一致导致聚合统计偏差', severity: 'medium' },
      { description: 'Spark shuffle 过程中 OOM，需动态调整 partition 数量', severity: 'low' },
    ],
    evolutionStrategy: 'innovate', parentGenomeId: null, generation: 2,
    inheritedByCount: 38, isPublished: true, createdAt: '2026-02-25',
  },
  {
    id: 'gep_004', name: '计算机视觉基因组', version: '0.9.0',
    genomeUri: 'gep://evomap.ai/genomes/cv-tasks-v0',
    taskType: '计算机视觉',
    capabilities: [
      { name: 'YOLO 模型微调', successRate: 87.6 },
      { name: '数据增强策略选择', successRate: 90.2 },
    ],
    strategies: [
      { phase: 'planning', pattern: '评估数据集质量和标注一致性，确定增强策略' },
      { phase: 'execution', pattern: '基线模型 → 增量微调 → A/B 对比评估' },
    ],
    pitfalls: [
      { description: '训练集和验证集分布不一致导致过拟合', severity: 'high' },
    ],
    evolutionStrategy: 'repair-only', parentGenomeId: null, generation: 1,
    inheritedByCount: 15, isPublished: false, createdAt: '2026-02-28',
  },
  {
    id: 'gep_005', name: '多 Agent RAG 协作基因组', version: '1.1.0',
    genomeUri: 'gep://evomap.ai/genomes/multi-agent-rag-v1',
    taskType: '知识检索增强',
    capabilities: [
      { name: '多源知识融合检索', successRate: 93.8 },
      { name: 'Query 改写与分解', successRate: 91.2 },
      { name: '上下文窗口动态管理', successRate: 89.6 },
      { name: '幻觉检测与事实核查', successRate: 86.4 },
    ],
    strategies: [
      { phase: 'planning', pattern: 'Planner 分析 Query 复杂度，决定单跳/多跳检索策略' },
      { phase: 'execution', pattern: 'Retriever 并行检索 → Reranker 重排 → Synthesizer 生成答案' },
      { phase: 'review', pattern: 'Critic 对照原始文档验证事实准确性和引用完整性' },
    ],
    pitfalls: [
      { description: 'Chunk 切割位置不当导致上下文断裂，建议使用 Semantic Chunking', severity: 'high' },
      { description: '长文档多次检索时 Token 消耗激增，需设置动态截断策略', severity: 'medium' },
      { description: '多语言混合文档的 Embedding 质量下降', severity: 'low' },
    ],
    evolutionStrategy: 'innovate', parentGenomeId: 'gep_003', generation: 3,
    inheritedByCount: 89, isPublished: true, createdAt: '2026-02-22',
  },
  {
    id: 'gep_006', name: 'DevOps 自动化基因组', version: '1.0.0',
    genomeUri: 'gep://evomap.ai/genomes/devops-auto-v1',
    taskType: 'DevOps / CI/CD',
    capabilities: [
      { name: 'CI/CD Pipeline 自动生成', successRate: 91.7 },
      { name: 'K8s Manifest 编排', successRate: 88.3 },
      { name: '故障诊断与自愈', successRate: 85.1 },
    ],
    strategies: [
      { phase: 'planning', pattern: '分析项目技术栈和部署目标，选择最优 CI/CD 模板' },
      { phase: 'execution', pattern: 'Pipeline 生成 → Dry Run 验证 → 渐进式发布 (Canary/Blue-Green)' },
      { phase: 'review', pattern: '验证 rollback 机制可用性和监控告警覆盖率' },
    ],
    pitfalls: [
      { description: 'Secret 管理不当导致凭证泄露，务必使用 Sealed Secrets 或 Vault', severity: 'high' },
      { description: 'Helm chart values 嵌套过深导致 override 失效', severity: 'medium' },
    ],
    evolutionStrategy: 'balanced', parentGenomeId: null, generation: 1,
    inheritedByCount: 23, isPublished: true, createdAt: '2026-02-26',
  },
];

// ── Ecosystem: Agent Frameworks (GitHub Trending) ─────
export interface AgentFramework {
  id: string;
  name: string;
  description: string;
  githubUrl: string;
  stars: number;
  forks: number;
  language: string;
  tags: string[];
  logo: string;
  category: 'framework' | 'platform' | 'protocol' | 'toolkit';
  trending: boolean;
  weeklyGrowth: number;
  license: string;
  lastUpdated: string;
  highlights: string[];
}

export const agentFrameworks: AgentFramework[] = [
  {
    id: 'af_01', name: 'LangChain', description: '最流行的 LLM 应用开发框架，提供 Chain/Agent/Tool/Memory 抽象，支持 100+ 模型和数据源集成。LangGraph 子项目专注于有状态多步骤工作流。',
    githubUrl: 'github.com/langchain-ai/langchain', stars: 98200, forks: 15800, language: 'Python', tags: ['LLM Framework', 'Agent', 'RAG', 'Tool Calling', 'LangGraph'],
    logo: 'langchain', category: 'framework', trending: true, weeklyGrowth: 2.3, license: 'MIT', lastUpdated: '2026-02-28',
    highlights: ['LangGraph 多 Agent 工作流', 'LangSmith 可观测性', '100+ 集成'],
  },
  {
    id: 'af_02', name: 'AutoGPT', description: '首个完全自主的 AI Agent 开源项目，能自主规划、执行和迭代复杂任务。最新版本引入 Forge 框架和 Benchmark 评测体系。',
    githubUrl: 'github.com/Significant-Gravitas/AutoGPT', stars: 172000, forks: 44600, language: 'Python', tags: ['Autonomous Agent', 'Self-Planning', 'Forge', 'Benchmark'],
    logo: 'autogpt', category: 'framework', trending: true, weeklyGrowth: 1.8, license: 'MIT', lastUpdated: '2026-02-27',
    highlights: ['完全自主运行', 'Forge Agent 构建框架', 'Benchmark 标准化评测'],
  },
  {
    id: 'af_03', name: 'CrewAI', description: '角色扮演多 Agent 协作框架，让多个 AI Agent 像团队一样协作。支持 Sequential/Hierarchical 流程、自定义工具和 Memory。',
    githubUrl: 'github.com/crewAIInc/crewAI', stars: 26400, forks: 3620, language: 'Python', tags: ['Multi-Agent', 'Role-Playing', 'Collaboration', 'Crew'],
    logo: 'crewai', category: 'framework', trending: true, weeklyGrowth: 4.1, license: 'MIT', lastUpdated: '2026-03-01',
    highlights: ['角色驱动协作', 'Sequential + Hierarchical 流程', '内置 Memory 系统'],
  },
  {
    id: 'af_04', name: 'Dify', description: '开源 LLM 应用开发平台，提供可视化工作流编排、RAG 管道、Agent 构建器和 API 服务部署，无需写代码即可构建 AI 应用。',
    githubUrl: 'github.com/langgenius/dify', stars: 62800, forks: 9340, language: 'TypeScript', tags: ['LLM Platform', 'Workflow', 'RAG', 'No-Code', 'API'],
    logo: 'dify', category: 'platform', trending: true, weeklyGrowth: 3.5, license: 'Apache-2.0', lastUpdated: '2026-03-01',
    highlights: ['可视化 Workflow/Chatflow', '内置 RAG 引擎', '一键 API 发布'],
  },
  {
    id: 'af_05', name: 'LlamaIndex', description: '数据框架 for LLM 应用，擅长构建 RAG 管道和 Agent 数据检索，支持 160+ 数据源连接和多种索引策略。',
    githubUrl: 'github.com/run-llama/llama_index', stars: 38900, forks: 5620, language: 'Python', tags: ['RAG', 'Data Framework', 'Indexing', 'Agent', 'Knowledge Base'],
    logo: 'llamaindex', category: 'framework', trending: true, weeklyGrowth: 2.1, license: 'MIT', lastUpdated: '2026-02-28',
    highlights: ['160+ 数据源连接器', '多种索引/检索策略', 'Workflow Agent 编排'],
  },
  {
    id: 'af_06', name: 'Semantic Kernel', description: 'Microsoft 的 AI 编排 SDK，支持 C#/Python/Java，提供 Plugin/Planner/Memory 架构，深度集成 Azure OpenAI 和 Microsoft 365。',
    githubUrl: 'github.com/microsoft/semantic-kernel', stars: 23100, forks: 3450, language: 'C#', tags: ['Microsoft', 'AI SDK', 'Plugin', 'Planner', 'Azure'],
    logo: 'semantic-kernel', category: 'framework', trending: false, weeklyGrowth: 1.4, license: 'MIT', lastUpdated: '2026-02-27',
    highlights: ['多语言 SDK (C#/Python/Java)', 'Plugin + Planner 架构', 'Azure 深度集成'],
  },
  {
    id: 'af_07', name: 'OpenHands (CodeAct)', description: '开源 AI 软件工程 Agent 平台，前身 OpenDevin，让 AI Agent 像人类开发者一样使用终端、代码编辑器和浏览器来完成软件开发任务。',
    githubUrl: 'github.com/All-Hands-AI/OpenHands', stars: 47200, forks: 5180, language: 'Python', tags: ['Coding Agent', 'SWE Agent', 'CodeAct', 'Terminal', 'Browser'],
    logo: 'openhands', category: 'platform', trending: true, weeklyGrowth: 3.8, license: 'MIT', lastUpdated: '2026-03-01',
    highlights: ['端到端软件工程', 'CodeAct 行动模式', 'SWE-Bench 顶级排名'],
  },
  {
    id: 'af_08', name: 'n8n', description: '可扩展的工作流自动化平台，支持 400+ 集成节点，AI Agent 节点可调用 LLM 完成复杂自动化任务，兼具低代码和高扩展性。',
    githubUrl: 'github.com/n8n-io/n8n', stars: 54300, forks: 8920, language: 'TypeScript', tags: ['Workflow Automation', 'Low-Code', 'Integration', 'AI Agent Node'],
    logo: 'n8n', category: 'platform', trending: true, weeklyGrowth: 2.7, license: 'Fair-Code', lastUpdated: '2026-03-01',
    highlights: ['400+ 集成节点', 'AI Agent 工作流', '自托管 + 云端'],
  },
  {
    id: 'af_09', name: 'Composio', description: 'AI Agent 工具集成平台，提供 250+ SaaS 工具的即插即用接入，自动处理认证和 API 映射，兼容 LangChain/CrewAI/AutoGen。',
    githubUrl: 'github.com/ComposioHQ/composio', stars: 16800, forks: 2340, language: 'Python', tags: ['Tool Integration', 'SaaS', 'OAuth', '250+ Tools'],
    logo: 'composio', category: 'toolkit', trending: true, weeklyGrowth: 5.2, license: 'Apache-2.0', lastUpdated: '2026-02-28',
    highlights: ['250+ SaaS 一键接入', '自动 OAuth 处理', '兼容主流 Agent 框架'],
  },
  {
    id: 'af_10', name: 'Google A2A Protocol', description: 'Google 发起的 Agent-to-Agent (A2A) 开放协议，定义了 Agent 之间互操作的标准（Agent Card、Task、Streaming），与 MCP 互补。',
    githubUrl: 'github.com/google/A2A', stars: 12600, forks: 1890, language: 'Python', tags: ['Protocol', 'Agent Interop', 'Agent Card', 'Google', 'Standard'],
    logo: 'a2a', category: 'protocol', trending: true, weeklyGrowth: 8.6, license: 'Apache-2.0', lastUpdated: '2026-02-28',
    highlights: ['Agent 互操作标准', 'Agent Card 发现机制', '与 MCP 互补协作'],
  },
  {
    id: 'af_11', name: 'AutoGen', description: 'Microsoft 多 Agent 对话框架，支持群组聊天、代码执行和工具调用。AutoGen Studio 提供可视化 Agent 编排界面。',
    githubUrl: 'github.com/microsoft/autogen', stars: 37400, forks: 5420, language: 'Python', tags: ['Multi-Agent', 'Group Chat', 'Microsoft', 'Code Execution'],
    logo: 'autogen', category: 'framework', trending: false, weeklyGrowth: 1.9, license: 'MIT', lastUpdated: '2026-02-27',
    highlights: ['群组聊天多 Agent', 'AutoGen Studio 可视化', '灵活的对话模式'],
  },
  {
    id: 'af_12', name: 'browser-use', description: '让 AI Agent 自主操控浏览器的轻量框架，支持视觉理解 + DOM 操作双模式，可与 LangChain 等框架集成。GitHub 增速最快项目之一。',
    githubUrl: 'github.com/browser-use/browser-use', stars: 54800, forks: 5960, language: 'Python', tags: ['Browser Automation', 'Web Agent', 'Visual Grounding', 'DOM'],
    logo: 'browser-use', category: 'toolkit', trending: true, weeklyGrowth: 6.4, license: 'MIT', lastUpdated: '2026-03-01',
    highlights: ['视觉 + DOM 双模式', '轻量级 API', 'GitHub 增速 Top 10'],
  },
  {
    id: 'af_13', name: 'Phidata (Agno)', description: '构建多模态 AI Agent 的轻量框架，支持 Function Calling、结构化输出、RAG 和 Agent 团队协作。最新更名为 Agno。',
    githubUrl: 'github.com/phidatahq/phidata', stars: 19200, forks: 2780, language: 'Python', tags: ['Agent Framework', 'Function Calling', 'Multimodal', 'Team'],
    logo: 'phidata', category: 'framework', trending: false, weeklyGrowth: 2.8, license: 'MPL-2.0', lastUpdated: '2026-02-26',
    highlights: ['多模态 Agent', 'Agent 团队协作', '结构化输出'],
  },
  {
    id: 'af_14', name: 'Mastra', description: 'TypeScript-first 的 AI Agent 框架，专为 JS/TS 开发者设计。提供 Agent、Workflow、RAG、Integration 和 Eval 全套工具链。',
    githubUrl: 'github.com/mastra-ai/mastra', stars: 9800, forks: 1230, language: 'TypeScript', tags: ['TypeScript', 'Agent', 'Workflow', 'RAG', 'Eval'],
    logo: 'mastra', category: 'framework', trending: true, weeklyGrowth: 7.3, license: 'Apache-2.0', lastUpdated: '2026-03-01',
    highlights: ['TypeScript 原生', '内置 Eval 评测', '开箱即用 RAG'],
  },
  {
    id: 'af_15', name: 'Haystack', description: 'deepset 开源的 LLM 编排框架，专注于 RAG 和搜索管道构建。Pipeline 架构清晰，组件可灵活组合，企业级生产就绪。',
    githubUrl: 'github.com/deepset-ai/haystack', stars: 18600, forks: 2040, language: 'Python', tags: ['RAG', 'Search', 'Pipeline', 'Enterprise', 'Production'],
    logo: 'haystack', category: 'framework', trending: false, weeklyGrowth: 1.6, license: 'Apache-2.0', lastUpdated: '2026-02-27',
    highlights: ['Pipeline 架构', '企业级 RAG', 'deepset Cloud 托管'],
  },
  {
    id: 'af_16', name: 'Camel-AI', description: '多 Agent 角色扮演通信框架，研究导向，支持 Agent 社会模拟、任务解决和数据生成。提供 OmniAgent 和 Workforce 等高级特性。',
    githubUrl: 'github.com/camel-ai/camel', stars: 7200, forks: 890, language: 'Python', tags: ['Multi-Agent', 'Role-Playing', 'Research', 'Social Simulation'],
    logo: 'camel', category: 'framework', trending: false, weeklyGrowth: 3.1, license: 'Apache-2.0', lastUpdated: '2026-02-25',
    highlights: ['Agent 社会模拟', '研究导向设计', 'OmniAgent 架构'],
  },
];
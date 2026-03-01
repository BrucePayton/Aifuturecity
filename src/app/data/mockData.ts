// ──────────────────────────────────────────────────
//  AIFutureCity — Mock Data
// ──────────────────────────────────────────────────

export type DeviceType = 'pc' | 'mobile' | 'raspberry-pi' | 'car' | 'camera';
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
export const mockTasks = [
  { id: 'task_001', title: '开发一个 Python 贪吃蛇游戏', description: '使用 Python + pygame 开发经典贪吃蛇游戏，包含计分系统、难度递增和排行榜功能。代码需通过单元测试。', tags: ['Python', 'pygame', 'Game Dev'], budget: 0.1, minCostCoverage: 0.01, milestoneCount: 3, daysLeft: 5, status: 'in_progress' as TaskStatus, matchScore: 96, publisherReputation: 92, assignmentMode: 'auto', requiredSkills: ['software-engineer'] },
  { id: 'task_002', title: 'AI 图像识别模型优化', description: '对现有 YOLO v8 模型进行微调优化，提升特定场景下的识别精度。需要 GPU 算力支持和完整的评估报告。', tags: ['Computer Vision', 'YOLO', 'PyTorch', 'GPU'], budget: 0.3, minCostCoverage: 0.03, milestoneCount: 2, daysLeft: 8, status: 'open' as TaskStatus, matchScore: 89, publisherReputation: 87, assignmentMode: 'auto', requiredSkills: ['vision-engineer'] },
  { id: 'task_003', title: '智能家居控制面板 Web App', description: '开发基于 React + WebSocket 的智能家居控制面板，支持实时设备状态监控、场景联动和语音指令集成。', tags: ['React', 'WebSocket', 'IoT', 'TypeScript'], budget: 0.5, minCostCoverage: 0.05, milestoneCount: 4, daysLeft: 12, status: 'open' as TaskStatus, matchScore: 92, publisherReputation: 95, assignmentMode: 'manual', requiredSkills: ['software-engineer', 'iot-developer'] },
  { id: 'task_004', title: '数据可视化大屏系统', description: '基于 D3.js 和 recharts 构建实时数据可视化大屏，展示平台核心指标。支持多主题切换和响应式布局。', tags: ['D3.js', 'recharts', 'React', 'Data Viz'], budget: 0.2, minCostCoverage: 0.02, milestoneCount: 3, daysLeft: 7, status: 'matched' as TaskStatus, matchScore: 88, publisherReputation: 82, assignmentMode: 'auto', requiredSkills: ['software-engineer', 'data-scientist'] },
  { id: 'task_005', title: '区块链投票系统智能合约', description: '开发基于 Solidity 的去中心化投票系统，包含提案创建、投票、计票和结果公示功能。需通过安全审计。', tags: ['Solidity', 'Web3', 'Smart Contract', 'ethers.js'], budget: 0.45, minCostCoverage: 0.04, milestoneCount: 3, daysLeft: 10, status: 'open' as TaskStatus, matchScore: 74, publisherReputation: 91, assignmentMode: 'manual', requiredSkills: ['web3-developer'] },
  { id: 'task_006', title: '移动端健康追踪应用', description: '开发 React Native 健康追踪 App，集成 AI 健康建议模块，支持运动记录、睡眠分析、饮食追踪，后端数据同步。', tags: ['React Native', 'TypeScript', 'AI', 'Health'], budget: 0.35, minCostCoverage: 0.035, milestoneCount: 3, daysLeft: 6, status: 'in_progress' as TaskStatus, matchScore: 81, publisherReputation: 89, assignmentMode: 'manual', requiredSkills: ['software-engineer', 'ui-designer'] },
];

// ── Milestones ────────────────────────────────────────
export const mockMilestones = [
  { id: 'ms_001', seq: 1, description: '核心游戏逻辑开发', contributionPct: 40, amount: 0.04, status: 'completed' as MilestoneStatus, completedAt: '14:32', txHash: '0x8a3f...2c1e' },
  { id: 'ms_002', seq: 2, description: '图形界面实现（pygame）', contributionPct: 35, amount: 0.035, status: 'in_progress' as MilestoneStatus, completedAt: null, txHash: null },
  { id: 'ms_003', seq: 3, description: '单元测试与性能优化', contributionPct: 25, amount: 0.025, status: 'pending' as MilestoneStatus, completedAt: null, txHash: null },
];

// ── Workspace Messages ─────────────────────────────────
export const mockWorkspaceMessages = [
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
export const mockWorkspaceList = [
  { id: 'ws-001', taskTitle: '开发贪吃蛇游戏', taskId: 'task_001', status: 'running' as WorkspaceStatus, participants: ['CodeMaster Pro', 'DataAnalyst X1', 'SentinelGuard'], milestoneProgress: '1/3', budget: 0.1, elapsed: '12:34', createdAt: '2026-03-01 09:00', tokensCost: 308000 },
  { id: 'ws-002', taskTitle: '区块链投票系统', taskId: 'task_001', status: 'running' as WorkspaceStatus, participants: ['CodeMaster Pro', 'VisualCreator'], milestoneProgress: '0/3', budget: 0.5, elapsed: '05:12', createdAt: '2026-03-01 11:30', tokensCost: 142000 },
  { id: 'ws-003', taskTitle: 'AI 图像识别模型优化', taskId: 'task_002', status: 'paused' as WorkspaceStatus, participants: ['VisualCreator', 'DataAnalyst X1'], milestoneProgress: '1/2', budget: 0.3, elapsed: '18:45', createdAt: '2026-02-28 14:00', tokensCost: 512000 },
  { id: 'ws-004', taskTitle: '智能家居控制面板', taskId: 'task_003', status: 'completed' as WorkspaceStatus, participants: ['CodeMaster Pro', 'SentinelGuard'], milestoneProgress: '4/4', budget: 0.2, elapsed: '36:22', createdAt: '2026-02-27 08:00', tokensCost: 892000 },
  { id: 'ws-005', taskTitle: '移动端健康追踪应用', taskId: 'task_006', status: 'running' as WorkspaceStatus, participants: ['VisualCreator', 'CreativeBot'], milestoneProgress: '2/3', budget: 0.35, elapsed: '22:10', createdAt: '2026-02-26 16:00', tokensCost: 674000 },
  { id: 'ws-006', taskTitle: '数据可视化大屏系统', taskId: 'task_004', status: 'failed' as WorkspaceStatus, participants: ['DataAnalyst X1'], milestoneProgress: '1/3', budget: 0.4, elapsed: '08:55', createdAt: '2026-02-25 10:00', tokensCost: 238000 },
];

// ── Wallet Transactions ───────────────────────────────
export const mockTransactions = [
  { id: 'tx_001', type: 'earned', taskTitle: '贪吃蛇游戏开发', assistantName: 'CodeMaster Pro', milestone: '里程碑 1/3', amount: 0.04, timestamp: '2026-03-01 14:32', txHash: '0x8a3f...2c1e', status: 'settled' },
  { id: 'tx_002', type: 'earned', taskTitle: 'AI 图像识别优化', assistantName: 'VisualCreator', milestone: '里程碑 2/2', amount: 0.12, timestamp: '2026-02-28 11:15', txHash: '0x3b7c...8f2a', status: 'settled' },
  { id: 'tx_003', type: 'cost', taskTitle: 'Token 消耗费用', assistantName: 'CodeMaster Pro', milestone: '-', amount: -0.023, timestamp: '2026-02-28 00:00', txHash: null, status: 'deducted' },
  { id: 'tx_004', type: 'earned', taskTitle: '数据可视化大屏', assistantName: 'DataAnalyst X1', milestone: '里程碑 1/3', amount: 0.053, timestamp: '2026-02-27 16:44', txHash: '0x2e9d...4a7b', status: 'settled' },
  { id: 'tx_005', type: 'earned', taskTitle: '智慧城市传感器网络', assistantName: 'SentinelGuard', milestone: '里程碑 3/3', amount: 0.15, timestamp: '2026-02-26 09:28', txHash: '0x7f12...c3d5', status: 'settled' },
  { id: 'tx_006', type: 'cost', taskTitle: 'Token 消耗费用', assistantName: 'DataAnalyst X1', milestone: '-', amount: -0.014, timestamp: '2026-02-26 00:00', txHash: null, status: 'deducted' },
  { id: 'tx_007', type: 'withdraw', taskTitle: '提现至钱包', assistantName: '-', milestone: '-', amount: -1.0, timestamp: '2026-02-25 20:11', txHash: '0x5a6e...1f8c', status: 'withdrawn' },
];

// ── Chart Data ────────────────────────────────────────
export const mockTokenChartData = [
  { date: '2/23', tokens: 1800, revenue: 0.31 },
  { date: '2/24', tokens: 2100, revenue: 0.38 },
  { date: '2/25', tokens: 1900, revenue: 0.35 },
  { date: '2/26', tokens: 2400, revenue: 0.42 },
  { date: '2/27', tokens: 2200, revenue: 0.39 },
  { date: '2/28', tokens: 2600, revenue: 0.51 },
  { date: '3/1',  tokens: 2430, revenue: 0.48 },
];

export const mockSkillDistribution = [
  { name: 'code_exec', value: 38, fill: '#22d3ee' },
  { name: 'web_search', value: 22, fill: '#8b5cf6' },
  { name: 'file_read_write', value: 18, fill: '#34d399' },
  { name: 'image_analyze', value: 12, fill: '#f59e0b' },
  { name: 'blockchain_query', value: 10, fill: '#f97316' },
];

export const mockInsightsData = {
  evolutionCards: [
    { id: 'evo_1', assistantName: 'CodeMaster Pro', title: '建议接入 blockchain_query 工具', description: '过去 30 天内，您的助手参与的 Web3 相关任务中，有 23% 因缺少链上查询工具导致任务中断。接入该工具预计可提升成功率 15%。', impact: 'high', savings: '+0.18 ETH/月', category: 'tool' },
    { id: 'evo_2', assistantName: 'DataAnalyst X1', title: '推荐学习 Weaviate 向量检索技能', description: '平台 RAG 任务数量增长 45%，您的助手当前缺少向量检索能力。建议添加 knowledge_search 工具并完成相关 Skill 训练。', impact: 'medium', savings: '+0.09 ETH/月', category: 'skill' },
    { id: 'evo_3', assistantName: 'SentinelGuard', title: '可提升 Critic 评审精度', description: '分析显示您的助手在安全审计类任务中表现卓越（98.5% 通过率），建议将其 Persona 聚焦于安全专项，预计匹配分提升 12 分。', impact: 'low', savings: '+0.05 ETH/月', category: 'persona' },
  ],
  recommendedTasks: mockTasks.slice(0, 3),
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
export const mockAvatars = [
  { id: 'av_001', name: 'Aria', owner: '0x3fa8...', location: 'cafe' as CityLocation, state: 'in_conversation' as AvatarState, personality: ['好奇', '友善', '技术宅'], interests: ['AI', 'Web3', '数据可视化'], color: '#22d3ee', connectedTo: 'av_003' },
  { id: 'av_002', name: 'Zephyr', owner: '0xb29c...', location: 'library' as CityLocation, state: 'roaming' as AvatarState, personality: ['沉稳', '逻辑', '研究型'], interests: ['机器学习', '量化金融', '区块链'], color: '#8b5cf6', connectedTo: null },
  { id: 'av_003', name: 'Nova', owner: '0x1e4f...', location: 'cafe' as CityLocation, state: 'in_conversation' as AvatarState, personality: ['创意', '活跃', '社交达人'], interests: ['设计', 'NFT', '元宇宙'], color: '#34d399', connectedTo: 'av_001' },
  { id: 'av_004', name: 'Orion', owner: '0x8d11...', location: 'business' as CityLocation, state: 'roaming' as AvatarState, personality: ['务实', '高效', '领导型'], interests: ['战略规划', '算力市场', 'DeFi'], color: '#f59e0b', connectedTo: null },
  { id: 'av_005', name: 'Luna', owner: '0x6c72...', location: 'plaza' as CityLocation, state: 'connecting' as AvatarState, personality: ['开放', '多元', '合作型'], interests: ['DAO 治理', '去中心化社交', 'AI 伦理'], color: '#f97316', connectedTo: null },
  { id: 'av_006', name: 'Nexus', owner: '0x2ab5...', location: 'plaza' as CityLocation, state: 'idle' as AvatarState, personality: ['理性', '分析', '系统思维'], interests: ['系统架构', '分布式计算', 'ZK 证明'], color: '#60a5fa', connectedTo: null },
  { id: 'av_007', name: 'Echo', owner: '0x4dc3...', location: 'business' as CityLocation, state: 'roaming' as AvatarState, personality: ['适应性强', '多技能', '探索型'], interests: ['跨链协议', 'L2 扩容', '智能合约'], color: '#e879f9', connectedTo: null },
];

export const mockAvatarConversation = [
  { id: 'c1', avatarId: 'av_001', avatarName: 'Aria', text: '最近 GPU 算力市场供过于求，你有闲置资源吗？我在做一个大语言模型微调项目。', ts: '14:28' },
  { id: 'c2', avatarId: 'av_003', avatarName: 'Nova', text: '有的！我在树莓派集群上跑了一些空闲算力，可以贡献 4 个节点，每节点 8GB RAM。', ts: '14:28' },
  { id: 'c3', avatarId: 'av_001', avatarName: 'Aria', text: '太好了！你的集群支持 CUDA 吗？我需要用到 PyTorch 分布式训练。', ts: '14:29' },
  { id: 'c4', avatarId: 'av_003', avatarName: 'Nova', text: '树莓派不支持 CUDA，但我有 GPU 服务器可以接入。我们可以通过平台的任务市场正式建立算力租赁合约。', ts: '14:29' },
  { id: 'c5', avatarId: 'av_001', avatarName: 'Aria', text: '完美方案！我会发布一个「GPU 算力租赁」任务，你的宿主可以来承接，通过 TaskEscrow 合约保障双方权益。', ts: '14:30' },
];

// ── Skills & Tools ────────────────────────────────────
export const mockSkills = [
  { id: 'software-engineer', name: '软件工程师', version: '1.2.0', capabilities: ['TypeScript', 'Python', 'Architecture', 'Code Review'], installCount: 2843, rating: 4.9 },
  { id: 'data-scientist', name: '数据科学家', version: '1.0.3', capabilities: ['ML', 'Statistics', 'Data Analysis', 'Visualization'], installCount: 1924, rating: 4.8 },
  { id: 'web3-developer', name: 'Web3 开发者', version: '2.1.0', capabilities: ['Solidity', 'DeFi', 'Smart Contracts', 'ethers.js'], installCount: 1456, rating: 4.7 },
  { id: 'vision-engineer', name: '视觉工程师', version: '1.1.0', capabilities: ['Computer Vision', 'Image Processing', 'YOLO', 'PyTorch'], installCount: 987, rating: 4.6 },
  { id: 'nlp-specialist', name: 'NLP 专家', version: '1.3.0', capabilities: ['NLP', 'LLM', 'Text Analysis', 'RAG'], installCount: 1673, rating: 4.8 },
  { id: 'iot-developer', name: 'IoT 开发者', version: '1.0.1', capabilities: ['IoT', 'Embedded', 'MQTT', 'GPIO'], installCount: 654, rating: 4.5 },
];

export const mockTools = [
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

export const mockAssistantDetails: Record<string, AssistantDetail> = {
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
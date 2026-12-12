import type { Workspace, Message, Snapshot } from './core.ts'

export const itinerary = [
  { day: '第一天', area: '东山漫步', stops: '清水寺 → 二年坂 → 祇园', detail: '清晨从清水寺出发，沿二年坂慢慢逛陶器店。午餐后在町家咖啡馆休息，傍晚沿白川散步。' },
  { day: '第二天', area: '岚山寻春', stops: '竹林小径 → 天龙寺 → 渡月桥', detail: '早点去竹林小径，在天龙寺的庭园坐一会儿。下午走到渡月桥，沿桂川找一间能看见河面的茶屋。' },
  { day: '第三天', area: '哲学之道', stops: '银阁寺 → 哲学之道 → 南禅寺', detail: '从银阁寺向南，沿水渠赏樱。中途进书店或杂货店歇脚，下午游览南禅寺，再回市区。' },
]
export const tripId = 'kyoto'
const titles = ['京都春日旅行计划', '本周工作周报', '个人网站改版', '读书笔记整理', '家庭咖啡角改造']
const samples = [
  ['帮我规划一次京都三日游，想看樱花、逛小店，节奏轻松一点。', '我把三天安排在三个不同的片区，每天留出一个下午，慢慢散步、喝咖啡。'],
  ['帮我整理本周进展。', '先按已完成、待确认和下周计划分类。还需要你确认一项数据。'],
  ['作品集怎么排版？', '首页用一张横向作品图开场，接下来展示三个项目，每个项目说明一个设计选择。'],
  ['怎么整理这周的阅读笔记？', '每章保留一个问题、一段摘录和一个实践计划。'],
  ['家里的咖啡角只有一米宽。', '可以按取豆、研磨、冲煮的顺序从左向右布置，杯子放上层。'],
]

export function demoWorkspace(): Workspace {
  const time = new Date()
  time.setHours(10, 24, 0, 0)
  const chat = titles.map((title, i) => ({ title, conversation_id: i ? 'chat-' + i : tripId }))
  const histories = new Map<string, Message[]>(chat.map(({ conversation_id }, i) => [
    conversation_id, samples[i].map((content, j) => ({
      seq_no: j + 1, sender_role: j ? 'assistant' : 'user', content, created_at: time.getTime() / 1000 + j * 60,
    })),
  ]))
  const data: Snapshot = {
    chat,
    runs: [
      { run_id: 'spring', objective: '查询京都樱花花期', target_node_id: 'MacBook', target_slot_id: 'research', observed_state: 'running' },
      { run_id: 'weekly', objective: '整理本周工作周报', target_node_id: 'Studio', target_slot_id: 'writer', observed_state: 'running' },
      { run_id: 'notes', objective: '归档读书笔记', target_node_id: 'Studio', target_slot_id: 'writer', observed_state: 'succeeded', receipt_summary: '已完成 5 篇笔记的归类和摘要。' },
    ],
    actions: [{
      id: 'edit', title: '更新旅行偏好', kind: 'memory_conflict', content: '旅行时喜欢城市漫步',
      proposed_text: '喜欢城市漫步和独立小店，每天只去一个片区。', current_version: 2,
    }],
    memories: [
      { memory_id: '旅行偏好', content: '旅行时喜欢城市漫步', version: 2, scope: 'global' },
      { memory_id: '饮食偏好', content: '喜欢手冲咖啡和日式甜点', version: 1, scope: 'global' },
      { memory_id: '工作习惯', content: '每周五整理工作周报', version: 3, scope: 'global' },
    ],
  }
  return {
    demo: true,
    hello: { workspace_id: '演示空间', node_id: 'Demo', role_mode: 'supervisor_and_executor', protocol_generation: 2, min_app_version: '0.2.0' },
    async read() { return structuredClone(data) },
    async history(id) { return histories.get(id)?.slice() ?? [] },
    async send(id, text, key) {
      const history = histories.get(id) ?? []
      if (history.some(m => m.source_msg_id === key)) return
      if (!histories.has(id)) data.chat.unshift({ conversation_id: id, title: text.slice(0, 32) })
      const created_at = Date.now() / 1000
      const reply = text === '/help' ? '试试 /runs 查看演示任务，或 /memories 查看演示记忆。' :
        text === '/runs' ? data.runs.map(r => r.objective).join('\n') :
        text === '/memories' ? data.memories.map(m => m.content).join('\n') :
        '这是本地演示，消息只在本页可见。点击「演示空间」连接 Tarla 核心，即可开始真实对话。'
      history.push({ seq_no: history.length + 1, sender_role: 'user', content: text, created_at, source_msg_id: key },
        { seq_no: history.length + 2, sender_role: 'assistant', content: reply, created_at })
      histories.set(id, history)
    },
    async resolve(action, decision) {
      if (decision === 'approved') {
        const m = data.memories.find(m => m.memory_id === '旅行偏好')
        if (m && m.version !== action.current_version) throw new Error('版本已变化，请重新查看')
        if (m) { m.content = action.proposed_text!; m.version++ }
      }
      data.actions = data.actions.filter(a => a.id !== action.id)
    },
    async save(memory) {
      const current = data.memories.find(m => m.memory_id === memory.memory_id)
      if (current && current.version !== memory.version) throw new Error('名称已存在，请编辑现有记忆')
      if (current) Object.assign(current, memory, { version: memory.version + 1 })
      else data.memories.unshift({ ...memory, version: 1 })
      const action = data.actions[0]
      if (action && memory.memory_id === '旅行偏好') {
        action.content = memory.content
        action.current_version = memory.version + 1
      }
      return 'applied'
    },
  }
}

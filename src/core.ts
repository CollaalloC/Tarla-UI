export interface Hello {
  workspace_id: string
  node_id: string
  role_mode: string
  protocol_generation: number
  min_app_version: string
}

export interface Conversation { conversation_id: string; title: string | null }
export interface Message {
  seq_no: number
  sender_role: string
  content: string
  created_at: number
  source_msg_id?: string
}
export interface Run {
  run_id: string
  objective: string
  target_node_id: string
  target_slot_id: string
  observed_state: string
  receipt_summary?: string | null
}
export interface Memory { memory_id: string; content: string; scope: string; version: number }
export interface Action {
  id: string
  kind: 'memory_conflict' | 'approval' | 'terminal_input' | 'auth_expired'
  title: string
  content?: string
  proposed_text?: string
  current_version?: number
  node_id?: string
  run_id?: string
  slot_id?: string
  risk_reason?: string
}
export interface Snapshot {
  chat: Conversation[]
  runs: Run[]
  actions: Action[]
  memories: Memory[]
}
export type Decision = 'approved' | 'rejected'
export interface Workspace {
  hello: Hello
  demo: boolean
  read: () => Promise<Snapshot>
  history: (id: string) => Promise<Message[]>
  send: (id: string, text: string, key: string) => Promise<void>
  resolve: (action: Action, decision: Decision) => Promise<void>
  save: (memory: Memory) => Promise<'applied' | 'conflict'>
}

export function errorText(reason: unknown) {
  return reason instanceof Error ? reason.message : '请求失败，请重试'
}

// randomUUID is unavailable on a plain HTTP LAN demo. Live sessions require HTTPS or loopback.
export function identifier() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('')
}

export function segment(id: string) {
  if (!id || id === '.' || id === '..') throw new Error('无效的资源标识')
  return encodeURIComponent(id)
}

export function checkHello(hello: Hello) {
  if (!hello.workspace_id || !hello.node_id || hello.protocol_generation !== 2 ||
      !/^0\.[01]\.\d+$|^0\.2\.0$/.test(hello.min_app_version)) {
    throw new Error('此核心与 Tarla UI 0.2.0 不兼容，请核对协议和版本')
  }
}

export async function connect(token: string): Promise<Workspace> {
  if (!globalThis.isSecureContext) throw new Error('请通过本机地址或受信任的 HTTPS 连接')
  if (!token.trim()) throw new Error('请输入工作空间令牌')
  let workspace = ''
  async function request<T>(path: string, body?: unknown): Promise<T> {
    const response = await fetch('/v1/' + path, {
      method: body ? 'POST' : 'GET',
      cache: 'no-store', credentials: 'omit', redirect: 'error', mode: 'same-origin',
      signal: AbortSignal.timeout(body ? 180000 : 15000),
      headers: {
        Authorization: 'Bearer ' + token.trim(),
        ...(workspace && { 'X-Tarla-Workspace': workspace }),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    if (response.status === 401) throw new Error('令牌无效，请重新连接工作空间')
    if (response.status === 409) throw new Error('工作空间或版本已变化，请刷新后核对')
    if (!response.ok) throw new Error('核心请求失败（' + response.status + '），请检查服务和权限')
    if (!response.headers.get('Content-Type')?.includes('application/json')) {
      throw new Error('没有找到 Tarla API，请检查 /v1/ 的同源代理')
    }
    return response.json()
  }

  const hello = await request<Hello>('hello')
  checkHello(hello)
  workspace = hello.workspace_id
  const messages = (id: string) => 'conversations/' + segment(id) + '/messages'
  return {
    hello, demo: false,
    async read() {
      const [chat, runs, actions, memories] = await Promise.all([
        request<Conversation[]>('conversations'), request<Run[]>('runs'),
        request<Action[]>('actions'), request<Memory[]>('memories'),
      ])
      return { chat, runs, actions, memories }
    },
    history: id => request(messages(id) + '?latest=true&limit=100'),
    async send(id, text, key) {
      await request(messages(id), { channel: 'gui', text, source_msg_id: key })
    },
    async resolve(action, resolution) {
      if (!['memory_conflict', 'approval'].includes(action.kind)) throw new Error('请在执行机处理')
      await request('actions/' + segment(action.id), {
        resolution,
        ...(action.kind === 'memory_conflict' && { expected_version: action.current_version }),
      })
    },
    async save(memory) {
      const result = await request<{ status: string }>('memories', {
        memory_id: memory.memory_id, scope: memory.scope, content: memory.content,
        base_version: memory.version, proposal_id: crypto.randomUUID(),
      })
      if (result.status === 'applied' || result.status === 'conflict') return result.status
      throw new Error('未确认写入，请刷新后核对')
    },
  }
}

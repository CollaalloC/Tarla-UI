import { useState } from 'react'
import { ChevronRight, ArrowUpRight, CheckCircle2, CircleDashed, CircleAlert, MessageSquare, Plus, Search, NotebookPen, Bookmark, Clock3, Inbox } from 'lucide-react'
import type { Action, Memory, Run, Snapshot } from './core.ts'
import type { Panel } from './layout.ts'
import { registry } from './ui.tsx'

export type Selection = { type: 'runs'; item: Run } | { type: 'actions'; item: Action } | { type: 'memories'; item: Memory }
export const active = (run: Run) => !['succeeded','aborted','cancelled','canceled','failed'].includes(run.observed_state)
const status: Record<string, string> = {
  running: '运行中', pending: '等待中', queued: '排队中', starting: '启动中',
  succeeded: '已完成', cancelled: '已取消', canceled: '已取消', failed: '失败', aborted: '已中止',
}
export const stateName = (run: Run) => status[run.observed_state] ?? run.observed_state
export const actionType = { memory_conflict: '记忆变更', approval: '操作审批', terminal_input: '终端输入', auth_expired: '登录过期' }

export function count(data: Snapshot, id: Panel) {
  if (id === 'runs') return data.runs.filter(active).length
  if (id === 'actions') return data.actions.length
  return 0
}

export interface ListProps {
  data: Snapshot
  navigate: (id: Panel, conversation?: string) => void
  select: (selection: Selection) => void
  writable: boolean
}

export function PanelList({ id, summary = false, data, navigate, select, writable }: ListProps & { id: Panel; summary?: boolean }) {
  const [query, setQuery] = useState('')
  const [past, setPast] = useState(false)
  const { label, icon: Icon } = registry[id]
  const match = (s: string) => s.toLowerCase().includes(query.toLowerCase().trim())
  const limit = summary ? 3 : Infinity
  const size = count(data, id)
  const items = {
    chat: () => data.chat.filter(c => match(c.title || c.conversation_id)).slice(0, limit).map(c =>
      <button className="row" key={c.conversation_id} onClick={() => navigate('chat', c.conversation_id)}><MessageSquare />
        <span>{c.title || c.conversation_id}</span></button>),
    runs: () => data.runs.filter(r => active(r) !== past && match(r.objective || r.run_id)).slice(0, limit).map(r =>
      <button className="row run" key={r.run_id} onClick={() => select({ type: 'runs', item: r })}>
        {active(r) ? <CircleDashed className="run-icon" /> : r.observed_state === 'succeeded' ? <CheckCircle2 /> : <CircleAlert />}
        <span><b>{r.objective || r.run_id}</b><small>{r.target_node_id} · {r.target_slot_id}</small></span>
        <em>{stateName(r)}</em>
      </button>),
    actions: () => data.actions.filter(a => match(a.title)).slice(0, limit).map(a =>
      <button className="row action" key={a.id} onClick={() => select({ type: 'actions', item: a })}>
        <span><small><Clock3 />{actionType[a.kind] ?? a.kind}</small><b>{a.title}</b>
          {a.proposed_text && <span>{a.proposed_text}</span>}
          {a.risk_reason && <span>{a.risk_reason}</span>}
        </span><span className="review">查看<ChevronRight /></span>
      </button>),
    memories: () => data.memories.filter(m => match(m.content + ' ' + m.memory_id)).slice(0, limit).map(m =>
      <button className="row memory" key={m.memory_id} onClick={() => select({ type: 'memories', item: m })}>
        <Bookmark /><span>{!summary && <small>{m.memory_id} · v{m.version}</small>}{m.content}</span>
        {!summary && <NotebookPen />}
      </button>),
  }[id]()

  return <section className={summary ? 'widget' : 'panel-page scroll'} aria-label={label}>
    {summary ? <button className="widget-title" aria-label={"查看全部" + label} onClick={() => navigate(id)}>
      <Icon /><strong>{label}</strong>{!!size && <small>{size}</small>}<ArrowUpRight />
    </button> : <div className="list-tools">
      {id === 'runs' && <div className="segments">
        <button aria-pressed={!past} onClick={() => setPast(false)}>进行中</button>
        <button aria-pressed={past} onClick={() => setPast(true)}>已结束</button>
      </div>}
      <label className="search"><Search /><input placeholder={'搜索' + label} type="search" value={query}
        onChange={e => setQuery(e.target.value)} /></label>
      {id === 'memories' && writable && <button className="primary" onClick={() =>
        select({ type: 'memories', item: { memory_id: '', content: '', scope: 'global', version: 0 } })}><Plus />新建记忆</button>}
    </div>}
    <div className="rows">{items.length ? items : <div className="empty"><Inbox />{query ? '没有匹配的内容' : '暂无记录'}</div>}</div>
  </section>
}

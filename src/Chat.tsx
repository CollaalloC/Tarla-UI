import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Check, Copy, CornerDownLeft, Plus, X, Command, LoaderCircle } from 'lucide-react'
import { errorText, identifier, type Workspace, type Message } from './core.ts'
import { itinerary, tripId } from './demo.ts'
import { Brand, IconButton, Sheet } from './ui.tsx'
import { Kyoto } from './Kyoto.tsx'

function clock(created: number) {
  return new Date(created * 1000).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}

function CopyMessage({ content }: { content: string }) {
  const [state, setState] = useState('')
  async function copy() {
    try { await navigator.clipboard.writeText(content); setState('已复制') }
    catch { setState('无法复制，请手动选择文本') }
    setTimeout(() => setState(''), 2200)
  }
  return <div className="copy"><IconButton label="复制回复" onClick={copy}>
    {state === '已复制' ? <Check /> : <Copy />}</IconButton><small role="status">{state}</small></div>
}

interface Draft { text: string; key?: string }
export function Chat({ workspace, id, revision, writable, refresh, drafts }: {
  workspace: Workspace; id: string; revision: number; writable: boolean; refresh: () => void; drafts: Map<string, Draft>
}) {
  const [messages, setMessages] = useState<Message[]>()
  const [draft, setDraft] = useState<Draft>(() => drafts.get(id) ?? { text: '' })
  const [day, setDay] = useState<number>()
  const [commands, setCommands] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')
  const area = useRef<HTMLTextAreaElement>(null)
  const stream = useRef<HTMLDivElement>(null)
  const following = useRef(true)

  useEffect(() => {
    let active = true
    if (!busy) workspace.history(id).then(items => {
      if (active) { setMessages(items); setLoadError('') }
    }).catch(e => { if (active) setLoadError(errorText(e)) })
    return () => { active = false }
  }, [id, revision, workspace, busy])
  const newest = messages?.at(-1)?.seq_no
  useEffect(() => {
    if (stream.current && following.current) stream.current.scrollTop = stream.current.scrollHeight
  }, [newest, busy])
  useEffect(() => {
    const input = area.current
    if (!input) return
    input.style.height = 'auto'
    input.style.height = Math.min(144, input.scrollHeight) + 'px'
  }, [draft.text, writable])

  function edit(text: string) {
    setDraft({ text })
    drafts.set(id, { text })
    setError('')
  }
  async function send() {
    const text = draft.text.trim()
    if (!text || busy || !writable) return
    const key = draft.key ?? identifier()
    setBusy(true)
    setCommands(false)
    setError('')
    following.current = true
    const pending = { text, key }
    drafts.set(id, pending)
    setDraft(pending)
    try {
      await workspace.send(id, text, key)
      if (drafts.get(id) === pending) drafts.delete(id)
      setDraft({ text: '' })
      refresh()
    } catch (e) { setError(errorText(e) + '。可以原样重试。') }
    finally { setBusy(false) }
  }
  return <div className="chat">
    <div className="stream scroll" ref={stream} onScroll={e => {
      const el = e.currentTarget
      following.current = el.scrollTop + el.clientHeight >= el.scrollHeight - 64
    }}>
      <div className="transcript">
        {loadError && <p className="warning">{loadError} <button onClick={refresh}>重试</button></p>}
        {!messages && !loadError && <p className="muted">正在读取对话…</p>}
        {messages?.length === 0 && !busy && <div className="welcome"><Brand size={46} /><h2>今天想聊点什么？</h2>
          <p>输入消息，或试试 <button onClick={() => { edit('/help'); area.current?.focus() }}>/help</button> 查看可用指令。</p></div>}
        {messages?.map((message, i) => {
          const user = message.sender_role === 'user'
          const trip = workspace.demo && id === tripId && message.seq_no === 2
          const date = new Date(message.created_at * 1000).toDateString()
          const showDay = !i || date !== new Date(messages[i - 1].created_at * 1000).toDateString()
          return <div key={message.seq_no}>
            {showDay && <div className="date">{date === new Date().toDateString() ? '今天' : new Date(message.created_at * 1000).toLocaleDateString('zh-CN')}</div>}
            {user ? <div className="user"><p>{message.content}</p></div> : <article className="reply">
              <div className="author"><Brand size={28} /><strong>Tarla</strong><small>{clock(message.created_at)}</small></div>
              <div className="answer"><p>{message.content}</p>
                {trip && <Kyoto open={setDay} />}
                <CopyMessage content={message.content + (trip ? '\n' + itinerary.map(d => d.day + ' · ' + d.stops).join('\n') : '')} />
              </div>
            </article>}
          </div>
        })}
        {busy && <div className="pending"><div className="user"><p>{draft.text}</p></div><span><LoaderCircle className="spin" />Tarla 正在回复…</span></div>}
      </div>
    </div>
    <div className="compose-wrap">
      {error && <div className="warning" role="alert">{error}</div>}
      {!writable ? <p className="warning">当前为只读模式，请连接在线主管节点发送消息。</p> :
        <div className="compose">
          {commands && <div className="commands">
            <strong>快捷指令</strong>
            {['/help','/runs','/memories'].map((cmd, i) =>
              <button key={cmd} onClick={() => { edit(cmd); setCommands(false); area.current?.focus() }}>
                <Command />{cmd}<span>{['可用指令','任务列表','空间记忆'][i]}</span>
              </button>)}
          </div>}
          <textarea ref={area} rows={1} aria-label="消息" placeholder={busy ? '等待回复…' : '发消息给 Tarla…'} disabled={busy}
            value={busy ? '' : draft.text} onChange={e => edit(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Escape') setCommands(false)
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing &&
                  (e.ctrlKey || e.metaKey || matchMedia('(pointer:fine)').matches)) {
                e.preventDefault()
                void send()
              }
            }} />
          <div className="tools">
            <button className="quick" disabled={busy} aria-expanded={commands} onClick={() => setCommands(!commands)}>
              {commands ? <X /> : <Plus />} 快捷指令</button>
            <span className="hint">Shift <CornerDownLeft /> 换行</span>
            <IconButton label="发送" disabled={!draft.text.trim() || busy} onClick={send} className="send"><ArrowUp /></IconButton>
          </div>
        </div>}
    </div>
    {day !== undefined && <Sheet title={itinerary[day].day + ' · ' + itinerary[day].area} close={() => setDay(undefined)}>
      <div className="detail scroll"><strong>{itinerary[day].stops}</strong><p>{itinerary[day].detail}</p></div>
    </Sheet>}
  </div>
}

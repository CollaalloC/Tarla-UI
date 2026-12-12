import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ChevronDown, Menu, PanelLeftClose, PanelLeftOpen, PanelRight, Plus, Search, MessageSquare, SlidersHorizontal, RefreshCw, CircleCheck, Cable } from 'lucide-react'
import { connect, errorText, identifier, type Snapshot, type Workspace } from './core.ts'
import { demoWorkspace, tripId } from './demo.ts'
import { loadLayout, storageKey, project, type Panel, type Layout } from './layout.ts'
import { Brand, IconButton, registry, Sheet } from './ui.tsx'
import { Editor } from './Editor.tsx'
import { count, PanelList, type ListProps, type Selection } from './PanelList.tsx'
import { Chat } from './Chat.tsx'
import { Details } from './Details.tsx'

type Modal = 'navigation' | 'overview' | 'connection' | 'search' | 'editor' | Selection | null

function Connection({ workspace, change, close }: { workspace: Workspace; change: (w: Workspace) => void; close: () => void }) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  async function login(token: string) {
    setPending(true)
    try { change(await connect(token)) }
    catch (e) { setError(errorText(e)); setPending(false) }
  }
  return <Sheet title="工作空间" close={close} busy={pending}>
    <div className="detail scroll">
      <h3>{workspace.hello.workspace_id}</h3>
      {workspace.demo ? <p>演示数据仅保留到页面关闭或刷新。要使用真实数据，请先将同源 /v1/ 路径代理到可信的 Tarla 核心。</p> :
        <p>已连接 {workspace.hello.node_id} · {workspace.hello.role_mode}</p>}
      <form onSubmit={e => { e.preventDefault(); void login(String(new FormData(e.currentTarget).get('token'))) }}>
        <label>工作空间令牌<input name="token" type="password" required autoComplete="off" placeholder="runtime/api.token" /></label>
        <p>令牌只在本页内存中使用。连接地址为 {location.origin}，请确认来源可信。</p>
        {error && <p role="alert" className="warning">{error}</p>}
        <button className="primary" disabled={pending}><Cable />{pending ? '正在连接…' : '连接核心'}</button>
      </form>
      {!workspace.demo && <button className="outline disconnect" disabled={pending} onClick={() => change(demoWorkspace())}>断开并返回演示</button>}
    </div>
  </Sheet>
}

// A wide phone turned sideways still needs the user's mobile order.
const phoneViewport = '(max-width: 760px), (max-width: 1024px) and (max-height: 500px) and (any-pointer: coarse)'
function useSmall() {
  const [small, setSmall] = useState(() => matchMedia(phoneViewport).matches)
  useEffect(() => {
    const media = matchMedia(phoneViewport)
    function update() { setSmall(media.matches) }
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return small
}

export function App() {
  const [workspace, setWorkspace] = useState(demoWorkspace)
  const [session, setSession] = useState(0)
  return <Desk key={session} workspace={workspace} change={w => { setWorkspace(w); setSession(n => n + 1) }} />
}

function Desk({ workspace, change }: { workspace: Workspace; change: (workspace: Workspace) => void }) {
  const small = useSmall()
  const drag = useRef({ x: 0, width: 0 })
  const [saved, setSaved] = useState(loadLayout)
  const [preview, setPreview] = useState<Layout>()
  const layout = preview ?? saved
  const [view, setView] = useState<Panel>(() => project(saved, small).view)
  const { navigation, rail } = project(layout, small, view)
  const [modal, setModal] = useState<Modal>(null)
  const [query, setQuery] = useState('')
  const [revision, setRevision] = useState(0)
  const [data, setData] = useState<Snapshot>({ chat: [], runs: [], memories: [], actions: [] })
  const [ready, setReady] = useState(false)
  const [id, setId] = useState<string | undefined>(workspace.demo ? tripId : undefined)
  const [drafts] = useState(() => new Map<string, { text: string; key?: string }>())
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const refresh = () => setRevision(n => n + 1)
  const writable = ready && !error && workspace.hello.role_mode !== 'executor_only'

  useEffect(() => {
    let current = true
    let timeout: number | undefined
    workspace.read().then(snap => {
      if (!current) return
      setData(snap)
      setId(prior => prior ?? snap.chat[0]?.conversation_id ?? identifier())
      setError('')
      setReady(true)
    }).catch(e => { if (current) setError(errorText(e)) })
      .finally(() => {
        if (current && !workspace.demo && !document.hidden) timeout = window.setTimeout(refresh, 15000)
      })
    function onVisible() { if (!document.hidden && !workspace.demo) refresh() }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      current = false
      clearTimeout(timeout)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [workspace, revision])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 2600)
    return () => clearTimeout(timer)
  }, [toast])

  function close() { setModal(null); setPreview(undefined); setQuery('') }
  function save(layout: Layout) {
    setSaved(layout)
    try { localStorage.setItem(storageKey, JSON.stringify(layout)); setToast('布局已保存') }
    catch { setToast('此浏览器无法保存，下次打开将恢复初始布局') }
    close()
  }
  function resize(delta: number): Layout {
    const direction = saved.side === 'right' ? -1 : 1
    return { ...saved, width: Math.max(272, Math.min(380, Math.round(saved.width + direction * delta))) }
  }
  function navigate(panel: Panel, conversation?: string) {
    setView(panel)
    if (conversation) setId(conversation)
    close()
  }
  const props: ListProps = { data, navigate, select: setModal, writable }
  const title = view === 'chat' ? data.chat.find(c => c.conversation_id === id) : undefined
  const name = view === 'chat' ? (title?.title || title?.conversation_id || '新对话') : registry[view].label
  const overview = rail.map(p => <PanelList key={p} id={p} summary {...props} />)
  const nav = <nav aria-label="主要功能">{navigation.map(p => {
    const { label, icon: Icon } = registry[p]
    const num = count(data, p)
    return <button key={p} title={label} aria-label={label} aria-current={view === p ? 'page' : undefined}
      onClick={() => navigate(p)}><Icon /><span>{label}</span>{!!num && <small className={p}>{num}</small>}</button>
  })}</nav>
  const conversations = data.chat.filter(c => (c.title || c.conversation_id).toLowerCase().includes(query.toLowerCase().trim()))
  const recent = <div className="recent scroll">{conversations.map(c =>
    <button key={c.conversation_id} className={view === 'chat' && id === c.conversation_id ? 'current' : ''}
      onClick={() => navigate('chat', c.conversation_id)}><MessageSquare /><span>{c.title || c.conversation_id}</span></button>)}
    {!conversations.length && <p className="muted">{query ? '没有匹配的对话' : '还没有对话'}</p>}</div>
  const space = <button className="space" title="工作空间" aria-label="工作空间" onClick={() => setModal('connection')}>
    <span className="avatar" aria-hidden="true"></span>
    <span className="identity"><b>{workspace.hello.workspace_id}</b><small>{workspace.demo ? '连接 Tarla 核心' : workspace.hello.node_id}</small></span>
    <ChevronDown />
  </button>
  const sidebar = <>
    <div className="brand"><Brand /><strong>Tarla</strong>
      <IconButton label="折叠导航" onClick={() => save({ ...saved, navigationStyle: 'icons' })}><PanelLeftClose /></IconButton>
    </div>
    <button title="新建对话" aria-label="新建对话" className="primary new-chat" disabled={!writable} onClick={() => navigate('chat', identifier())}>
      <Plus /><span>新建对话</span>
    </button>
    {!small && nav}
    <div className="recent-title"><span>最近对话</span>
      <IconButton label="搜索对话" onClick={() => setModal('search')}><Search /></IconButton>
    </div>
    {recent}
    {space}
  </>
  return <div className={'app' + (layout.compact ? ' compact' : '') + (!small && layout.navigationStyle === 'icons' ? ' collapsed' : '')}
    data-theme={layout.theme} data-accent={layout.accent} data-side={layout.side} data-nav={small ? 'bottom' : layout.navigationStyle}
    style={{ '--rail': layout.width + 'px', '--font': layout.fontSize + 'px' } as CSSProperties}>
    {!small && <aside className="sidebar">{sidebar}</aside>}
    <div className="desk">
      <header className="topbar">
        <IconButton className="mobile-only" label="打开导航" onClick={() => setModal('navigation')}><Menu /></IconButton>
        {layout.navigationStyle === 'icons' && <IconButton className="expand" label="展开导航" onClick={() => save({ ...saved, navigationStyle: 'side' })}><PanelLeftOpen /></IconButton>}
        <h1 title={name}>{name}</h1>
        {workspace.demo && <button className="demo-tag" onClick={() => setModal('connection')}>演示</button>}
        {!workspace.demo && <IconButton label="刷新" onClick={refresh}><RefreshCw /></IconButton>}
        <button className="customize" aria-label="自定义布局" onClick={() => setModal('editor')}><SlidersHorizontal /><span>自定义布局</span></button>
        {!!rail.length && <IconButton label="打开概览" className="open-rail" onClick={() => setModal('overview')}><PanelRight /></IconButton>}
      </header>
      {error && <div className="warning" role="alert">{error} <button onClick={refresh}>重新加载</button> <button onClick={() => setModal('connection')}>连接设置</button></div>}
      <div className="workspace">
        <main>{view === 'chat' ? id && <Chat key={id} workspace={workspace} id={id} revision={revision}
          drafts={drafts} writable={writable} refresh={refresh} /> : <PanelList key={view} id={view} {...props} />}</main>
        {!!rail.length && <>
          <div className="resize" role="separator" aria-label="调整概览宽度" aria-orientation="vertical"
            aria-valuemin={272} aria-valuemax={380} aria-valuenow={layout.width} tabIndex={0}
            onPointerDown={e => {
              e.currentTarget.setPointerCapture(e.pointerId)
              drag.current = { x: e.clientX, width: saved.width }
            }}
            onPointerMove={e => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) setPreview(resize(e.clientX - drag.current.x))
            }}
            onPointerCancel={() => setPreview(undefined)}
            onPointerUp={e => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
              const value = resize(e.clientX - drag.current.x)
              if (value.width !== drag.current.width) save(value)
              else setPreview(undefined)
            }}
            onKeyDown={e => {
              if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                e.preventDefault()
                save(resize(e.key === 'ArrowLeft' ? -8 : 8))
              }
            }} />
          <aside className="overview scroll">{overview}</aside>
        </>}
      </div>
    </div>
    {small && <div className="bottom">{nav}</div>}
    {toast && <div className="toast" role="status"><CircleCheck />{toast}</div>}
    {modal === 'connection' && <Connection workspace={workspace} change={change} close={close} />}
    {modal === 'navigation' && <Sheet title="Tarla" kind="drawer" close={close}>{sidebar}</Sheet>}
    {modal === 'overview' && <Sheet title="概览" close={close}><div className="overview scroll">{overview}</div></Sheet>}
    {modal === 'search' && <Sheet title="搜索对话" close={close} kind="finder">
      <label className="search"><Search /><input autoFocus type="search" placeholder="输入对话标题或编号" value={query} onChange={e => setQuery(e.target.value)} /></label>
      {recent}
    </Sheet>}
    {modal === 'editor' && <Editor value={layout} preview={setPreview} cancel={close} save={save} />}
    {modal && typeof modal === 'object' && <Details selection={modal} workspace={workspace} writable={writable}
      close={close} done={message => { close(); refresh(); setToast(message) }} />}
  </div>
}

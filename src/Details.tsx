import { useState } from 'react'
import { errorText, type Decision, type Workspace } from './core.ts'
import { actionType, stateName, type Selection } from './PanelList.tsx'
import { Sheet } from './ui.tsx'

export function Details({ selection, workspace, writable, close, done }: {
  selection: Selection; workspace: Workspace; writable: boolean; close: () => void; done: (message: string) => void
}) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState<Decision>()
  const memory = selection.type === 'memories' ? selection.item : null
  const [name, setName] = useState(memory?.memory_id ?? '')
  const [content, setContent] = useState(memory?.content ?? '')
  async function perform(operation: () => Promise<string>) {
    if (busy || !writable) return
    setBusy(true)
    setError('')
    try { done(await operation()) }
    catch (err) { setError(errorText(err)); setBusy(false) }
  }
  if (selection.type === 'runs') {
    const run = selection.item
    return <Sheet title="任务详情" close={close}><div className="detail scroll">
      <h3>{run.objective}</h3>
      <p>{stateName(run)} · {run.target_node_id} / {run.target_slot_id}</p>
      <small>任务编号</small><pre>{run.run_id}</pre>
      <small>执行回执</small><p>{run.receipt_summary || '暂未收到回执'}</p>
    </div></Sheet>
  }
  if (selection.type === 'actions') {
    const action = selection.item
    const conflict = action.kind === 'memory_conflict'
    const approvable = conflict || action.kind === 'approval'
    const accept = conflict ? '采用建议' : '批准'
    const reject = conflict ? '保留当前版本' : '拒绝'
    return <Sheet title={actionType[action.kind] || '待处理'} close={close} busy={busy}>
      <div className="detail scroll">
        <h3>{action.title}</h3>
        {action.node_id && <p>节点 · {action.node_id} {action.slot_id}</p>}
        {action.run_id && <pre>任务 · {action.run_id}</pre>}
        {action.risk_reason && <p className="warning">{action.risk_reason}</p>}
        {conflict && <><small>当前版本 v{action.current_version}</small><pre>{action.content}</pre>
          <small>建议内容</small><pre>{action.proposed_text}</pre></>}
        {action.kind === 'terminal_input' && <p>请通过 Tarla CLI 接管此任务终端并输入回答。</p>}
        {action.kind === 'auth_expired' && <p>请到执行机重新登录此工位。</p>}
        {error && <p className="warning" role="alert">{error}</p>}
      </div>
      {approvable && writable && <footer className="inline split">{!confirm ? <>
        <button className="outline" onClick={() => setConfirm('rejected')}>{reject}</button>
        <button className="primary" onClick={() => setConfirm('approved')}>{accept}</button>
      </> : <>
        <button className="outline" disabled={busy} onClick={() => setConfirm(undefined)}>返回</button>
        <button className="primary" disabled={busy} onClick={() => perform(async () => {
          await workspace.resolve(action, confirm)
          return '已处理'
        })}>确认{confirm === 'approved' ? accept : reject}</button>
      </>}</footer>}
    </Sheet>
  }
  return <Sheet title={memory!.version ? '记忆详情 · v' + memory!.version : '新建记忆'} close={close} busy={busy}>
    <div className="detail scroll">
      <label>记忆名称<input value={name} maxLength={120} readOnly={!writable || !!memory!.version || busy} onChange={e => setName(e.target.value)} /></label>
      <label>记忆内容<textarea rows={5} value={content} readOnly={!writable || busy} onChange={e => setContent(e.target.value)} /></label>
      {error && <p className="warning" role="alert">{error}</p>}
    </div>
    {writable && <footer className="inline split"><button className="outline" disabled={busy} onClick={close}>取消</button>
      <button className="primary" disabled={busy || !name.trim() || !content.trim()} onClick={() => perform(async () => {
        const status = await workspace.save({ ...memory!, memory_id: name.trim(), content })
        return status === 'applied' ? '已保存记忆' : '版本冲突，请前往「等我处理」核对'
      })}>保存记忆</button>
    </footer>}
  </Sheet>
}

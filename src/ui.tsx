import { useEffect, useRef, type ReactNode } from 'react'
import { MessagesSquare, CircleDashed, Inbox, Layers3, X, type LucideIcon } from 'lucide-react'
import type { Panel } from './layout.ts'

export const registry: Record<Panel, { label: string; icon: LucideIcon }> = {
  chat: { label: '对话', icon: MessagesSquare },
  runs: { label: '进行中', icon: CircleDashed },
  actions: { label: '等我处理', icon: Inbox },
  memories: { label: '记忆', icon: Layers3 },
}

export function Brand({ size = 34 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
    <rect width="40" height="40" rx="11" fill="var(--accent)" />
    <path fill="#fff" d="M7 9h9c4 0 6 2 6 6v2h-5C11 17 8 14 7 9Zm17 5c0-4 4-6 10-6-1 6-4 9-10 9Zm-7 5h6v3q4-4 10-3-3 7-10 7v5h-6z" />
  </svg>
}

export function IconButton({ label, onClick, children, disabled, className = '' }: {
  label: string; onClick: () => void; children: ReactNode; disabled?: boolean; className?: string
}) {
  return <button type="button" title={label} aria-label={label} onClick={onClick} disabled={disabled}
    className={'icon ' + className}>{children}</button>
}

export function Sheet({ title, children, close, kind = '', busy }: {
  title: string; children: ReactNode; close: () => void; kind?: string; busy?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog className={kind} ref={ref} aria-label={title}
    onClick={e => { if (!busy && e.target === ref.current) close() }}
    onCancel={e => { e.preventDefault(); if (!busy) close() }}>
    <div className="sheet">
      <header><h2>{title}</h2><IconButton label="关闭" disabled={busy} onClick={close}><X /></IconButton></header>
      {children}
    </div>
  </dialog>
}

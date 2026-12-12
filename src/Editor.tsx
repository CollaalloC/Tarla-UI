import { useState, useRef } from 'react'
import { ArrowUp, ArrowDown, Check, GripVertical, EyeOff, Eye, Upload, Download, RotateCcw } from 'lucide-react'
import { accents, fileLimit, initial, move, panels, parseLayout, themes, type Panel, type Layout } from './layout.ts'
import { IconButton, registry, Sheet } from './ui.tsx'
import { errorText } from './core.ts'

function Order({ items, update, rail = false }: { items: Panel[]; update: (items: Panel[]) => void; rail?: boolean }) {
  const dragging = useRef(-1)
  const [target, setTarget] = useState(-1)
  const list = rail ? [...items, ...panels.filter(id => !items.includes(id))] : items
  return <div className="order">{list.map((id, i) => {
    const { label, icon: Icon } = registry[id]
    const hidden = i >= items.length
    return <div key={id} className={'order-row' + (hidden ? ' muted' : '') + (target === i ? ' over' : '')}
      draggable={!hidden}
      onDragStart={e => { e.dataTransfer.setData('text/plain', id); dragging.current = i }}
      onDragOver={e => { if (dragging.current >= 0 && !hidden) { e.preventDefault(); setTarget(i) } }}
      onDragEnd={() => { setTarget(-1); dragging.current = -1 }}
      onDrop={e => {
        e.preventDefault()
        if (!hidden) update(move(items, dragging.current, i))
        setTarget(-1)
        dragging.current = -1
      }}>
      <GripVertical className="drag" /><Icon /><span>{label}</span>
      {!rail && i === 0 && <small>启动页</small>}
      {!hidden && <>
        <IconButton label={'上移' + label} disabled={!i} onClick={() => update(move(items, i, i - 1))}><ArrowUp /></IconButton>
        <IconButton label={'下移' + label} disabled={i + 1 === items.length} onClick={() => update(move(items, i, i + 1))}><ArrowDown /></IconButton>
      </>}
      {rail && <IconButton label={(hidden ? '显示' : '隐藏') + label} onClick={() => update(hidden ? [...items, id] : items.filter(p => p !== id))}>
        {hidden ? <EyeOff /> : <Eye />}
      </IconButton>}
    </div>
  })}</div>
}

function exportFile(layout: Layout) {
  const blob = new Blob([JSON.stringify(layout, null, 2)], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = 'tarla.layout.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}

export function Editor({ value, preview, cancel, save }: {
  value: Layout; preview: (layout: Layout) => void; cancel: () => void; save: (layout: Layout) => void
}) {
  const [tab, setTab] = useState('布局')
  const [notice, setNotice] = useState('')
  const field = useRef<HTMLInputElement>(null)
  const patch = (fields: Partial<Layout>) => preview({ ...value, ...fields })
  async function importFile(file: File) {
    try {
      if (file.size > fileLimit) throw new Error('布局文件不能超过 16 KB')
      preview(parseLayout(await file.text()))
      setNotice('已载入预览，保存后生效')
    } catch (error) { setNotice(errorText(error)) }
  }
  return <Sheet title="自定义布局" close={cancel} kind="editor">
    <div className="segments">{['布局', '外观', '手机'].map(name =>
      <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>)}</div>
    <div className="scroll settings" key={tab}>
      {tab === '布局' && <>
        <h3>桌面导航</h3>
        <div className="segments">{(['side', 'icons', 'top'] as const).map((navigationStyle, i) =>
          <button key={navigationStyle} aria-pressed={value.navigationStyle === navigationStyle}
            onClick={() => patch({ navigationStyle })}>{['侧边栏', '图标栏', '顶部横栏'][i]}</button>)}</div>
        <h3>导航顺序</h3>
        <p>拖动或用箭头排序。第一项是下次打开时的启动页。</p>
        <Order items={value.navigation} update={navigation => patch({ navigation })} />
        <h3>概览面板</h3>
        <p>选择要并排显示的内容，当前主视图会自动跳过。</p>
        <Order items={value.rail} update={rail => patch({ rail })} rail />
        <div className="segments">
          <button aria-pressed={value.side === 'left'} onClick={() => patch({ side: 'left' })}>概览靠左</button>
          <button aria-pressed={value.side === 'right'} onClick={() => patch({ side: 'right' })}>概览靠右</button>
        </div>
        <label>面板宽度 · {value.width} px<input type="range" min={272} max={380} step={1} value={value.width}
          onChange={e => patch({ width: Number(e.target.value) })} /></label>
      </>}
      {tab === '手机' && <>
        <h3>底部导航</h3>
        <label className="check"><input type="checkbox" checked={value.mobileNavigation === null}
          onChange={e => patch({ mobileNavigation: e.target.checked ? null : [...value.navigation] })} />跟随桌面顺序</label>
        <div className="phone-preview">{(value.mobileNavigation ?? value.navigation).map(id => {
          const { label, icon: Icon } = registry[id]
          return <span key={id}><Icon />{label}</span>
        })}</div>
        {value.mobileNavigation && <Order items={value.mobileNavigation} update={mobileNavigation => patch({ mobileNavigation })} />}
        <p>手机每次显示一个主视图，点右上角的概览图标打开侧栏内容。关掉跟随后，可以单独设置手机启动页和顺序。</p>
        <h3>在另一台设备使用</h3><p>导出布局文件，在另一台设备点「导入」并保存。文件只包含界面偏好。</p>
      </>}
      {tab === '外观' && <>
        <h3>明暗模式</h3>
        <div className="segments">{themes.map((theme, i) =>
          <button key={theme} aria-pressed={value.theme === theme} onClick={() => patch({ theme })}>{['浅色','深色','跟随系统'][i]}</button>)}</div>
        <h3>主题色</h3>
        <div className="swatches">{accents.map((accent, i) =>
          <button key={accent} data-accent={accent} aria-pressed={accent === value.accent}
            onClick={() => patch({ accent })}><span>{accent === value.accent && <Check />}</span>{['松绿','海蓝','鸢紫','陶土','蔷薇'][i]}</button>)}</div>
        <label>正文字号 · {value.fontSize} px<input type="range" min={14} max={18} value={value.fontSize}
          onChange={e => patch({ fontSize: Number(e.target.value) })} /></label>
        <label className="check"><input type="checkbox" checked={value.compact} onChange={e => patch({ compact: e.target.checked })} />紧凑间距</label>
        <div className="sample"><b>Tarla</b><p>为今天留一点散步的时间。</p></div>
      </>}
    </div>
    <footer>
      {notice && <p role="status">{notice}</p>}
      <div className="inline files">
        <input ref={field} type="file" hidden accept=".json,application/json" aria-label="选择布局文件"
          onChange={e => { const file = e.target.files?.[0]; if (file) void importFile(file); e.target.value = '' }} />
        <button onClick={() => field.current?.click()}><Upload />导入</button>
        <button onClick={() => exportFile(value)}><Download />导出</button>
        <button onClick={() => { preview(initial); setNotice('已预览初始布局') }}><RotateCcw />恢复初始</button>
      </div>
      <div className="inline split"><button className="outline" onClick={cancel}>取消</button>
        <button className="primary" onClick={() => save(value)}>保存布局</button></div>
    </footer>
  </Sheet>
}

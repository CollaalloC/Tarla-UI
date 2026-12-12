export const panels = ['chat', 'runs', 'actions', 'memories'] as const
export type Panel = typeof panels[number]
export const themes = ['light', 'dark', 'system'] as const
export const accents = ['pine', 'ocean', 'iris', 'clay', 'rose'] as const

export interface Layout {
  version: 1
  navigation: Panel[]
  mobileNavigation: Panel[] | null
  rail: Panel[]
  side: 'left' | 'right'
  width: number
  navigationStyle: 'side' | 'icons' | 'top'
  compact: boolean
  theme: typeof themes[number]
  accent: typeof accents[number]
  fontSize: number
}

export const initial: Layout = {
  version: 1,
  navigation: [...panels],
  mobileNavigation: null,
  rail: ['runs', 'actions', 'memories'],
  side: 'right',
  width: 312,
  navigationStyle: 'side',
  compact: false,
  theme: 'light',
  accent: 'pine',
  fontSize: 15,
}

export const storageKey = 'tarla.layout.v1'
export const fileLimit = 16 * 1024

function validOrder(value: unknown, complete: boolean) {
  return Array.isArray(value) && (!complete || value.length === panels.length) &&
    new Set(value).size === value.length && value.every(p => panels.includes(p))
}

// Treat every layout file (including local storage) as untrusted data.
export function parseLayout(text: string): Layout {
  if (text.length > fileLimit) throw new Error('布局文件过大')
  let item
  try { item = JSON.parse(text) } catch { throw new Error('请选择有效的 JSON 文件') }
  if (item?.version !== 1) throw new Error('无法识别布局版本')
  if (Object.keys(item).some(k => !Object.hasOwn(initial, k)) ||
      !validOrder(item.navigation, true) ||
      !(item.mobileNavigation === null || validOrder(item.mobileNavigation, true)) ||
      !validOrder(item.rail, false) ||
      !['left', 'right'].includes(item.side) ||
      !Number.isInteger(item.width) || item.width < 272 || item.width > 380 ||
      !Number.isInteger(item.fontSize) || item.fontSize < 14 || item.fontSize > 18 ||
      typeof item.compact !== 'boolean' || !['side','icons','top'].includes(item.navigationStyle) ||
      !themes.includes(item.theme) || !accents.includes(item.accent)) {
    throw new Error('布局包含无效选项或未知字段，当前设置已保留')
  }
  return item
}

export function loadLayout(): Layout {
  try { return parseLayout(localStorage.getItem(storageKey) || '') } catch { return initial }
}

export function move(order: Panel[], from: number, to: number): Panel[] {
  if (from < 0 || to < 0 || to >= order.length || from >= order.length || to === from) return order
  const result = [...order]
  const [panel] = result.splice(from, 1)
  result.splice(to, 0, panel)
  return result
}

export function project(layout: Layout, small: boolean, current?: Panel) {
  const navigation = small && layout.mobileNavigation || layout.navigation
  const view = current ?? navigation[0]
  return { view, navigation, rail: layout.rail.filter(id => id !== view) }
}

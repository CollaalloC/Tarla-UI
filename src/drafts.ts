// One store per connected workspace. A view can unmount while a request is in flight.
interface Draft {
  text: string
  key?: string
  pending?: boolean
  error?: string
}
const blank: Draft = { text: '' }

export class Drafts {
  private values = new Map<string, Draft>()
  private listeners = new Set<() => void>()

  subscribe = (notify: () => void) => {
    this.listeners.add(notify)
    return () => { this.listeners.delete(notify) }
  }

  get(id: string) {
    return this.values.get(id) ?? blank
  }

  set(id: string, value: Draft) {
    if (value.text) this.values.set(id, value)
    else this.values.delete(id)
    for (const notify of this.listeners) notify()
  }
}

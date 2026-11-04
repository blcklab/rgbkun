import type { RGBKunInteractionOptions } from './types.js'

export interface InteractionBinding {
  update(options: Required<RGBKunInteractionOptions> | false): void
  destroy(): void
}

interface Subscriber {
  light: HTMLElement
  setActive(active: boolean): void
  options: Required<RGBKunInteractionOptions> | false
  active: boolean
}

/** One event subscription and at most one pending frame per host, regardless
 * of how many independently controlled effects are attached to that host. */
interface PointerRegistry {
  subscribers: Set<Subscriber>
  subscribe(subscriber: Subscriber): void
  unsubscribe(subscriber: Subscriber): void
}

const registries = new WeakMap<HTMLElement, PointerRegistry>()

function createRegistry(host: HTMLElement): PointerRegistry {
  const win = host.ownerDocument?.defaultView
  const raf = win?.requestAnimationFrame?.bind(win)
  const cancel = win?.cancelAnimationFrame?.bind(win)
  const subscribers = new Set<Subscriber>()
  let pending: number | null = null
  let lastPoint: { x: number; y: number } | null = null
  let listening = false

  const activate = (entry: Subscriber, active: boolean): void => {
    if (entry.active === active) return
    entry.active = active
    entry.setActive(active)
  }

  const flush = (): void => {
    pending = null
    const point = lastPoint
    lastPoint = null
    if (!point) return
    for (const subscriber of subscribers) {
      if (!subscriber.options || subscriber.options.mode !== 'pointer' || !subscriber.active) continue
      const rect = subscriber.light.getBoundingClientRect?.() ?? host.getBoundingClientRect()
      subscriber.light.style.setProperty('--rgbkun-pointer-x', `${point.x - rect.left}px`)
      subscriber.light.style.setProperty('--rgbkun-pointer-y', `${point.y - rect.top}px`)
    }
  }
  const clearPending = (): void => {
    if (pending !== null && cancel) cancel(pending)
    pending = null
    lastPoint = null
  }
  const move = (event: PointerEvent): void => {
    if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return
    let hasPointers = false
    for (const subscriber of subscribers) {
      if (subscriber.options && subscriber.options.mode === 'pointer') {
        activate(subscriber, true)
        hasPointers = true
      }
    }
    if (!hasPointers) return
    lastPoint = { x: event.clientX, y: event.clientY }
    if (raf) {
      if (pending === null) pending = raf(flush)
    } else flush()
  }
  const enter = (event: PointerEvent): void => {
    for (const subscriber of subscribers) if (subscriber.options) activate(subscriber, true)
    move(event)
  }
  const leave = (): void => {
    clearPending()
    for (const subscriber of subscribers) activate(subscriber, false)
  }
  const subscribe = (subscriber: Subscriber): void => {
    subscribers.add(subscriber)
    if (listening) return
    listening = true
    try {
      host.addEventListener('pointerenter', enter, { passive: true })
      host.addEventListener('pointermove', move, { passive: true })
      host.addEventListener('pointerleave', leave, { passive: true })
      host.addEventListener('pointercancel', leave, { passive: true })
    } catch (error) {
      // EventTarget implementations may throw after earlier listeners attached.
      host.removeEventListener('pointerenter', enter)
      host.removeEventListener('pointermove', move)
      host.removeEventListener('pointerleave', leave)
      host.removeEventListener('pointercancel', leave)
      listening = false
      subscribers.delete(subscriber)
      registries.delete(host)
      throw error
    }
  }
  const unsubscribe = (subscriber: Subscriber): void => {
    if (!subscribers.delete(subscriber)) return
    activate(subscriber, false)
    if (subscribers.size !== 0) return
    clearPending()
    listening = false
    host.removeEventListener('pointerenter', enter)
    host.removeEventListener('pointermove', move)
    host.removeEventListener('pointerleave', leave)
    host.removeEventListener('pointercancel', leave)
    registries.delete(host)
  }
  return { subscribers, subscribe, unsubscribe }
}

/**
 * Pointer lighting is event-driven, with shared passive listeners and a shared
 * animation-frame write. Normal effects create no listeners or pending frames.
 */
export function bindInteraction(
  host: HTMLElement,
  light: HTMLElement,
  setActive: (active: boolean) => void
): InteractionBinding {
  const subscriber: Subscriber = { light, setActive, options: false, active: false }
  let registry: PointerRegistry | null = null
  let destroyed = false
  return {
    update(next) {
      if (destroyed) return
      const changedMode = !!subscriber.options && !!next && subscriber.options.mode !== next.mode
      if (changedMode || !next) {
        if (subscriber.active) {
          subscriber.active = false
          subscriber.setActive(false)
        }
      }
      if (next && !registry) {
        const nextRegistry = registries.get(host) ?? createRegistry(host)
        nextRegistry.subscribe(subscriber) // May throw: don't commit options or registry yet.
        registries.set(host, nextRegistry)
        registry = nextRegistry
      } else if (!next && registry) {
        registry.unsubscribe(subscriber)
        registry = null
      }
      subscriber.options = next
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      registry?.unsubscribe(subscriber)
      registry = null
      subscriber.options = false
    }
  }
}

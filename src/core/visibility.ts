/** A single visibility observer per document, shared across RGBKun instances. */
type VisibilityListener = (hidden: boolean) => void

interface VisibilityRegistry {
  listeners: Map<HTMLElement, Set<VisibilityListener>>
  visible: Map<HTMLElement, boolean>
  observer: IntersectionObserver | null
  onVisibilityChange: () => void
}

const registries = new WeakMap<Document, VisibilityRegistry>()

/** Suspends off-screen effects without scheduling a JavaScript animation loop. */
export function observeVisibility(host: HTMLElement, listener: VisibilityListener): () => void {
  const doc = host.ownerDocument ?? document
  let registry = registries.get(doc)

  if (!registry) {
    const listeners = new Map<HTMLElement, Set<VisibilityListener>>()
    const visible = new Map<HTMLElement, boolean>()
    const onVisibilityChange = (): void => {
      for (const [element, callbacks] of listeners) {
        const hidden = doc.visibilityState === 'hidden' || visible.get(element) === false
        for (const callback of callbacks) callback(hidden)
      }
    }
    const Observer = doc.defaultView?.IntersectionObserver
    const observer = typeof Observer === 'function'
      ? new Observer((entries) => {
        for (const entry of entries) {
          const element = entry.target as HTMLElement
          if (!listeners.has(element)) continue
          visible.set(element, entry.isIntersecting && entry.intersectionRatio > 0)
          const callbacks = listeners.get(element)
          if (callbacks) {
            const hidden = doc.visibilityState === 'hidden' || visible.get(element) === false
            for (const callback of callbacks) callback(hidden)
          }
        }
      }, { threshold: 0 })
      : null
    const created: VisibilityRegistry = { listeners, visible, observer, onVisibilityChange }
    try {
      doc.addEventListener?.('visibilitychange', onVisibilityChange)
    } catch (error) {
      observer?.disconnect()
      throw error
    }
    registries.set(doc, created)
    registry = created
  }

  const activeRegistry = registry
  const cleanupEmpty = (): void => {
    if (activeRegistry.listeners.size !== 0) return
    activeRegistry.observer?.disconnect()
    doc.removeEventListener?.('visibilitychange', activeRegistry.onVisibilityChange)
    registries.delete(doc)
  }
  let callbacks = activeRegistry.listeners.get(host)
  if (!callbacks) {
    callbacks = new Set()
    activeRegistry.listeners.set(host, callbacks)
    activeRegistry.visible.set(host, true) // Don't pause until the first intersection report.
    try {
      activeRegistry.observer?.observe(host)
    } catch (error) {
      activeRegistry.visible.delete(host)
      activeRegistry.listeners.delete(host)
      cleanupEmpty()
      throw error
    }
  }
  callbacks.add(listener)

  let released = false
  const release = (): void => {
    if (released) return
    released = true
    const current = activeRegistry.listeners.get(host)
    current?.delete(listener)
    if (current?.size === 0) {
      activeRegistry.observer?.unobserve(host)
      activeRegistry.visible.delete(host)
      activeRegistry.listeners.delete(host)
    }
    cleanupEmpty()
  }
  try {
    listener(doc.visibilityState === 'hidden' || activeRegistry.visible.get(host) === false)
  } catch (error) {
    release()
    throw error
  }
  return release
}

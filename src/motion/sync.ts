/** Shared monotonic epoch per group, scoped to a document and released when unused. */
interface Group { epoch: number; users: number }
const groups = new WeakMap<Document, Map<string, Group>>()

export function getClock(doc: Document): number {
  return doc.defaultView?.performance?.now?.() ?? performance.now()
}

export interface SyncLease { readonly epoch: number; release(): void }

export function joinSyncGroup(doc: Document, name: string): SyncLease {
  let registry = groups.get(doc)
  if (!registry) { registry = new Map(); groups.set(doc, registry) }
  let group = registry.get(name)
  if (!group) {
    // Read the clock before publishing a new group; an unavailable clock
    // must not leave an empty shared registration behind.
    let epoch: number
    try { epoch = getClock(doc) }
    catch (error) { if (registry.size === 0) groups.delete(doc); throw error }
    group = { epoch, users: 0 }
    registry.set(name, group)
  }
  group.users++
  const epoch = group.epoch
  let released = false
  return { epoch, release() {
    if (released) return
    released = true
    if (--group.users === 0) {
      registry.delete(name)
      if (registry.size === 0) groups.delete(doc)
    }
  } }
}

/** Negative CSS animation delay, including phase offset, aligns late joiners. */
export function getSyncDelay(epoch: number, duration: number, offset: number, now: number): number {
  const elapsed = Math.max(0, now - epoch)
  return -((elapsed + duration * offset) % duration)
}

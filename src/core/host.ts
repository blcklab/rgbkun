interface StyleSnapshot {
  original: string
  priority: string
  applied: string
}

interface HostState {
  users: number
  behindUsers: number
  position?: StyleSnapshot
  isolation?: StyleSnapshot
}

const hosts = new WeakMap<HTMLElement, HostState>()

function applyTemporaryStyle(host: HTMLElement, property: string, value: string): StyleSnapshot {
  const style = host.style
  const snapshot: StyleSnapshot = {
    original: style.getPropertyValue(property),
    priority: style.getPropertyPriority(property),
    applied: value
  }
  style.setProperty(property, value, snapshot.priority)
  return snapshot
}

function restoreStyle(host: HTMLElement, property: string, snapshot: StyleSnapshot | undefined): void {
  if (!snapshot || host.style.getPropertyValue(property) !== snapshot.applied || host.style.getPropertyPriority(property) !== snapshot.priority) return
  if (snapshot.original) host.style.setProperty(property, snapshot.original, snapshot.priority)
  else host.style.removeProperty(property)
}

/** Ref-counts host styles so destroying one controller cannot break a sibling effect. */
export function acquireHost(host: HTMLElement, behind: boolean): () => void {
  let state = hosts.get(host)
  if (!state) {
    state = { users: 0, behindUsers: 0 }
    hosts.set(host, state)
  }
  try {
    const getStyle = host.ownerDocument?.defaultView?.getComputedStyle?.bind(host.ownerDocument.defaultView)
      ?? getComputedStyle
    if (state.users === 0 && getStyle(host).position === 'static') {
      state.position = applyTemporaryStyle(host, 'position', 'relative')
    }
    if (behind && state.behindUsers === 0 && getStyle(host).isolation !== 'isolate') {
      state.isolation = applyTemporaryStyle(host, 'isolation', 'isolate')
    }
    state.users++
    if (behind) state.behindUsers++
  } catch (error) {
    // Failed to acquire: never leave a temporary position/isolation behind.
    if (state.users === 0) {
      restoreStyle(host, 'isolation', state.isolation)
      restoreStyle(host, 'position', state.position)
      hosts.delete(host)
    }
    throw error
  }

  let released = false
  return () => {
    if (released) return
    released = true
    const current = hosts.get(host)
    if (!current) return
    current.users--
    if (behind && --current.behindUsers === 0) {
      restoreStyle(host, 'isolation', current.isolation)
      delete current.isolation
    }
    if (current.users === 0) {
      restoreStyle(host, 'position', current.position)
      hosts.delete(host)
    }
  }
}

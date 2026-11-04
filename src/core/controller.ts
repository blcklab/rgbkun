import { acquireHost } from './host.js'
import { mergeOptions, resolveOptions } from './config.js'
import { snapshotOptions } from './snapshot.js'
import { observeVisibility } from './visibility.js'
import { bindInteraction } from './interaction.js'
import { joinSyncGroup } from '../motion/sync.js'
import { createDomView, type DomView } from '../renderers/dom.js'
import { createTextView } from '../renderers/text.js'
import type { RGBKunController, RGBKunOptions, RGBKunState, RGBKunUpdate } from './types.js'

function resolveTarget(target: RGBKunOptions['target']): HTMLElement {
  if (typeof document === 'undefined') {
    throw new Error('RGBKun: creating an effect requires a browser document. Importing is SSR-safe.')
  }
  const element = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target
  if (!element || typeof element.appendChild !== 'function' || !('style' in element)) {
    throw new TypeError('RGBKun: target must be an existing HTML element or valid CSS selector.')
  }
  return element
}

/** The element and surface are immutable; every successful update is a commit. */
export function createRGB(options: RGBKunOptions): RGBKunController {
  const initial = snapshotOptions(options)
  let resolved = resolveOptions(initial) // No resource is acquired before validation.
  const host = resolveTarget(initial.target)
  const doc = host.ownerDocument ?? document
  let releaseHost: () => void = () => {}
  let view: DomView | null = null
  let syncLease: ReturnType<typeof joinSyncGroup> | null = null
  let interaction: ReturnType<typeof bindInteraction> | null = null
  let releaseVisibility: () => void = () => {}
  let state: RGBKunState = 'playing'
  let autoPaused = false
  let activeAutoPause = resolved.autoPause && resolved.motion !== 'static'
  let currentSyncGroup: string | null = resolved.sync ? resolved.sync.group : null
  let raw = initial

  const setPaused = (): void => view?.setPaused(state === 'paused' || autoPaused, syncLease?.epoch)
  const visibilityChanged = (hidden: boolean): void => {
    autoPaused = hidden
    setPaused()
  }
  const destroyResources = (): void => {
    // Release *every* resource even if one browser API throws during cleanup.
    let firstError: unknown
    for (const release of [releaseVisibility, () => interaction?.destroy(),
      () => syncLease?.release(), () => view?.destroy(), releaseHost]) {
      try { release() } catch (error) { firstError ??= error }
    }
    if (firstError !== undefined) throw firstError
  }

  // Initialization is also a transaction: even a failing sync clock, observer,
  // or listener cannot leak a changed host style or an orphaned effect root.
  try {
    if (resolved.surface !== 'text') {
      releaseHost = acquireHost(host, resolved.surface === 'glow' || resolved.surface === 'background' || resolved.surface === 'ambient')
    }
    if (currentSyncGroup) syncLease = joinSyncGroup(doc, currentSyncGroup)
    view = resolved.surface === 'text' ? createTextView(host) : createDomView(host)
    view.apply(resolved, false, syncLease?.epoch)
    if (resolved.interaction) {
      interaction = bindInteraction(host, view.element, active => view?.setInteractionActive(active))
      interaction.update(resolved.interaction)
    }
    if (activeAutoPause) releaseVisibility = observeVisibility(host, visibilityChanged)
  } catch (error) {
    try { destroyResources() } catch { /* Never replace the original mount error. */ }
    throw error
  }

  const assertAlive = (): void => {
    if (state === 'destroyed') throw new Error('RGBKun: this effect has already been destroyed.')
  }
  const destroy = (): void => {
    if (state === 'destroyed') return
    state = 'destroyed'
    destroyResources()
  }
  const mounted = view

  return {
    element: mounted.element,
    update(patch: RGBKunUpdate) {
      assertAlive()
      // Take ownership of nested update objects; neither old nor new caller
      // objects are ever kept by reference.
      const nextRaw = snapshotOptions(mergeOptions(raw, patch))
      const nextResolved = resolveOptions(nextRaw)
      const nextGroup = nextResolved.sync ? nextResolved.sync.group : null
      const nextAutoPause = nextResolved.autoPause && nextResolved.motion !== 'static'
      const oldAutoPaused = autoPaused
      const oldInteraction = interaction
      const oldReleaseVisibility = releaseVisibility
      const oldResolved = resolved
      const oldInteractionActive = mounted.element.getAttribute('data-interaction-active') === 'true'
      let nextSyncLease = syncLease
      let newInteraction: ReturnType<typeof bindInteraction> | null = null
      let newVisibilityRelease: (() => void) | null = null

      try {
        if (nextGroup !== currentSyncGroup) {
          nextSyncLease = nextGroup ? joinSyncGroup(doc, nextGroup) : null
        }
        // Rendering is applied before listener/observer commits. If anything
        // throws, restore the previously resolved configuration below.
        mounted.apply(nextResolved, state === 'paused' || autoPaused, nextSyncLease?.epoch)
        if (nextResolved.interaction) {
          if (!interaction) {
            newInteraction = bindInteraction(host, mounted.element, active => mounted.setInteractionActive(active))
            newInteraction.update(nextResolved.interaction)
          } else interaction.update(nextResolved.interaction)
        } else interaction?.update(false)

        if (nextAutoPause && !activeAutoPause) {
          // A provisional observer may synchronously report hidden state.
          // It only becomes the owned observer after commit.
          newVisibilityRelease = observeVisibility(host, visibilityChanged)
        }
        // Finish updating playback after all possible callbacks have fired.
        if (!nextAutoPause) {
          autoPaused = false
          mounted.setPaused(state === 'paused', nextSyncLease?.epoch)
        }
      } catch (error) {
        newVisibilityRelease?.()
        autoPaused = oldAutoPaused
        newInteraction?.destroy()
        try {
          oldInteraction?.update(oldResolved.interaction)
          mounted.apply(oldResolved, state === 'paused' || oldAutoPaused, syncLease?.epoch)
          mounted.setInteractionActive(oldInteractionActive)
        } catch (rollbackError) {
          if (nextSyncLease !== syncLease) nextSyncLease?.release()
          try { destroy() } catch { /* Keep both transactional errors visible. */ }
          throw new AggregateError([error, rollbackError], 'RGBKun: update failed and could not be rolled back; effect was destroyed.')
        }
        if (nextSyncLease !== syncLease) nextSyncLease?.release()
        throw error
      }

      // Commit: release old leases only once every step above succeeded.
      if (nextSyncLease !== syncLease) {
        syncLease?.release()
        syncLease = nextSyncLease
      }
      if (newInteraction) interaction = newInteraction
      if (!nextResolved.interaction && interaction) {
        interaction.destroy()
        interaction = null
      }
      if (nextAutoPause !== activeAutoPause) {
        if (activeAutoPause) oldReleaseVisibility()
        releaseVisibility = nextAutoPause ? newVisibilityRelease! : () => {}
        activeAutoPause = nextAutoPause
      }
      currentSyncGroup = nextGroup
      raw = nextRaw
      resolved = nextResolved
      setPaused()
    },
    play() {
      assertAlive()
      if (state === 'playing') return
      state = 'playing'
      setPaused()
    },
    pause() {
      assertAlive()
      if (state === 'paused') return
      state = 'paused'
      setPaused()
    },
    destroy,
    getState() { return state }
  }
}

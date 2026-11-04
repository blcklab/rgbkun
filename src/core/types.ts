/** A RGBKun instance attaches a decorative effect to an existing HTML element. */
export type RGBKunTarget = string | HTMLElement
export type RGBKunSurface = 'line' | 'border' | 'glow' | 'background' | 'ambient' | 'text'
export type RGBKunMotion = 'flow' | 'pulse' | 'breathe' | 'wave' | 'drift' | 'static'
export type RGBKunDirection = 'left' | 'right' | 'up' | 'down'
export type RGBKunPlacement = 'top' | 'bottom' | 'left' | 'right' | 'fill'
export type RGBKunAlign = 'start' | 'center' | 'end'
export type RGBKunPaletteName = 'spectrum' | 'neon' | 'aurora' | 'sunset' | 'pastel' | 'cyber' | 'ocean' | 'ember' | 'ice'
/** Positions in [0, 100); first at 0, returning to the first color at 100%. */
export interface RGBKunColorStop { color: string; position: number }
export type RGBKunPalette = RGBKunPaletteName | readonly string[] | readonly RGBKunColorStop[]
/** Shape and diffusion controls for the optional ambient surface. */
export interface RGBKunAmbientOptions {
  /** Radius of each light pool, in percent of the animation track (15–80). */
  size?: number
  /** Blur applied to the colored ambient field in CSS pixels (0–100). */
  blur?: number
}
/** CSS gradient color interpolation; unsupported spaces fall back to sRGB. */
export type RGBKunInterpolation = 'srgb' | 'oklab' | 'oklch'
/** Direction of emitted light, distinct from the animation's travel direction. */
export type RGBKunGlowDirection = 'both' | 'inside' | 'outside' | 'up' | 'down' | 'left' | 'right'
/** The four resolved physical emission directions. */
export type RGBKunProjectedDirection = 'up' | 'down' | 'left' | 'right'
export type RGBKunBlendMode = 'normal' | 'screen' | 'multiply' | 'soft-light'

export interface RGBKunGlowOptions {
  /** Blur radius in CSS pixels. Default: 10. */
  blur?: number
  /** Glow layer opacity, from 0 to 1. Default: 0.45. */
  opacity?: number
  /** Which side receives illumination. 'both' is a symmetric, blurred halo (the M3 behavior). */
  direction?: RGBKunGlowDirection
  /** Directional projection reach in CSS px (0–2048). Default: 48. */
  extent?: number
  /** @deprecated Use extent. Legacy 0–256px alias, supported for existing configurations. */
  spread?: number
  /** Fraction of the reach occupied by the smooth fade (0.1–1). A value of 1 fades across the entire reach. */
  falloff?: number
  /** How the glow colors combine with the surface behind them. Default: normal. */
  blendMode?: RGBKunBlendMode
}

/** Optional event-driven lighting, independent of a framework. */
export type RGBKunInteractionMode = 'pointer' | 'hover'
export interface RGBKunInteractionOptions {
  /** 'pointer' follows the pointer; 'hover' illuminates the full surface on pointer enter. */
  mode: RGBKunInteractionMode
  /** Radius of the pointer spotlight in CSS pixels (8–800). Default: 140. */
  radius?: number
  /** Relative strength of the additional light (0–1). Default: 0.75. */
  intensity?: number
}
/** An in-document timing group; offset is a fraction of one animation cycle. */
export interface RGBKunSyncOptions {
  group: string
  /** Phase offset from 0 (in sync) to less than 1. Default: 0. */
  offset?: number
}

export interface RGBKunOptions {
  target: RGBKunTarget
  /** Defaults to 'line'. Use the convenience factories for a specific effect. */
  surface?: RGBKunSurface
  palette?: RGBKunPalette
  /** Weighted palettes accept { color, position } stops in 0–100% of one cycle. */
  /** Color interpolation space for the gradient (default: srgb). */
  interpolation?: RGBKunInterpolation
  /** Optional corner radius in px; host radius otherwise inherited. */
  radius?: number
  motion?: RGBKunMotion
  direction?: RGBKunDirection
  /** Duration of an animation cycle in milliseconds. */
  duration?: number
  /** Playback multiplier. 2 means twice as fast; 0.5 means half speed. */
  speed?: number
  /** Decorative line/border thickness in CSS pixels. */
  thickness?: number
  /** Length along the bar axis. Uses CSS units, e.g. '70%' or '120px'. */
  length?: string
  /** Line position relative to its host. 'fill' occupies the host box. */
  placement?: RGBKunPlacement
  /** Alignment when the lightbar length is less than 100%. Default: 'start'. */
  align?: RGBKunAlign
  /** Automatically suspend animations in hidden tabs and off-screen hosts. Default: true. */
  autoPause?: boolean
  /** Overall light opacity between 0 and 1. */
  intensity?: number
  /** Optional extra blurred lighting layer (glow surface always renders one). */
  glow?: boolean | RGBKunGlowOptions
  /** Ambient radial light pools (used by createAmbient only). */
  ambient?: RGBKunAmbientOptions
  /** Optional pointer tracking or hover-only illumination. No listeners when omitted. */
  interaction?: false | RGBKunInteractionOptions
  /** Synchronize animation phase with other RGBKun instances in the same document. */
  sync?: false | string | RGBKunSyncOptions
  /** Stacking order. Default -1 for background/glow, 1 for line/border. */
  zIndex?: number
}

/** Surface and target are intentionally fixed for the lifetime of a controller. */
/** Nested options may be patched individually after they have been enabled. */
export type RGBKunUpdate = Partial<Omit<RGBKunOptions, 'target' | 'surface' | 'glow' | 'interaction' | 'sync'>> & {
  glow?: boolean | Partial<RGBKunGlowOptions>
  interaction?: false | Partial<RGBKunInteractionOptions>
  sync?: false | string | Partial<RGBKunSyncOptions>
}
export type RGBKunState = 'playing' | 'paused' | 'destroyed'

export interface RGBKunController {
  readonly element: HTMLElement
  update(options: RGBKunUpdate): void
  play(): void
  pause(): void
  destroy(): void
  getState(): RGBKunState
}

export interface ResolvedRGBKunOptions {
  surface: RGBKunSurface
  palette: readonly string[]
  stops: readonly RGBKunColorStop[]
  ambient: Required<RGBKunAmbientOptions>
  interpolation: RGBKunInterpolation
  radius: number | null
  motion: RGBKunMotion
  direction: RGBKunDirection
  duration: number
  speed: number
  thickness: number
  length: string
  placement: RGBKunPlacement
  align: RGBKunAlign
  autoPause: boolean
  intensity: number
  glow: false | Required<Omit<RGBKunGlowOptions, 'spread'>> & { resolvedDirection: 'both' | RGBKunProjectedDirection }
  zIndex: number
  interaction: false | Required<RGBKunInteractionOptions>
  sync: false | Required<RGBKunSyncOptions>
}

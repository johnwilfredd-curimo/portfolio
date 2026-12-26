import { useEffect, useRef } from 'react'
import type { Engine } from '../stage/engine'
import { onTheme } from './theme'
import { calm, cover, tick } from './ticker'

const root = document.documentElement
export const stageOff = () => root.dataset.stage === 'off'

let starting: Promise<Engine | null> | undefined
/** The one drawing engine, started the first time something needs it. null when this device cannot run it. */
export const engine = () =>
  (starting ??= import('../stage/engine')
    .then((m) => m.Engine.start())
    .catch((error) => (console.warn('The 3D scenes are off:', error), null))
    .then((made) => {
      root.dataset.stage = made ? 'on' : 'off'
      // the graphics card can take its memory back; the still pictures then stand in
      made?.canvas.addEventListener('webglcontextlost', () => (root.dataset.stage = 'off'))
      return made
    }))

/** Drawing gets coarser while frames arrive late, and stops if that is not enough. */
const quality = { scale: 1, gaps: [] as number[], slow: 0, off: false }
function judge(ms: number) {
  const { gaps } = quality
  gaps.push(ms)
  if (gaps.length < 40) return
  // the middle value, so that one long pause does not count as a slow device
  const usual = gaps.sort((a, b) => a - b)[20]
  quality.gaps = []
  if (usual < 22) quality.slow = 0
  else if (++quality.slow > 1) {
    quality.slow = 0
    if (quality.scale > 0.5) quality.scale = Math.max(0.45, quality.scale * 0.8)
    else if (usual > 80) {
      quality.off = true
      root.dataset.stage = 'off'
    }
  }
}

export type Stage = {
  engine: Engine
  out: CanvasRenderingContext2D
  canvas: HTMLCanvasElement
  /** pixels to draw */
  w: number
  h: number
  /** pixels to draw for each pixel of the page */
  ratio: number
  t: number
  dt: number
  /** draw one good picture; nothing will move */
  still: boolean
}

let drawn = 0

/** Draws a scene into a canvas while it is on screen. */
export function useStage(draw: (stage: Stage) => void, { most = 2_100_000, margin = '0px', over = false } = {}) {
  const ref = useRef<HTMLCanvasElement>(null), latest = useRef(draw), again = useRef<() => void>(undefined)
  useEffect(() => {
    latest.current = draw
    // with reduced motion nothing else would show what has changed
    if (calm()) again.current?.()
  })
  useEffect(() => {
    const canvas = ref.current!, out = canvas.getContext('2d')!
    let stop: (() => void) | undefined, made: Engine | null = null, seen = false, gone = false, scale = 0
    const size = () => {
      const { clientWidth: w, clientHeight: h } = canvas
      const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(most / Math.max(1, w * h))) * quality.scale
      const pw = Math.max(16, Math.round(w * ratio)), ph = Math.max(16, Math.round(h * ratio))
      if (canvas.width !== pw || canvas.height !== ph) Object.assign(canvas, { width: pw, height: ph })
      scale = quality.scale
      return pw / Math.max(1, w)
    }
    let ratio = 1
    const paint = (t: number, dt: number, still: boolean) => {
      if (!made || made.lost || quality.off) return
      if (scale !== quality.scale) ratio = size()
      latest.current({ engine: made, out, canvas, w: canvas.width, h: canvas.height, ratio, t, dt, still })
      canvas.dataset.on = ''
    }
    const wake = () => {
      stop?.()
      stop = undefined
      if (!made || !seen || gone) return
      if (calm()) return paint(2.4, 0, true)
      stop = tick(({ t, dt }) => {
        if (cover.on && !over) return
        paint(t, dt, false)
        if (t !== drawn) judge(dt * 1000)
        drawn = t
      })
    }
    again.current = () => void (made && seen && paint(2.4, 0, true))
    const sizes = new ResizeObserver(() => {
      ratio = size()
      if (calm()) again.current?.()
    })
    const sight = new IntersectionObserver(
      ([entry]) => {
        seen = entry.isIntersecting
        if (seen && !made) void engine().then((e) => ((made = e), wake()))
        else wake()
      },
      { rootMargin: margin },
    )
    sizes.observe(canvas)
    sight.observe(canvas)
    const look = onTheme(() => calm() && again.current?.())
    return () => {
      gone = true
      look()
      stop?.()
      sizes.disconnect()
      sight.disconnect()
    }
  }, [margin, most, over])
  return ref
}

/** Where the pointer looks through a camera: a line into the scene, or null while it is elsewhere. */
export { ray } from '../stage/math'

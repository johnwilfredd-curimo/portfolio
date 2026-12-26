import { useSyncExternalStore } from 'react'
import { page } from '../stage/air'
import { hex, plain } from '../stage/colour'
import { calm, tick } from './ticker'

const KEY = 'theme'
const root = document.documentElement
const listeners = new Set<() => void>()
/** index.html has already set the look before the first picture; dark unless light was chosen on an earlier visit */
const light = () => root.dataset.theme === 'light'
/** a phone colours its own bar like the page */
const bar = () => document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light() ? hex(plain(page()).night) : '#09090b')
bar()

/** 0 in the dark look, 1 in the light one. When it changes, the scenes pass through everything in between. */
export const day = { now: light() ? 1 : 0 }

export const onTheme = (f: () => void) => {
  listeners.add(f)
  return () => void listeners.delete(f)
}
export const useLight = () => useSyncExternalStore(onTheme, light)

let stop: (() => void) | undefined
/** where the look is going: <html> says it only once the change has begun */
let bright = light()
export function toggleTheme() {
  bright = !bright
  const next = bright ? 'light' : 'dark', goal = bright ? 1 : 0
  const change = () => {
    root.dataset.theme = next
    bar()
    listeners.forEach((f) => f())
  }
  try {
    localStorage.setItem(KEY, next)
  } catch {
    // private windows may refuse; the switch still works for this visit
  }
  stop?.()
  const calmly = calm()
  // one picture of the old look fades into the new one: far less work than new colours in every frame
  if (!calmly && 'startViewTransition' in document) {
    const fade = document.startViewTransition(() => {
      day.now = goal
      change()
    })
    // a second switch before the first has ended skips it, which is fine
    fade.ready.catch(() => {})
    return
  }
  if (calmly) day.now = goal
  else
    stop = tick(({ dt }) => {
      day.now += (goal - day.now) * Math.min(1, dt * 5)
      if (Math.abs(goal - day.now) > 0.004) return
      day.now = goal
      stop?.()
    })
  change()
}

/** An object's colour for thin lines on the page beside it: lighter in the dark, deeper in the light. */
export const tint = (hex: string) => {
  const n = parseInt(hex.slice(1), 16), v = (c: number) => Math.round((c + (255 - c) * 0.28) * (1 - day.now) + c * 0.5 * day.now)
  return `rgb(${v(n >> 16)} ${v((n >> 8) & 255)} ${v(n & 255)})`
}

/** The colour of the thin lines, marks and numbers on top of the scenes: white in the dark, ink in the light. */
export const ink = () => {
  const v = (dark: number, bright: number) => Math.round(dark + (bright - dark) * day.now)
  return `rgb(${v(255, 17)} ${v(255, 20)} ${v(255, 27)})`
}

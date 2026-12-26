import { useSyncExternalStore } from 'react'
import { bake, loops, once, RATE, seamless, type Loop, type Once } from './recipes'

const KEY = 'jc-sound'
const read = () => {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}
const wants = () => read() !== 'off'
const names = Object.keys(once) as Once[]
const ambience: Partial<Record<Loop, number>> = { wind: 0.34, room: 0.28 }
/** how loud the single sounds are next to the wind and the music */
const SINGLE = 0.6
/* slow chords: D, B minor, G and A, each with added notes */
const chords = [[146.83, 220, 329.63, 369.99], [123.47, 185, 293.66, 440], [98, 146.83, 246.94, 369.99], [110, 164.81, 277.18, 493.88]]

class Sound {
  /** on from the start; browsers hold it back until the first tap, click or key */
  on = wants()
  private ctx?: AudioContext
  private master!: GainNode
  private kept = new Map<Once, AudioBuffer>()
  /** the long sounds that go round */
  private beds = new Map<Loop, AudioBuffer>()
  private baking?: Promise<void>
  private running = new Map<Loop, GainNode>()
  private listeners = new Set<() => void>()
  private chord = 0
  private clock = 0
  private last = new Map<string, number>()
  private wanted = new Map<Loop, number>()
  private watch = 0
  private asked = new Map<Once, { how: Parameters<Sound['play']>[1]; at: number }>()

  subscribe = (f: () => void) => {
    this.listeners.add(f)
    return () => void this.listeners.delete(f)
  }
  state = () => this.on

  private set(on: boolean) {
    this.on = on
    this.listeners.forEach((f) => f())
  }

  toggle() {
    const on = !this.on
    try {
      localStorage.setItem(KEY, on ? 'on' : 'off')
    } catch {
      // private windows may refuse; the switch still works for this visit
    }
    if (on) void this.start()
    else this.stop()
  }
  /** Make the sounds ahead of time, one by one, so that the first tap is already heard and does not have to wait for them. */
  private bake() {
    return (this.baking ??= (async () => {
      for (const name of [...(['hover', 'press', 'brief', 'click', 'strike', 'enter', 'text'] as Once[]), ...names]) {
        if (this.kept.has(name)) continue
        this.kept.set(name, await bake(once[name], 7 + names.indexOf(name) * 13))
        const asked = this.asked.get(name)
        if (this.live && asked && performance.now() - asked.at < 600) this.play(name, asked.how)
      }
      for (const name of Object.keys(loops) as Loop[]) this.beds.set(name, await bake(loops[name], 5, true))
    })())
  }

  private live = false
  private async start() {
    const ctx = (this.ctx ??= new AudioContext({ sampleRate: RATE })), first = !this.master
    void ctx.resume()
    if (!this.on) this.set(true)
    // the name at the top flickers when the sound comes alive
    else if (first) this.listeners.forEach((f) => f())
    if (first) {
      this.master = ctx.createGain()
      this.master.gain.value = 0
      const guard = ctx.createDynamicsCompressor()
      guard.threshold.value = -10
      this.master.connect(guard).connect(ctx.destination)
    }
    this.live = true
    this.master.gain.cancelScheduledValues(ctx.currentTime)
    this.master.gain.setTargetAtTime(0.85, ctx.currentTime, first ? 0.01 : 0.25)
    this.music()
    clearInterval(this.watch)
    // a section that has left the screen no longer asks for its sound
    this.watch = window.setInterval(() => {
      for (const [name, at] of this.wanted) {
        if (performance.now() - at < 260) continue
        this.running.get(name)?.gain.setTargetAtTime(0, ctx.currentTime, 0.25)
        this.wanted.delete(name)
      }
    }, 200)
    if (!first) return
    await this.bake()
    for (const [name, bed] of this.beds) {
      const source = ctx.createBufferSource(), level = ctx.createGain()
      source.buffer = seamless(ctx, bed)
      source.loop = true
      level.gain.setValueAtTime(0, ctx.currentTime)
      level.gain.linearRampToValueAtTime(ambience[name] ?? 0, ctx.currentTime + 2)
      source.connect(level).connect(this.master)
      source.start()
      this.running.set(name, level)
    }
  }

  private stop() {
    this.set(false)
    this.live = false
    clearTimeout(this.clock)
    clearInterval(this.watch)
    if (!this.ctx) return
    this.master?.gain.cancelScheduledValues(this.ctx.currentTime)
    this.master?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12)
    setTimeout(() => this.on || void this.ctx?.suspend(), 700)
  }

  /** long soft chords, one after another */
  private music() {
    clearTimeout(this.clock)
    const { ctx } = this
    if (!ctx || !this.on) return
    const now = ctx.currentTime, low = ctx.createBiquadFilter(), notes = chords[this.chord++ % chords.length]
    low.type = 'lowpass'
    low.frequency.setValueAtTime(420, now)
    low.frequency.linearRampToValueAtTime(1500, now + 6)
    low.frequency.linearRampToValueAtTime(380, now + 14)
    low.connect(this.master)
    notes.forEach((f, i) => {
      for (const off of [-3, 4]) {
        const o = ctx.createOscillator(), g = ctx.createGain()
        o.type = i ? 'triangle' : 'sine'
        o.frequency.value = f
        o.detune.value = off
        g.gain.setValueAtTime(0, now)
        g.gain.linearRampToValueAtTime([0.036, 0.021, 0.015, 0.009][i], now + 4 + i)
        g.gain.linearRampToValueAtTime(0, now + 14.5)
        o.connect(g).connect(low)
        o.start(now)
        o.stop(now + 15)
      }
    })
    this.clock = window.setTimeout(() => this.music(), 10500)
  }

  /** gap: do not repeat within so many seconds */
  play(name: Once, { gain = 1, rate = 1, pan = 0, gap = 0.03, late = 0 } = {}) {
    // the three beeps take turns, so they count as one
    const { ctx } = this, buffer = this.kept.get(name), kind = name.startsWith('beep') ? 'beep' : name
    if (this.live && !buffer) this.asked.set(name, { how: { gain, rate, pan, late }, at: performance.now() })
    if (!this.live || !ctx || !buffer || ctx.currentTime - (this.last.get(kind) ?? -9) < gap) return
    this.last.set(kind, ctx.currentTime)
    const source = ctx.createBufferSource(), level = ctx.createGain(), side = ctx.createStereoPanner()
    source.buffer = buffer
    source.playbackRate.value = rate
    level.gain.value = gain * SINGLE
    side.pan.value = Math.max(-1, Math.min(1, pan))
    source.connect(level).connect(side).connect(this.master)
    source.start(ctx.currentTime + late)
  }
  private turned = 0
  /** letters turning over, wherever that happens. One word at a time; a word of a few letters is sooner done */
  turn(letters: number) {
    const now = performance.now()
    if (now - this.turned < 100) return
    this.turned = now
    this.play(letters > 4 ? 'hover' : 'brief', { gain: 0.8, gap: 0 })
  }
  /** how loud something that keeps going is, 0 to 1 */
  level(name: Loop, value: number) {
    const g = this.running.get(name)
    if (!g || !this.ctx || !this.live) return
    this.wanted.set(name, performance.now())
    g.gain.setTargetAtTime(value * 0.9, this.ctx.currentTime, 0.09)
  }

  constructor() {
    document.addEventListener('visibilitychange', () => {
      if (!this.live) return
      if (document.hidden) void this.ctx?.suspend()
      else void this.ctx?.resume()
    })
    if (!this.on) return
    const events = ['pointerdown', 'pointerup', 'keydown'] as const
    const begin = (e: Event) => {
      // the switch itself decides about sound, and a finger only counts once it is lifted
      if (e.target instanceof Element && e.target.closest('.sound')) return end()
      if (navigator.userActivation && !navigator.userActivation.isActive) return
      end()
      if (this.on) void this.start()
    }
    const end = () => events.forEach((name) => removeEventListener(name, begin))
    events.forEach((name) => addEventListener(name, begin))
    const early = async () => {
      await this.bake()
      // opening the sound device takes longer than a picture may; it stays silent until the first tap
      if (this.on) this.ctx ??= new AudioContext({ sampleRate: RATE })
    }
    if ('requestIdleCallback' in window) requestIdleCallback(early, { timeout: 6000 })
    else setTimeout(early, 3000)
  }
}

export const sound = new Sound()
export const useSound = () => useSyncExternalStore(sound.subscribe, sound.state)
type Point = { pointerType: string; currentTarget: Element }
const letters = (e: Point) => e.currentTarget.textContent!.trim().length
/** the small sounds of links and buttons */
export const touch = {
  onPointerEnter: (e: Point) => e.pointerType === 'mouse' && sound.turn(letters(e)),
  onPointerDown: (e: Point) => {
    sound.play('press', { gain: 0.7 })
    // a finger does not hover, so the letters turn over while it is down
    if (e.pointerType !== 'mouse') sound.turn(letters(e))
  },
}

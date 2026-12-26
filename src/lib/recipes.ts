/* Every sound on the page is made here, in the browser, when sound is first switched on. No recordings are used. */

export type Once = 'name' | 'text' | 'beepA' | 'beepB' | 'beepC' | 'hover' | 'brief' | 'press' | 'click' | 'enter' | 'leave' | 'land' | 'strike' | 'burst'
export type Loop = 'blocks' | 'glass' | 'rings' | 'dust' | 'wind' | 'room'

export const RATE = 44100

function white(ctx: BaseAudioContext, seconds: number, seed = 1) {
  const buffer = ctx.createBuffer(1, Math.ceil(seconds * RATE), RATE), data = buffer.getChannelData(0)
  let a = seed * 7919
  for (let i = 0; i < data.length; i++) {
    a = (Math.imul(a, 1664525) + 1013904223) | 0
    data[i] = a / 2147483648
  }
  return buffer
}

class Desk {
  roll: () => number
  readonly ctx: OfflineAudioContext
  readonly out: AudioNode
  constructor(ctx: OfflineAudioContext, seed: number) {
    this.ctx = ctx
    this.out = ctx.destination
    let a = seed
    this.roll = () => {
      a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff
      return a / 0x7fffffff
    }
  }
  /** a gain that rises, holds and falls away */
  shape(at: number, up: number, peak: number, down: number, to: AudioNode = this.out) {
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0, 0)
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(peak, at + up)
    g.gain.exponentialRampToValueAtTime(0.0001, at + up + down)
    g.gain.setValueAtTime(0, at + up + down + 0.001)
    g.connect(to)
    return g
  }
  tone(type: OscillatorType, from: number, to: number, at: number, up: number, peak: number, down: number, out?: AudioNode) {
    const o = this.ctx.createOscillator()
    o.type = type
    o.frequency.setValueAtTime(from, at)
    o.frequency.exponentialRampToValueAtTime(to, at + up + down)
    o.connect(this.shape(at, up, peak, down, out))
    o.start(at)
    o.stop(at + up + down + 0.01)
  }
  filter(type: BiquadFilterType, f: number, q = 0.8, to: AudioNode = this.out) {
    const b = this.ctx.createBiquadFilter()
    b.type = type
    b.frequency.value = f
    b.Q.value = q
    b.connect(to)
    return b
  }
  noise(to: AudioNode, at = 0, length = this.ctx.length / RATE, seed = 3) {
    const n = this.ctx.createBufferSource()
    n.buffer = white(this.ctx, Math.min(length + 0.1, 4), seed)
    n.loop = true
    n.connect(to)
    n.start(at)
    n.stop(at + length)
  }
  /** a clear ping with its octave above it */
  ping(f: number, at: number, peak: number, fall: number) {
    this.tone('sine', f, f * 0.99, at, 0.002, peak, fall)
    this.tone('sine', f * 2, f * 1.98, at, 0.002, peak * 0.4, fall * 0.7)
  }
  /** a short burst of filtered noise */
  puff(type: BiquadFilterType, f: number, q: number, at: number, up: number, peak: number, down: number, out?: AudioNode) {
    this.noise(this.filter(type, f, q, this.shape(at, up, peak, down, out)), at, up + down, 1 + Math.floor(this.roll() * 90))
  }
  /**
   * Letters turning over: splinters of ice, unevenly spaced, some in pairs, most of them faint, with a thin fizz under them.
   * pitch: where most of it sits. swell: how loud the loudest may be along the way.
   */
  crackle(from: number, to: number, gap: number, pitch: number, swell: (k: number) => number) {
    // the filter takes away the soft thump that a tone makes when it starts at once
    const { roll } = this, high = this.filter('highpass', 1900, 0.7, this.filter('highpass', 1200))
    this.puff('bandpass', pitch * 0.9, 0.5, from, (to - from) * 0.45, 0.05, (to - from) * 1.1)
    for (let at = from; at < to; ) {
      const loud = swell((at - from) / (to - from)) * (0.08 + 0.92 * roll() ** 2.3), long = 0.014 + 0.075 * roll() ** 2, body = roll() < 0.5
      // many short tones at once, none of them loud enough to be heard as a note
      for (let i = 0; i < 16; i++) {
        const f = Math.min(body && i < 6 ? 2000 + roll() * 2800 : pitch * 2 ** ((roll() + roll() - 1) * 0.95), 19500)
        this.tone('sine', f, f * 0.985, at + roll() * 0.0008, 0.0004, loud * (0.03 + 0.1 * roll()), long * (0.35 + 0.9 * roll()), high)
      }
      this.puff('highpass', 3000, 0.6, at, 0.0004, loud * 0.2, long * 0.6)
      at += roll() < 0.38 ? 0.0055 + roll() * 0.005 : gap * (0.7 + roll() * 0.66)
    }
  }
  /** a soft tail, like a large empty hall */
  hall(seconds: number, wet: number) {
    const tail = this.ctx.createConvolver(), ir = this.ctx.createBuffer(1, seconds * RATE, RATE), d = ir.getChannelData(0), n = white(this.ctx, seconds, 17).getChannelData(0)
    let low = 0
    for (let i = 0; i < d.length; i++) {
      const k = i / d.length
      low += (n[i] - low) * (0.5 - 0.42 * k)
      d[i] = low * (1 - k) ** 3
    }
    tail.buffer = ir
    const g = this.ctx.createGain()
    g.gain.value = wet
    tail.connect(g).connect(this.out)
    const bus = this.ctx.createGain()
    bus.connect(this.out)
    bus.connect(tail)
    return bus
  }
}

/** seconds, how loud its highest point is, what it is made of, and which of its random patterns sounds best */
export const once: Record<Once, [seconds: number, peak: number, make: (d: Desk) => void, seed?: number]> = {
  // the name flickering on: the same crackle, over in half a second, and a long breath after it
  name: [1.1, 0.12, (d) => {
    d.crackle(0.05, 0.47, 0.024, 9600, (k) => 0.1 + 0.9 * Math.exp(-(((k - 0.4) / 0.27) ** 2)))
    d.puff('bandpass', 9400, 0.7, 0.08, 0.1, 0.012, 0.6)
  }, 60],
  // letters counting down to the right one, and two soft notes when they are there
  text: [1.3, 0.16, (d) => {
    d.crackle(0.008, 1.04, 0.023, 12300, (k) => 0.95 - 0.5 * k)
    d.tone('sine', 590, 588, 0.88, 0.012, 0.09, 0.2)
    d.tone('sine', 450, 448, 1, 0.012, 0.1, 0.26)
  }, 61],
  beepA: [0.9, 0.26, (d) => [0, 0.09, 0.27, 0.36].forEach((at, i) => d.ping([4650, 6980, 4650, 4180][i], at, 0.045, 0.05))],
  beepB: [0.9, 0.26, (d) => [0, 0.06, 0.12, 0.4].forEach((at, i) => d.ping([5230, 5230, 6980, 3490][i], at, 0.04, 0.045))],
  beepC: [0.9, 0.26, (d) => [0, 0.14, 0.2, 0.26, 0.5].forEach((at, i) => d.ping([6980, 4650, 4650, 5580, 6980][i], at, 0.036, 0.04))],
  // a word turning over, letter by letter: next to nothing at first, then two short rises
  hover: [0.5, 0.14, (d) => d.crackle(0.054, 0.45, 0.026, 9900, (k) => 0.14 + 0.86 * Math.max(Math.exp(-(((k - 0.32) / 0.14) ** 2)) * 0.8, Math.exp(-(((k - 0.6) / 0.12) ** 2)))), 47],
  press: [0.5, 0.34, (d) => {
    d.puff('bandpass', 2600, 1.2, 0, 0.002, 0.2, 0.03)
    d.tone('sine', 1318, 1046, 0.01, 0.003, 0.06, 0.16)
    d.tone('sine', 196, 130, 0, 0.003, 0.18, 0.12)
    d.puff('highpass', 6000, 0.7, 0.09, 0.002, 0.05, 0.03)
  }],
  // glass, struck once
  click: [1.7, 0.78, (d) => {
    const hall = d.hall(1.3, 0.3)
    d.puff('highpass', 3500, 0.7, 0, 0.001, 0.4, 0.012, hall)
    ;[[2637, 0.09, 0.5], [3951, 0.07, 0.36], [6272, 0.05, 0.24], [8869, 0.035, 0.15], [11175, 0.02, 0.1]].forEach(([f, g, s]) => d.tone('sine', f, f * 0.998, 0.001, 0.002, g, s, hall))
    d.tone('sine', 150, 74, 0, 0.003, 0.24, 0.16, hall)
  }],
  // going into the ice: air drawn in, then a low door closing
  enter: [4.4, 0.86, (d) => {
    const hall = d.hall(2.6, 0.5), swell = d.shape(0, 1.05, 0.34, 0.9, hall), sweep = d.filter('lowpass', 160, 1.4, swell)
    sweep.frequency.setValueAtTime(160, 0)
    sweep.frequency.exponentialRampToValueAtTime(2600, 1.05)
    sweep.frequency.exponentialRampToValueAtTime(240, 1.9)
    d.noise(sweep, 0, 2)
    ;[[146.8, 0.1], [220, 0.075], [440, 0.05], [659.3, 0.022]].forEach(([f, g], i) => d.tone('triangle', f, f, 0.12 * i, 1 - 0.1 * i, g, 2.2, hall))
    d.tone('sine', 96, 34, 1.02, 0.012, 0.62, 1.5, hall)
    d.puff('lowpass', 380, 0.7, 1.02, 0.006, 0.4, 0.3, hall)
    for (let i = 0; i < 16; i++) d.puff('bandpass', 2800 + d.roll() * 5200, 5, 0.95 + d.roll() * 0.7, 0.001, 0.05 + d.roll() * 0.07, 0.02, hall)
  }],
  // coming back out: the same air, let go
  leave: [2.4, 0.55, (d) => {
    const hall = d.hall(1.6, 0.4), breath = d.filter('bandpass', 5200, 0.8, d.shape(0, 0.55, 0.2, 1.2, hall))
    breath.frequency.setValueAtTime(5200, 0)
    breath.frequency.exponentialRampToValueAtTime(620, 1.4)
    d.noise(breath, 0, 1.8)
    d.tone('sine', 58, 98, 0, 0.5, 0.07, 0.9, hall)
    d.tone('triangle', 440, 293.7, 0.1, 0.35, 0.035, 0.9, hall)
  }],
  // a small block set down
  land: [0.4, 0.42, (d) => {
    d.puff('bandpass', 1900, 1.6, 0, 0.001, 0.26, 0.018)
    d.tone('sine', 988, 960, 0, 0.002, 0.05, 0.14)
    d.tone('sine', 220, 150, 0, 0.002, 0.16, 0.07)
  }],
  // the whole chip jumps
  strike: [2.6, 0.86, (d) => {
    const hall = d.hall(1.8, 0.45)
    d.tone('sine', 128, 36, 0, 0.004, 0.6, 1.1, hall)
    d.puff('lowpass', 900, 0.7, 0, 0.002, 0.45, 0.14, hall)
    for (let i = 0; i < 46; i++) d.puff('bandpass', 500 + d.roll() * 2100, 2.4, 0.05 + d.roll() ** 1.4 * 1.1, 0.001, (0.05 + d.roll() * 0.13) * (1 - i / 70), 0.012 + d.roll() * 0.03, hall)
  }],
  // a figure of grains that flies apart and gathers again
  burst: [2, 0.6, (d) => {
    const hall = d.hall(1.4, 0.4), rush = d.filter('bandpass', 700, 0.7, d.shape(0, 0.16, 0.5, 1.25, hall))
    rush.frequency.setValueAtTime(700, 0)
    rush.frequency.exponentialRampToValueAtTime(5200, 0.22)
    rush.frequency.exponentialRampToValueAtTime(1300, 1.5)
    d.noise(rush, 0, 1.6)
    d.tone('sine', 112, 44, 0, 0.006, 0.42, 0.55, hall)
    for (let i = 0; i < 70; i++) d.tone('sine', 3800 + d.roll() * 5400, 3600, 0.03 + d.roll() ** 1.6 * 1.35, 0.001, 0.012 + d.roll() * 0.03, 0.012, hall)
  }],
  // the same for a word of a few letters
  brief: [0.31, 0.12, (d) => d.crackle(0.052, 0.26, 0.022, 9900, (k) => 0.12 + 0.88 * Math.exp(-(((k - 0.58) / 0.25) ** 2))), 40],
}

/** seconds, how loud it is on average, and what it is made of */
export const loops: Record<Loop, [seconds: number, level: number, make: (d: Desk) => void]> = {
  // stone sliding on stone
  blocks: [8, 0.11, (d) => {
    d.noise(d.filter('lowpass', 150, 0.9, d.filter('highpass', 40)), 0, 8, 5)
    for (const f of [86, 97]) {
      const o = d.ctx.createOscillator(), g = d.ctx.createGain()
      o.frequency.value = f
      g.gain.value = 0.07
      o.connect(g).connect(d.out)
      o.start()
    }
    for (let i = 0; i < 150; i++) d.puff('bandpass', 420 + d.roll() * 2300, 1.6, d.roll() * 7.9, 0.002, 0.03 + d.roll() ** 2 * 0.2, 0.012 + d.roll() * 0.05)
  }],
  // a finger along ice: a thin hiss full of splinters
  glass: [6, 0.075, (d) => {
    const slow = d.ctx.createGain(), sway = d.ctx.createOscillator(), amount = d.ctx.createGain()
    slow.gain.value = 0.05
    sway.frequency.value = 0.75
    amount.gain.value = 0.02
    sway.connect(amount).connect(slow.gain)
    sway.start()
    slow.connect(d.out)
    d.noise(d.filter('bandpass', 4800, 1.5, slow), 0, 6, 9)
    for (let i = 0; i < 380; i++) d.puff('bandpass', 3500 + d.roll() * 3400, 6, d.roll() * 5.9, 0.001, 0.03 + d.roll() ** 3 * 0.34, 0.006 + d.roll() * 0.028)
    for (let i = 0; i < 70; i++) d.tone('sine', 3700 + d.roll() * 2900, 3600, d.roll() * 5.8, 0.001, 0.006 + d.roll() * 0.012, 0.03 + d.roll() * 0.06)
  }],
  // two low notes that beat against each other
  rings: [6, 0.075, (d) => {
    for (const [f, g] of [[129.5, 0.16], [140, 0.12], [70, 0.16], [259, 0.03]]) {
      const o = d.ctx.createOscillator(), v = d.ctx.createGain()
      o.frequency.value = f
      v.gain.value = g
      o.connect(v).connect(d.out)
      o.start()
    }
    d.noise(d.filter('lowpass', 220, 0.8), 0, 6, 13)
  }],
  // thousands of grains in the air
  dust: [4, 0.05, (d) => {
    const g = d.ctx.createGain()
    g.gain.value = 0.05
    g.connect(d.out)
    d.noise(d.filter('bandpass', 5800, 1.1, g), 0, 4, 21)
    for (let i = 0; i < 260; i++) d.tone('sine', 3800 + d.roll() * 4800, 3600, d.roll() * 3.9, 0.001, 0.006 + d.roll() * 0.014, 0.01)
  }],
  wind: [14, 0.075, (d) => {
    const body = d.ctx.createGain(), low = d.filter('lowpass', 420, 0.6, body)
    body.gain.value = 0.3
    body.connect(d.out)
    for (let at = 0; at < 14; at += 1.75) {
      low.frequency.linearRampToValueAtTime(260 + d.roll() * 420, at + 1.7)
      body.gain.linearRampToValueAtTime(0.18 + d.roll() * 0.26, at + 1.7)
    }
    d.noise(low, 0, 14, 31)
    d.noise(d.filter('bandpass', 1150, 6, d.shape(3, 3.5, 0.03, 4)), 0, 14, 37)
  }],
  room: [10, 0.07, (d) => {
    const g = d.ctx.createGain()
    g.gain.value = 0.5
    g.connect(d.out)
    d.noise(d.filter('lowpass', 95, 0.7, g), 0, 10, 41)
    for (const [f, v] of [[54, 0.09], [65, 0.06], [108, 0.03]]) {
      const o = d.ctx.createOscillator(), a = d.ctx.createGain()
      o.frequency.value = f
      a.gain.value = v
      o.connect(a).connect(d.out)
      o.start()
    }
  }],
}

/** Makes a sound and sets how loud it is: by its highest point, or by its average when it goes on and on. */
export const bake = async ([seconds, loud, make, best]: [number, number, (d: Desk) => void, number?], seed: number, average = false) => {
  const ctx = new OfflineAudioContext(1, Math.ceil(seconds * RATE), RATE)
  make(new Desk(ctx, best ?? seed))
  const made = await ctx.startRendering(), data = made.getChannelData(0)
  let now = 0
  for (const v of data) now = average ? now + v * v : Math.max(now, Math.abs(v))
  const gain = loud / Math.max(average ? Math.sqrt(now / data.length) : now, 1e-6)
  for (let i = 0; i < data.length; i++) data[i] *= gain
  return made
}
/** lay the end of a loop over its start, so that it comes round without a click */
export function seamless(ctx: BaseAudioContext, from: AudioBuffer) {
  const over = Math.floor(RATE * 0.6), a = from.getChannelData(0), n = a.length - over, made = ctx.createBuffer(1, n, RATE), b = made.getChannelData(0)
  for (let i = 0; i < n; i++) b[i] = i < over ? a[i] * Math.sin((i / over) * 1.5708) + a[n + i] * Math.cos((i / over) * 1.5708) : a[i]
  return made
}

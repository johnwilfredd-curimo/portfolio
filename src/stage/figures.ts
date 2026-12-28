import { hue, mixHue, WHITE, type Blocks, type Hue, type Lamp } from './shot'
import { ETCH } from './etch'
import { clamp, dice, hash, inOut, mix, mixV, outBack, outExpo, smooth, spin, turn, type Quat, type V3 } from './math'

/** A small looping scene that acts out what a project does. */
export type Figure = {
  /** seconds in one run */
  loop: number
  /** when something lands, for the sound */
  beats: number[]
  /** wide scenes fit a landscape frame, the others a portrait one */
  wide?: boolean
  /** the colour of the light around it */
  tone: string
  draw(t: number, b: Blocks, lamps: Lamp[]): void
}

const X: V3 = [1, 0, 0]
const Y: V3 = [0, 1, 0]
const Z: V3 = [0, 0, 1]
/** 0 before a, 1 once d seconds have passed */
export const go = (t: number, a: number, d: number, ease: (v: number) => number = inOut) => ease(clamp((t - a) / d))
/** up at a, down again after b */
export const during = (t: number, a: number, b: number, soft = 0.25) => smooth(a, a + soft, t) * (1 - smooth(b, b + soft, t))
export const flash = (t: number, a: number, fall = 0.5) => (t < a ? 0 : Math.exp(-(t - a) / fall))
/** from one place to another over a hill */
const hop = (a: V3, b: V3, k: number, high: number): V3 => {
  const p = mixV(a, b, k)
  return [p[0], p[1] + 4 * high * k * (1 - k), p[2]]
}

/** a flat round shape, from squares turned around one another */
export function disc(b: Blocks, at: V3, radius: number, thick: number, q: Quat, o: Parameters<Blocks['add']>[2]) {
  for (let i = 0; i < 4; i++) b.add(at, [radius * 0.94, radius * 0.39, thick], { ...o, r: Math.min(thick, 0.03), q: turn(q, spin(Z, (i * Math.PI) / 4)) })
}
/** a sheet with lines of writing; written: how much is there, 0 to 1 */
function page(b: Blocks, at: V3, hx: number, hy: number, q: Quat, written: number, light = 0, lines = 5, own: Hue = WHITE) {
  b.hue = own
  b.add(at, [hx, hy, 0.035], { q, r: 0.03, tone: 0.5, seed: at[0] + 2, glow: light * 0.16 })
  for (let i = 0; i < lines; i++) {
    const k = clamp(written * lines - i), wide = hx * (i === lines - 1 ? 0.45 : 0.76) * k
    if (wide < 0.02) continue
    const [x, y, z] = [-hx * 0.76 + wide, hy * (0.68 - (1.36 * i) / (lines - 1)), 0.05]
    const c = q[3] === 1 ? [x, y, z] : place(q, [x, y, z])
    b.add([at[0] + c[0], at[1] + c[1], at[2] + c[2]], [wide, hy * 0.05, 0.012], { q, r: 0.01, tone: 0.1, glow: 0.7 + light * 1.7 + (k < 1 ? 1.6 : 0), hue: pale(own) })
  }
}
/** the same colour, nearly white: for writing on a coloured sheet */
const pale = (c: Hue): Hue => mixHue(c, WHITE, 0.72)
const place = (q: Quat, v: V3): V3 => {
  const [x, y, z, w] = q, u: V3 = [y * v[2] - z * v[1], z * v[0] - x * v[2], x * v[1] - y * v[0]]
  return [v[0] + 2 * (w * u[0] + y * u[2] - z * u[1]), v[1] + 2 * (w * u[1] + z * u[0] - x * u[2]), v[2] + 2 * (w * u[2] + x * u[1] - y * u[0])]
}

const TEAL = hue('#12c7ae'), MINT = hue('#8dfbe6'), CORAL = hue('#ff6a48'), SLATE = hue('#3b8fa8', 0.85)
const LEAF = hue('#7fa638'), GOLD = hue('#f3b233'), EMBER = hue('#e0562a'), LIME = hue('#c4ff62'), BARK = hue('#8a5a34'), GREEN = hue('#3fdc86')
const CLIMB = ['#5b62f5', '#9b4df0', '#e64bb4', '#ff6464', '#ffae38'].map((c) => hue(c))
const VIOLET = hue('#6c4bd1'), RED = hue('#ff4a5c'), BLUE = hue('#2f7dff'), SEA = hue('#25b99a'), AMBER = hue('#ffb02e'), CREAM = hue('#fff0cf', 0.5)
const ROYAL = hue('#3154dc'), SKY = hue('#2bb4f7'), LILAC = hue('#8f6bff'), ICE = hue('#cfe9ff', 0.5), DEEP = hue('#1f6f9e')
const FILES = ['#ff4f45', '#3b82f6', '#1fb870', '#f5b53a'].map((c) => hue(c))
const SWEETS = ['#ff6f9f', '#ff9560', '#ffd05a', '#6fdf9c', '#4fc3ff', '#8683ff', '#d57fff'].map((c) => hue(c))
const LANES = ['#1fc4ea', '#ffae2b', '#ff5490'].map((c) => hue(c))
const BOX = hue('#dd9c58'), RUST = hue('#c33b3b'), NAVY = hue('#2c55a8'), MOODS = ['#ff5555', '#ffc046', '#3bd685'].map((c) => hue(c))
const CRIMSON = hue('#ff2745'), INK = hue('#2b3d66', 0.9), PAINT = hue('#2166ee'), GLASS = hue('#41587f'), LAMPS = hue('#fff1c2'), SCAN = hue('#74f1ff'), ALARM = hue('#ff5a2b')
const BOOKS = ['#c9523a', '#e3a24c', '#35907f', '#4871ad', '#b9465f', '#6d9446', '#d9793a', '#7b5ca8'].map((c) => hue(c)), TILE = hue('#b8432f')

export const figures = {
  /** a phone rings, a voice answers, one slot in the calendar is taken */
  receptionist: {
    loop: 6,
    tone: '#12c7ae',
    beats: [0.15, 0.45, 0.75, 4],
    draw(t, b, lamps) {
      const ring = Math.sin(t * 52) * 0.05 * during(t, 0, 0.9, 0.1), lift = go(t, 0.9, 0.6)
      const q = turn(spin(Y, 0.35), spin(Z, -0.62 + ring + lift * 0.18)), at: V3 = [0, 0.98 + lift * 0.08, 0]
      const part = (v: V3, h: V3, r: number, extra?: Quat) => {
        const p = place(q, v)
        b.add([at[0] + p[0], at[1] + p[1], at[2] + p[2]], h, { q: extra ? turn(q, extra) : q, r, tone: 0.55, seed: 1.7 })
      }
      b.hue = TEAL
      part([0, 0.1, 0], [0.62, 0.105, 0.13], 0.1)
      for (const s of [-1, 1]) {
        part([s * 0.53, -0.08, 0], [0.2, 0.19, 0.19], 0.12, spin(Z, s * 0.16))
        part([s * 0.555, -0.28, 0], [0.15, 0.035, 0.15], 0.03, spin(Z, s * 0.16))
      }
      const speak = during(t, 1.3, 3.8, 0.3)
      for (let i = 0; i < 11; i++) {
        const x = (i - 5) * 0.145, wave = Math.abs(Math.sin(t * 7.1 + i * 1.9) * Math.sin(t * 3.3 + i * 0.7)) * (1 - Math.abs(i - 5) / 8)
        b.add([x, 0.05, 0.05], [0.036, 0.04 + 0.34 * wave * speak, 0.036], { r: 0.036, glow: 0.35 + 2.4 * speak * wave, tone: 0.5, hue: MINT })
      }
      lamps.push([0, 0.05, 0.4, 0.5, 1.6 * speak, MINT])
      const lean = spin(X, -0.5), taken = go(t, 3.9, 0.35, outBack) * (1 - go(t, 5.6, 0.3))
      for (let j = 0; j < 4; j++) {
        for (let i = 0; i < 5; i++) {
          const mine = i === 3 && j === 1, p = place(lean, [(i - 2) * 0.31, (1.5 - j) * 0.235, mine ? 0.1 * taken : 0])
          b.add([p[0], p[1] - 0.98, p[2] + 0.1], [0.138, 0.1, 0.045], { q: lean, r: 0.03, tone: mine ? 0.5 : 0.4, seed: i + j * 7, glow: mine ? taken * 2.2 : 0, hue: mine ? CORAL : j ? SLATE : TEAL })
        }
      }
      lamps.push([0.31, -0.8, 0.5, 0.45, 2.4 * taken, CORAL])
    },
  },

  /** a cacao pod turns while a ring of light reads it from end to end; then one of three lamps says how ripe it is */
  cacao: {
    loop: 7,
    wide: true,
    tone: '#f08a2a',
    beats: [0.6, 3.1, 5.2],
    draw(t, b, lamps) {
      const scan = t < 5.2 ? Math.cos((t / 5.2) * Math.PI * 2) * 1.2 : 1.2, done = flash(t, 5.2, 0.7), yaw = t * (Math.PI * 2 / 10 / 7) * 3
      // it lies on its side, with the stem on the left
      const lay = spin(Z, Math.PI / 2 + 0.1), at = (x: number, y: number, z: number): V3 => {
        const p = place(lay, [x, y, z])
        return [p[0], p[1] + 0.2, p[2]]
      }
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + yaw
        for (let j = 0; j < 13; j++) {
          const v = (j - 6) / 6.4, y = v * 1.22, r = 0.56 * (1 - Math.abs(v) ** 2.3) ** 0.72 * (1 - v * 0.14) + 0.02
          const slope = Math.atan2(-0.9 * v * Math.abs(v), 1), near = Math.exp(-(((y - scan) / 0.13) ** 2))
          const q = turn(lay, turn(spin(Y, a), spin(X, -slope)))
          // green at the stem, golden in the middle, red at its tip
          const ripe = clamp(0.5 - v * 0.62 + (hash(i * 7 + j * 3) - 0.5) * 0.3), own = ripe < 0.5 ? mixHue(LEAF, GOLD, ripe * 2) : mixHue(GOLD, EMBER, ripe * 2 - 1)
          b.add(at(Math.sin(a) * r, y, Math.cos(a) * r), [0.05 + r * 0.2, 0.105, 0.085], { q, r: 0.05, tone: 0.36 + 0.2 * hash(i * 13 + j), seed: hash(i * 5 + j), glow: near * 1.1 * (t < 5.2 ? 1 : 0) + done * 0.7, hue: own })
        }
      }
      b.add(at(0, 1.42, 0), [0.05, 0.16, 0.05], { q: turn(lay, spin(Z, 0.25)), r: 0.045, tone: 0.4, hue: BARK })
      if (t < 5.3) {
        for (let i = 0; i < 40; i++) {
          const a = (i / 40) * Math.PI * 2
          b.add(at(Math.sin(a) * 0.78, scan, Math.cos(a) * 0.78), [0.064, 0.014, 0.014], { q: turn(lay, spin(Y, a)), r: 0.014, glow: 3, hue: LIME })
        }
        const p = at(0.4, scan, 0.9)
        lamps.push([p[0], p[1], p[2], 0.5, 2, LIME])
      }
      // unripe, ripe, overripe: on the right, clear of the label on the card
      const say = smooth(5.2, 5.4, t) * (1 - smooth(6.6, 7, t))
      ;[LEAF, GOLD, EMBER].forEach((own, i) => b.add([0.64 + i * 0.34, -0.84, 0.3], [0.13, 0.035, 0.08], { r: 0.03, tone: 0.4, glow: i === 1 ? 0.03 + 2.4 * say : 0.03, hue: own }))
      lamps.push([0.98, -0.6, 0.6, 0.4, 1.6 * say, GOLD])
    },
  },

  /** a lead climbs five stages */
  stages: {
    loop: 6,
    tone: '#c04be0',
    beats: [0.9, 1.8, 2.7, 3.6, 4.5],
    draw(t, b, lamps) {
      const step = (i: number): V3 => [(i - 2) * 0.4, -1.15 + i * 0.36, 0]
      for (let i = 0; i < 5; i++) {
        const [x, y] = step(i), lit = flash(t, 0.9 * (i + 1), 0.8) + 0.25 * smooth(0.9 * (i + 1), 0.9 * (i + 1) + 0.2, t) * (1 - smooth(5.5, 5.9, t))
        const high = (y + 1.42) / 2
        b.hue = CLIMB[i]
        b.add([x, -1.42 + high, 0], [0.185, high, 0.42], { r: 0.035, tone: 0.3 + i * 0.045, seed: i + 0.4, etch: ETCH.plain, leak: 0.2 + lit * 0.4 })
        b.add([x, y + 0.02, 0], [0.15, 0.022, 0.38], { r: 0.02, tone: 0.4, glow: lit * 2.2 })
        if (lit > 0.05 && lamps.length < 4) lamps.push([x, y + 0.35, 0.3, 0.45, lit * 1.8, CLIMB[i]])
      }
      const at = clamp(t / 0.9, 0, 5), i = Math.floor(Math.min(at, 4.999)), k = inOut(clamp((at - i) * 1.35 - 0.35))
      const from: V3 = i ? step(i - 1) : [-1.35, -1.1, 0], p = hop([from[0], from[1] + 0.2, 0], [step(i)[0], step(i)[1] + 0.2, 0], k, 0.42)
      const gone = go(t, 5.1, 0.7)
      b.hue = CREAM
      b.add([p[0], p[1] + gone * 1.1, p[2]], [0.15, 0.15, 0.15].map((v) => v * (1 - gone)), { q: turn(spin(Y, 0.5), spin(X, k * Math.PI)), r: 0.04, tone: 0.7, glow: 0.5 + gone * 3 })
    },
  },

  /** one recording becomes two articles and a post */
  repurpose: {
    loop: 6.5,
    tone: '#ff4a5c',
    beats: [0.5, 1.7, 2.3, 2.9],
    draw(t, b, lamps) {
      const play = flash(t, 0.5, 0.6), fall = 1 - go(t, 6, 0.45)
      b.hue = VIOLET
      b.add([0, 0.92, 0], [0.74, 0.46, 0.08], { r: 0.07, tone: 0.36, seed: 2, etch: -1, q: spin(X, 0.06) })
      for (let i = 0; i < 9; i++) b.add([-0.15 + i * 0.045, 0.92, 0.11], [0.02, 0.215 * (1 - i / 8.6), 0.02], { r: 0.015, glow: 1.2 + play * 2.4, hue: RED })
      for (let i = 0; i < 14; i++) b.add([(i - 6.5) * 0.095, 0.58, 0.1], [0.034, 0.012, 0.012], { r: 0.01, glow: i / 14 < (t % 6.5) / 6.5 ? 1.6 : 0.16, hue: RED })
      lamps.push([0, 0.92, 0.6, 0.5, 1 + play * 2.5, RED])
      const spots: V3[] = [[-0.62, -0.62, 0], [0, -0.78, 0.12], [0.62, -0.62, 0]]
      spots.forEach((s, i) => {
        const start = 0.9 + i * 0.6, q = spin(Y, (1 - i) * 0.24), own = [AMBER, SEA, BLUE][i]
        const k = go(t, start, 0.8), lit = flash(t, start + 0.8, 0.9), written = go(t, start + 0.8, 1.9, (v) => v) * fall
        if (k > 0 && k < 1) {
          for (let n = 0; n < 6; n++) {
            const kk = clamp(k * 1.35 - n * 0.06), p = hop([0, 0.5, 0.1], [s[0], s[1] + 0.3, 0.12], kk, 0.12)
            b.add(p, [0.045 - n * 0.005, 0.045 - n * 0.005, 0.045 - n * 0.005], { r: 0.02, glow: 2.6 - n * 0.35, q: spin(Y, t * 4 + n), hue: own })
          }
        }
        if (i < 2) page(b, s, 0.265, 0.42, q, written, lit, 7, own)
        else {
          page(b, [s[0], s[1] - 0.2, s[2]], 0.265, 0.22, q, written, lit, 3, own)
          const top = place(q, [0, 0.27, 0])
          b.add([s[0] + top[0], s[1] + top[1], s[2] + top[2]], [0.265, 0.2, 0.035], { q, r: 0.03, tone: 0.45, glow: lit * 0.6 + written * 0.35, etch: -1 })
        }
      })
    },
  },

  /** missing details fly onto a contact card, which then goes to its lane */
  enrich: {
    loop: 6,
    tone: '#3d63ff',
    beats: [0.8, 1.25, 1.7, 3.5],
    draw(t, b, lamps) {
      const sent = go(t, 2.7, 0.8), done = flash(t, 3.5, 0.8), fade = 1 - go(t, 5.5, 0.4)
      const at: V3 = hop([0, 0.72, 0.1], [0, -0.42, 0.16], sent, 0.1), size = mix(1, 0.4, sent) * fade
      const q = spin(X, -0.06 + sent * -0.4)
      if (size > 0.02) {
        b.add(at, [0.78 * size, 0.46 * size, 0.05], { q, r: 0.05, tone: 0.45, seed: 4, glow: done * 0.4, hue: ROYAL })
        const p = place(q, [-0.5 * size, 0.1 * size, 0.09])
        b.add([at[0] + p[0], at[1] + p[1], at[2] + p[2]], [0.15 * size, 0.15 * size, 0.07 * size], { q, r: 0.15 * size, tone: 0.6, glow: 0.2, hue: AMBER })
        for (let i = 0; i < 4; i++) {
          const start = 0.35 + (i - 1) * 0.45, k = i ? go(t, start + 0.45, 0.3, outExpo) : 1, wide = [0.36, 0.42, 0.26, 0.38][i] * k * size
          if (wide > 0.01) {
            const v = place(q, [-0.2 * size + wide, (0.26 - i * 0.17) * size, 0.07])
            b.add([at[0] + v[0], at[1] + v[1], at[2] + v[2]], [wide, 0.035 * size, 0.02], { q, r: 0.015, glow: 0.75 + (i ? flash(t, start + 0.45, 0.5) * 2.6 : 0), hue: i ? AMBER : ICE })
          }
          if (i && t > start - 0.2 && t < start + 0.45) {
            for (let n = 0; n < 7; n++) {
              const side = n % 2 ? 1 : -1, kk = go(t, start - 0.2 + n * 0.02, 0.6), p = hop([side * (1.2 + hash(n + i) * 0.4), 1.4 - hash(n * 3 + i) * 1.8, 0.4], [-0.1 + n * 0.07, 0.98 - i * 0.17, 0.2], kk, 0.1)
              b.add(p, [0.03, 0.03, 0.03], { r: 0.012, glow: 2.2, hue: AMBER })
            }
          }
        }
      }
      for (let lane = -1; lane <= 1; lane++) {
        const mine = lane === 0, n = [2, 3, 4][lane + 1]
        b.hue = [SKY, CORAL, LILAC][lane + 1]
        b.add([lane * 0.62, -1.36, 0.1], [0.27, 0.05, 0.5], { r: 0.03, tone: 0.3, seed: lane + 5, etch: ETCH.arrow, glow: mine ? done * 0.8 : 0 })
        for (let i = 0; i < n; i++) b.add([lane * 0.62, -1.25 + i * 0.13, 0.1], [0.225, 0.042, 0.2], { r: 0.025, tone: 0.36 + 0.08 * hash(lane * 7 + i), seed: lane * 3 + i + 9, q: spin(Y, (hash(lane + i * 5) - 0.5) * 0.18), glow: mine ? done * 0.5 : 0 })
      }
      lamps.push([0, 0.8, 0.8, 0.6, 0.5 + 1.6 * during(t, 0.6, 2, 0.3), AMBER], [0, -0.7, 0.7, 0.5, done * 3, CORAL])
    },
  },

  /** twelve months of entries land as rows on one sheet, which is then ticked off */
  ledger: {
    loop: 7,
    tone: '#13b5ea',
    beats: [0.7, 1.1, 1.5, 1.9, 2.3, 2.7, 3.1, 3.5, 5.1],
    draw(t, b, lamps) {
      const q = spin(X, -0.1), out = 1 - go(t, 6.5, 0.4)
      b.add([0, -0.32, -0.05], [0.8, 1.02, 0.045], { q, r: 0.05, tone: 0.46, seed: 6, glow: flash(t, 5.1, 0.8) * 0.25, hue: DEEP })
      for (let i = 0; i < 12; i++) {
        const land = 0.7 + i * 0.27, a = (i / 12) * Math.PI * 2 + t * 0.7, k = go(t, land - 0.55, 0.55)
        const y = 0.86 - i * 0.152, home = place(q, [-0.6, y + 0.0, 0.07])
        const up: V3 = [Math.sin(a) * 0.62, 1.12 + Math.cos(a * 2) * 0.05, Math.cos(a) * 0.35], p = mixV(up, [home[0], home[1] - 0.32, home[2] - 0.05], k)
        const s = mix(0.105, 0.05, k)
        b.add(p, [s, s, mix(0.05, 0.02, k)], { q: k < 1 ? turn(spin(Y, a * (1 - k)), q) : q, r: 0.02, tone: 0.55, seed: i, glow: 0.16 + flash(t, land, 0.5) * 2 * out, hue: GOLD })
        for (let c = 0; c < 3; c++) {
          const kk = go(t, land + c * 0.08, 0.25, outExpo) * out
          if (kk < 0.03) continue
          const v = place(q, [-0.26 + c * 0.36, y, 0.06])
          b.add([v[0], v[1] - 0.32, v[2] - 0.05], [0.14 * kk, 0.036, 0.014], { q, r: 0.012, glow: 0.6 + flash(t, land + c * 0.08, 0.6) * 1.8, hue: c === 2 ? SKY : ICE })
        }
      }
      const tick = go(t, 4.8, 0.35, outBack) * out
      if (tick > 0.02) {
        b.hue = GREEN
        b.add([0.42, -0.42, 0.34], [0.15 * tick, 0.045, 0.045], { q: spin(Z, -0.8), r: 0.03, glow: 3 })
        b.add([0.66, -0.29, 0.34], [0.29 * tick, 0.045, 0.045], { q: spin(Z, 0.92), r: 0.03, glow: 3 })
      }
      lamps.push([0, 1.1, 0.5, 0.5, 1.3 - 1.3 * go(t, 3.6, 0.5), GOLD], [0.5, -0.3, 0.8, 0.6, 2.2 * tick, GREEN])
    },
  },

  /** files leave an envelope, are read, and each drops into its folder */
  sorter: {
    loop: 6.4,
    tone: '#ff4f45',
    beats: [1.5, 2.4, 3.3, 4.2],
    draw(t, b, lamps) {
      const open = go(t, 0.2, 0.5) * (1 - go(t, 5.6, 0.5)), ex: V3 = [0, 0.86, -0.1]
      b.add(ex, [0.72, 0.44, 0.06], { r: 0.04, tone: 0.6, seed: 8 })
      b.hue = FILES[0]
      for (const s of [-1, 1]) {
        const a = mix(-0.5, 0.42, open)
        b.add([s * 0.34, 0.86 + 0.25 + open * 0.2, 0], [0.4, 0.03, 0.03], { q: spin(Z, s * a), r: 0.02, glow: 1 })
        b.add([s * 0.36, 0.63, -0.02], [0.36, 0.014, 0.014], { q: spin(Z, s * -0.42), r: 0.012, glow: 0.7 })
      }
      for (let i = 0; i < 4; i++) {
        const start = 0.6 + i * 0.9, k = go(t, start, 0.35), read = during(t, start + 0.3, start + 0.5, 0.12), kk = go(t, start + 0.5, 0.4), slot: V3 = [0, -0.72 - i * 0.03, 0.42 - i * 0.3]
        const lit = flash(t, start + 0.9, 0.9)
        b.hue = FILES[i]
        // the folder: back, front and a tab
        b.add([0, -1.05, slot[2] - 0.05], [0.7, 0.3, 0.025], { r: 0.025, tone: 0.34 + i * 0.03, seed: i + 2, glow: lit * 0.12 })
        b.add([-0.45 + i * 0.3, -0.72, slot[2] - 0.05], [0.13, 0.07, 0.025], { r: 0.025, tone: 0.5, glow: 0.05 + lit * 2.6 })
        if (t < start || t > 6) continue
        const [w, h] = [[0.22, 0.3], [0.24, 0.24], [0.28, 0.2], [0.18, 0.28]][i], p = k < 1 ? mixV([0, 0.86, 0], [0, 0.36, 0.5], k) : hop([0, 0.36, 0.5], [slot[0] - 0.3 + i * 0.2, slot[1] - 0.1, slot[2] + 0.02], kk, 0.16)
        page(b, p, w, h, spin(X, kk * 0.12), 1, read * 1.3 + lit * 0.3, 4, FILES[i])
        if (read > 0.05) b.add([0, p[1] + mix(0.3, -0.3, go(t, start + 0.3, 0.35, (v) => v)), 0.6], [0.42, 0.01, 0.01], { r: 0.01, glow: 3.4 * read, hue: SCAN })
      }
      lamps.push([0, 0.36, 0.9, 0.5, 1.2, SCAN], [0, -0.5, 0.8, 0.5, 0.6])
    },
  },

  /** a blade cuts a glowing bar, slice by slice */
  slices: {
    loop: 6,
    tone: '#ff6f9f',
    beats: [0.75, 1.45, 2.15, 2.85, 3.55, 4.25],
    draw(t, b, lamps) {
      const cuts = 6, reset = go(t, 5.3, 0.6)
      b.add([0, -1.02, 0], [0.95, 0.07, 0.6], { r: 0.05, tone: 0.4, seed: 3, etch: ETCH.weave, hue: VIOLET })
      const cut = (i: number) => 0.75 + i * 0.7
      for (let i = 0; i < 7; i++) {
        // slices fall away from the right
        const n = 6 - i, x = -0.78 + i * 0.19, start = cut(n), k = n < cuts ? go(t, start + 0.05, 0.45, (v) => v * v) * (1 - reset) : 0
        const fall = k * 1.24, px = x + k * 0.17, py = -0.62 - k * 0.19
        b.hue = SWEETS[i]
        b.add([px, py, 0], [0.085, 0.33, 0.33], { q: spin(Z, -fall), r: 0.04, tone: 0.6, seed: i, glow: 0.12 + (n < cuts ? flash(t, start, 0.6) * 1.5 : 0), leak: 0 })
        b.add([px, py, 0], [0.09, 0.19, 0.19], { q: spin(Z, -fall), r: 0.04, glow: 0.9 + (n < cuts ? flash(t, start, 0.7) * 1.8 : 0) })
      }
      b.hue = WHITE
      const next = clamp(Math.floor((t - 0.4) / 0.7), 0, cuts - 1), local = t - 0.4 - next * 0.7, down = local < 0.35 ? inOut(clamp(local / 0.35)) : 1 - inOut(clamp((local - 0.4) / 0.28))
      const at = (n: number) => -0.78 + (6 - n) * 0.19 - 0.095
      const x = local > 0.45 && next < cuts - 1 ? mix(at(next), at(next + 1), inOut(clamp((local - 0.45) / 0.25))) : at(next), y = mix(0.5, -0.5, t > 5 ? 0 : clamp(down)), lean = spin(X, -0.1)
      b.add([x, y, 0.02], [0.014, 0.4, 0.62], { q: lean, r: 0.012, tone: 0.8, etch: -2 })
      b.add([x, y + 0.36, 0.84], [0.05, 0.085, 0.28], { q: lean, r: 0.04, tone: 0.3 })
      lamps.push([-0.3, -0.6, 0.6, 0.6, 1.2, SWEETS[1]], [x, -0.5, 0.4, 0.4, flash(local, 0.35, 0.2) * 3, SWEETS[clamp(6 - next, 0, 6)]])
    },
  },

  /** fifty orders split into three lines */
  fifty: {
    loop: 6.5,
    tone: '#ffae2b',
    beats: [2.9, 3.5, 4.1],
    draw(t, b, lamps) {
      const back = go(t, 5.7, 0.7)
      for (let i = 0; i < 50; i++) {
        const col = i % 10, row = Math.floor(i / 10), lane = i % 3, n = Math.floor(i / 3)
        const from: V3 = [(col - 4.5) * 0.165, 1.24 - row * 0.165, 0], to: V3 = [(lane - 1) * 0.6 + ((n % 3) - 1) * 0.155, -1.2 + Math.floor(n / 9) * 0.155, (Math.floor((n % 9) / 3) - 1) * 0.155]
        const start = 0.3 + (4 - row) * 0.42 + hash(i) * 0.3, k = clamp(go(t, start, 1) - back), neck: V3 = [(lane - 1) * 0.12, 0.05, 0.1]
        const p = k < 0.5 ? mixV(from, neck, inOut(k * 2)) : mixV(neck, to, inOut(k * 2 - 1))
        b.add(p, [0.062, 0.062, 0.062], { q: k > 0 && k < 1 ? spin([1, 1, 0], k * 6.28) : undefined, r: 0.018, tone: 0.5, seed: hash(i * 3), glow: 0.04 + 1.6 * Math.exp(-(((k - 0.5) / 0.16) ** 2)) + flash(t, 2.9 + lane * 0.6, 0.7) * 1.2 * (k >= 1 ? 1 : 0), hue: mixHue(ICE, LANES[lane], smooth(0.42, 0.6, k)) })
      }
      for (let lane = 0; lane < 3; lane++) {
        const lit = flash(t, 2.9 + lane * 0.6, 0.9)
        b.hue = LANES[lane]
        b.add([(lane - 1) * 0.6, -1.34, 0], [0.27, 0.05, 0.3], { r: 0.03, tone: 0.3, seed: lane, etch: ETCH.frame, glow: lit * 0.5 })
        lamps.push([(lane - 1) * 0.6, -0.8, 0.6, 0.4, lit * 2.2, LANES[lane]])
      }
      b.hue = WHITE
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2
        b.add([Math.sin(a) * 0.3, 0.05 + Math.cos(a) * 0.09, 0.1 + Math.cos(a) * 0.26], [0.062, 0.025, 0.025], { q: spin(Y, a), r: 0.02, glow: 0.5 + 1.8 * during(t, 0.6, 2.8, 0.4) })
      }
      lamps.push([0, 0.1, 0.5, 0.5, 1.6 * during(t, 0.6, 2.8, 0.4)])
    },
  },

  /** two streams join in pairs, then a switch sends each pair left or right */
  merge: {
    loop: 6,
    tone: '#8b5cf6',
    beats: [0.9, 1.9, 2.9, 3.9, 4.9, 5.9],
    draw(t, b, lamps) {
      const mid: V3 = [0, 0.1, 0]
      for (let i = 0; i < 9; i++) {
        const born = i - 3, age = t - born + 0.1, side = i % 2 ? 1 : -1
        if (age < 0 || age > 3.2) continue
        const join = go(age, 0, 1), leave = go(age, 1.15, 1), up = 1 - leave
        const fade = 1 - go(age, 2.7, 0.5), s = 0.13 * fade
        if (s < 0.01) continue
        for (const m of [-1, 1]) {
          const a = mixV([m * 0.78, 1.45, 0], [m * 0.13, mid[1], 0], join), z: V3 = [side * 0.55 + m * 0.13, -1.08, 0]
          const p = leave > 0 ? hop([m * 0.13, mid[1], 0], z, leave, 0.05) : a, lit = flash(age, 1, 0.5)
          if (m < 0) b.add(p, [s, s, s], { q: spin([1, 1, 0], join * 3.14 * up), r: 0.03, tone: 0.5, seed: i, glow: 0.05 + lit * 1.6, hue: BLUE })
          else b.add(p, [s, s, s], { r: s, tone: 0.5, seed: i, glow: 0.05 + lit * 1.6, hue: AMBER })
        }
        if (age > 0.95 && lamps.length < 2) lamps.push([0, 0.1, 0.5, 0.55, flash(age, 1, 0.4) * 3])
      }
      for (const m of [-1, 1]) {
        const tray = m > 0 ? SEA : LILAC
        b.add([m * 0.5, 0.86, -0.2], [0.03, 0.92, 0.03], { q: spin(Z, m * -0.46), r: 0.02, glow: 0.4, tone: 0.4, hue: m > 0 ? AMBER : BLUE })
        b.add([m * 0.36, -0.5, -0.2], [0.03, 0.6, 0.03], { q: spin(Z, m * 0.46), r: 0.02, glow: 0.4, tone: 0.4, hue: tray })
        const lit = [1.05, 3.05, 5.05].reduce((v, a) => Math.max(v, flash(t, a + (m > 0 ? 1 : 0) - 0.0, 0.7)), 0)
        b.add([m * 0.55, -1.3, 0], [0.4, 0.07, 0.36], { r: 0.04, tone: 0.32, seed: m + 3, etch: m > 0 ? ETCH.cross : ETCH.frame, glow: lit * 0.4, hue: tray })
      }
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2, v = place(spin(Z, a), [0, 0.32, 0])
        b.add([v[0] * 1.15, 0.1 + v[1] * 0.75, 0], [i % 2 ? 0.27 : 0.4, 0.035, 0.12], { q: spin(Z, a), r: 0.03, tone: 0.5, glow: 0.2, hue: ICE })
      }
    },
  },

  /** orders pass a check: good ones fill the table, the odd one out is turned away */
  gate: {
    loop: 6.6,
    tone: '#3fdc86',
    beats: [0.95, 1.85, 2.75, 3.65, 4.55],
    draw(t, b, lamps) {
      const clear = 1 - go(t, 6, 0.5), cells: V3[] = []
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) cells.push([(i - 1) * 0.47, -0.62 - j * 0.34, 0.1])
      const kept = [0, 1, 3, 4]
      let filled = 0
      const box = (p: V3, s: number, q: Quat, glow: number, seed: number, own = BOX) => {
        b.add(p, [s, s * 0.82, s], { q, r: 0.03, tone: 0.5, seed, glow, hue: own })
        b.add(p, [s * 0.2, s * 0.86, s * 1.03], { q, r: 0.01, tone: 0.6, glow: glow + 0.1, hue: CREAM })
      }
      const lit: number[] = Array(9).fill(0)
      for (let i = 0; i < 5; i++) {
        const start = 0.2 + i * 0.9, bad = i === 2, k = go(t, start, 0.75), kk = go(t, start + 0.75, 0.7)
        if (t < start) continue
        const gatePoint: V3 = [0, 0.45, 0.1]
        if (bad) {
          const p: V3 = kk > 0 ? [mix(0, 1.5, kk), 0.45 + 0.3 * kk - 1.6 * kk * kk, 0.1 + kk * 0.5] : mixV([0, 1.75, 0.1], gatePoint, k)
          if (kk < 1) box(p, 0.17 * (1 - go(t, start + 1.2, 0.25)), turn(spin(Z, -kk * 3), spin(Y, 0.5)), 0, 3, RUST)
          continue
        }
        const cell = cells[[0, 1, 4, 5][filled]]
        const p = kk > 0 ? hop(gatePoint, cell, kk, 0.12) : mixV([0, 1.75, 0.1], gatePoint, k)
        if (clear > 0.02) box(p, mix(0.17, 0.13, kk) * clear, spin(Y, 0.5 * (1 - kk)), flash(t, start + 0.75, 0.3) * 0.8, i)
        lit[[0, 1, 4, 5][filled]] = flash(t, start + 1.4, 0.7) + 0.25 * (kk >= 1 ? clear : 0)
        filled++
      }
      void kept
      cells.forEach((c, i) => b.add([c[0], c[1], -0.06], [0.215, 0.15, 0.04], { r: 0.03, tone: 0.44, seed: i, glow: lit[i] * 1.2, hue: NAVY }))
      const good = [0.95, 1.85, 3.65, 4.55].reduce((v, a) => Math.max(v, flash(t, a, 0.3)), 0), stop = flash(t, 2.75, 0.35)
      // green for go, red for the one that has to stay out
      b.hue = mixHue(GREEN, RED, clamp(stop * 1.6))
      for (const s of [-1, 1]) {
        b.add([s * 0.42, 0.45, 0.1], [0.045, 0.42, 0.16], { r: 0.03, tone: 0.5, glow: 0.22 + good * 1.2 + stop, q: spin(Z, stop * s * 0.12) })
        b.add([0, 0.45 + s * 0.42, 0.1], [0.46, 0.045, 0.16], { r: 0.03, tone: 0.5, glow: 0.22 + good * 1.2 + stop })
      }
      b.add([0, mix(0.78, 0.12, (t * 1.1) % 1), 0.3], [0.36, 0.008, 0.008], { r: 0.008, glow: 2.2 })
      lamps.push([0, 0.45, 0.6, 0.5, 0.7 + good * 2.4 + stop * 2, b.hue], [0, -0.9, 0.8, 0.6, 0.5, SKY])
    },
  },

  /** comments drift in, are told apart, and one gets its answer */
  voices: {
    loop: 6.6,
    tone: '#ffc046',
    beats: [1.3, 2.1, 2.9, 4.4],
    draw(t, b, lamps) {
      const bubble = (at: V3, w: number, h: number, q: Quat, glow: number, tail: number, lines: number, seed: number) => {
        b.add(at, [w, h, 0.07], { q, r: 0.068, tone: 0.44, seed, glow: glow * 0.35 })
        const p = place(q, [tail * w * 0.6, -h - 0.03, 0])
        b.add([at[0] + p[0], at[1] + p[1], at[2] + p[2]], [0.07, 0.07, 0.05], { q: turn(q, spin(Z, 0.785)), r: 0.02, tone: 0.44, seed, glow: glow * 0.35 })
        for (let i = 0; i < lines; i++) {
          const wide = w * (i === lines - 1 ? 0.4 : 0.7), v = place(q, [-w * 0.72 + wide, h * (0.42 - (0.84 * i) / Math.max(lines - 1, 1)), 0.08])
          b.add([at[0] + v[0], at[1] + v[1], at[2] + v[2]], [wide, 0.022, 0.015], { q, r: 0.014, glow: 0.7 + glow * 1.8, hue: pale(b.hue) })
        }
      }
      const out = 1 - go(t, 6, 0.5)
      for (let i = 0; i < 3; i++) {
        const start = 0.5 + i * 0.8, k = go(t, 0.1 + i * 0.25, 0.8), kk = go(t, start + 0.1, 0.7), lit = flash(t, start + 0.8, 0.8)
        // told apart: its mood shows once it is on its way
        b.hue = mixHue(ICE, MOODS[i], smooth(0, 0.5, kk))
        const from: V3 = [(i - 1) * 0.28, 2, 0.1 * i], hang: V3 = [(i - 1) * 0.3, 1.18 - i * 0.34, 0.12 * i], home: V3 = [(i - 1) * 0.6, -0.42, 0.1]
        const p = kk > 0 ? hop(hang, home, kk, 0.05) : mixV(from, hang, k)
        if (out > 0.03) bubble([p[0], p[1] + Math.sin(t * 1.6 + i) * 0.02, p[2]], mix(0.5, 0.245, kk) * out, mix(0.17, 0.15, kk) * out, spin(Y, (1 - kk) * (i - 1) * -0.3), lit, i === 1 ? -1 : 1, 2, i + 2)
        b.hue = MOODS[i]
        b.add([(i - 1) * 0.6, -0.78, 0.1], [0.24, 0.035, 0.22], { r: 0.03, tone: 0.42, seed: i, glow: lit * 1.6 })
        if (lamps.length < 3) lamps.push([(i - 1) * 0.6, -0.4, 0.6, 0.4, lit * 1.8, MOODS[i]])
      }
      const k = go(t, 3.7, 0.7, outBack) * out, glow = flash(t, 4.4, 1.2)
      b.hue = BLUE
      if (k > 0.03) bubble([0.1, mix(-1.7, -1.18, k), 0.42], 0.66 * k, 0.19 * k, spin(X, -0.14), 0.35 + glow, -1, 2, 7)
      lamps.push([0, -1.1, 0.9, 0.5, 0.4 + glow * 1.6, BLUE])
    },
  },

  /** a heart beats while the price settles on one bar */
  heart: {
    loop: 6,
    beats: [0.2, 1.2, 2.2, 3.2, 4.2, 5.2],
    wide: true,
    tone: '#ff2745',
    draw(t, b, lamps) {
      b.hue = CRIMSON
      const rows = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'], one = t % 1, beat = Math.exp(-one * 5) * Math.min(one * 14, 1) + 0.55 * Math.exp(-Math.abs(one - 0.24) * 16)
      const q = spin(Y, -0.32 + Math.sin(t * 1.047) * 0.07)
      rows.forEach((row, j) =>
        [...row].forEach((c, i) => {
          if (c !== 'X') return
          const edge = j === 0 || !rows[j + 1] || rows[j - 1]?.[i] !== 'X' || rows[j + 1]?.[i] !== 'X' || row[i - 1] !== 'X' || row[i + 1] !== 'X'
          for (const z of edge ? [0] : [-1, 1]) {
            const away = 1 + beat * 0.09, v = place(q, [(i - 3) * 0.19 * away, (3 - j) * 0.19 * away, z * 0.11 * away])
            b.add([v[0] - 0.86, v[1] + 0.08, v[2]], [0.083, 0.083, edge ? 0.1 : 0.1], { q, r: 0.025, tone: 0.42 + 0.14 * hash(i * 3 + j), seed: hash(i + j * 9), glow: beat * (edge ? 0.35 : 1), leak: 0.3 + beat * 1.6 })
          }
        }),
      )
      const lean = place(q, [0, 0, 0])
      b.add([lean[0] - 0.86, 0.08, 0], [0.36, 0.3, 0.1], { q, r: 0.08, glow: 1 + beat * 3 })
      lamps.push([-0.86, 0.1, 0.8, 0.6, 0.4 + beat * 2, CRIMSON])
      // the premium: a row of bars, one of them the quote
      const pick = mix(1.2, 6, inOut(clamp(t / 2.6))) - mix(0, 4.8, inOut(clamp((t - 5) / 0.9)))
      for (let i = 0; i < 9; i++) {
        const h = 0.12 + 0.085 * i + 0.03 * Math.sin(t * 2 + i), near = Math.exp(-(((i - pick) / 0.42) ** 2))
        b.add([0.2 + i * 0.165, -0.72 + h, 0.05], [0.06, h, 0.09], { r: 0.022, tone: 0.42 + i * 0.012, seed: i, glow: near * 1.5, hue: mixHue(mixHue(SEA, BLUE, i / 8), AMBER, near) })
        if (near > 0.5) lamps.push([0.2 + i * 0.165, -0.72 + h * 2, 0.4, 0.35, near * 1.6, AMBER])
      }
      b.add([0.86, -0.78, 0.05], [0.82, 0.03, 0.2], { r: 0.025, tone: 0.34, hue: INK })
    },
  },

  /** a needle finds the score on a dial of blocks */
  gauge: {
    loop: 6.4,
    beats: [0.6, 2.2, 3.3, 4.7],
    wide: true,
    tone: '#2fc97a',
    draw(t, b, lamps) {
      const at3 = (k: number) => (k < 0.5 ? mixHue(MOODS[0], MOODS[1], k * 2) : mixHue(MOODS[1], MOODS[2], k * 2 - 1))
      const n = 25, stops: [number, number, number][] = [[0, 0.4, 0.3], [0.5, 1.7, 0.72], [2.6, 0.7, 0.38], [3.9, 0.9, 0.86], [5.5, 0.8, 0.3]]
      let v = 0.3
      for (const [start, d, to] of stops) v = mix(v, to, go(t, start, d, (k) => 1 - (1 - k) ** 3 * Math.cos(k * 9)))
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1), a = Math.PI * (1 - k), lit = smooth(k - 0.02, k + 0.02, v), big = i % 6 === 0
        const r = 1.18, q = spin(Z, a - Math.PI / 2)
        b.add([Math.cos(a) * r, -0.62 + Math.sin(a) * r, 0], [0.056, big ? 0.17 : 0.125, 0.13], { q, r: 0.025, tone: 0.4, seed: i, glow: lit * 0.9, hue: at3(k) })
        if (i % 2 === 0) b.add([Math.cos(a) * 0.93, -0.62 + Math.sin(a) * 0.93, 0], [0.014, 0.03, 0.02], { q, r: 0.012, glow: 0.4 })
      }
      const a = Math.PI * (1 - v), q = spin(Z, a - Math.PI / 2)
      b.add([Math.cos(a) * 0.38, -0.62 + Math.sin(a) * 0.38, 0.14], [0.026, 0.45, 0.026], { q, r: 0.024, glow: 2.6 })
      b.add([0, -0.62, 0.1], [0.15, 0.15, 0.12], { r: 0.1, tone: 0.55, glow: 0.3, hue: at3(v) })
      lamps.push([Math.cos(a) * 0.95, -0.62 + Math.sin(a) * 0.95, 0.6, 0.5, 1.8, at3(v)], [0, -0.5, 0.7, 0.5, 0.8, at3(v)])
      b.add([0, -0.86, 0], [1.42, 0.05, 0.34], { r: 0.04, tone: 0.34, seed: 5, etch: ETCH.tracks[0], hue: INK })
    },
  },

  /** a line of light passes over a car and stops at the broken bumper */
  car: {
    loop: 6,
    beats: [0.3, 3, 3.25, 3.5],
    wide: true,
    tone: '#2f74ff',
    draw(t, b, lamps) {
      b.hue = PAINT
      const scan = mix(1.55, -1.42, inOut(clamp((t - 0.3) / 2.7))), found = smooth(3, 3.2, t) * (1 - smooth(5.5, 5.9, t)), q = spin(Y, 0.42)
      const add = (x: number, y: number, z: number, hx: number, hy: number, hz: number, o: Parameters<Blocks['add']>[2] = {}, own?: Quat) => {
        const p = place(q, [x, y, z]), near = t < 3.1 ? Math.exp(-(((x - scan) / 0.09) ** 2)) : 0
        b.add([p[0], p[1] - 0.12, p[2]], [hx, hy, hz], { r: 0.035, tone: 0.44, ...o, glow: (o.glow ?? 0) + near * 1.7, q: own ? turn(q, own) : q })
      }
      for (const z of [-0.36, 0, 0.36]) {
        // sills, doors, wings
        for (let i = 0; i < 7; i++) if (z || i > 0) add(-0.86 + i * 0.3, -0.2, z, 0.142, 0.13, 0.172, { seed: i + z })
        for (let i = 0; i < 8; i++) add(-0.98 + i * 0.285, 0.05, z, 0.136, 0.105, 0.172, { seed: i * 2 + z, tone: 0.5, r: 0.05 })
        // cabin
        add(-0.42, 0.28, z, 0.1, 0.13, 0.15, { seed: 3 + z, tone: 0.3, r: 0.03, hue: GLASS }, spin(Z, -0.62))
        add(0.02, 0.33, z, 0.28, 0.13, 0.15, { seed: 5 + z, tone: 0.28, hue: GLASS })
        add(0.52, 0.31, z, 0.17, 0.12, 0.15, { seed: 7 + z, tone: 0.3, hue: GLASS }, spin(Z, 0.35))
        add(0.02, 0.49, z, 0.38, 0.04, 0.16, { seed: 9 + z, tone: 0.55 })
      }
      for (const x of [-0.72, 0.8]) for (const z of [-0.5, 0.5]) {
        const p = place(q, [x, -0.32, z])
        disc(b, [p[0], p[1] - 0.12, p[2]], 0.215, 0.075, q, { tone: 0.13, seed: x, hue: WHITE })
        disc(b, [p[0], p[1] - 0.12, p[2]], 0.11, 0.09, q, { tone: 0.62, seed: z, hue: WHITE })
      }
      for (const z of [-0.4, 0.4]) add(-1.14, 0.06, z, 0.03, 0.055, 0.1, { glow: z > 0 ? 0.1 : 1.8, hue: LAMPS })
      // the bumper, knocked out of line on the near side
      const bits: [number, number, number, number, number][] = [[-1.16, -0.2, -0.36, 0, 0], [-1.17, -0.2, -0.06, 0.1, 0], [-1.25, -0.27, 0.22, 0.5, 0.3], [-1.33, -0.4, 0.5, 0.9, -0.5], [-1.44, -0.5, 0.26, 1.7, 0.8]]
      bits.forEach(([x, y, z, a, c], i) => add(x, y, z, 0.05, 0.085, i > 2 ? 0.1 : 0.15, { seed: i + 20, tone: 0.5, glow: found * (i > 1 ? 0.9 : 0), hue: i > 1 ? mixHue(PAINT, ALARM, found) : PAINT }, turn(spin(Y, a * 0.5), spin(X, c))))
      if (t > 0.2 && t < 3.15) {
        for (let i = 0; i < 9; i++) add(scan, -0.42 + i * 0.13, 0.66, 0.009, 0.05, 0.009, { r: 0.009, glow: 2.6, hue: SCAN })
        const p = place(q, [scan, 0.1, 0.8])
        lamps.push([p[0], p[1], p[2], 0.45, 2, SCAN])
      }
      const c = place(q, [-1.3, -0.36, 0.36]), s = mix(0.62, 0.36, go(t, 3, 0.4, outExpo))
      if (found > 0.02) for (const x of [-1, 1]) for (const y of [-1, 1]) {
        b.add([c[0] + x * (s - 0.07), c[1] + 0.02 + y * s, 0.95], [0.08, 0.011, 0.011], { r: 0.01, glow: 2.6 * found, hue: ALARM })
        b.add([c[0] + x * s, c[1] + 0.02 + y * (s - 0.07), 0.95], [0.011, 0.08, 0.011], { r: 0.01, glow: 2.6 * found, hue: ALARM })
      }
      lamps.push([c[0], c[1], 1.1, 0.4, 2.2 * found, ALARM])
      b.add([0, -0.7, 0], [1.55, 0.03, 0.8], { q, r: 0.03, tone: 0.3, seed: 2, etch: ETCH.frame, hue: INK })
    },
  },

  /** a house made of twelve guides; a question pulls out the four that answer it */
  house: {
    loop: 7,
    beats: [0.5, 1.7, 2, 2.3, 2.6, 4],
    wide: true,
    tone: '#e8743c',
    draw(t, b, lamps) {
      const q = spin(Y, 0.5), roll = dice(3), cited = [1, 4, 6, 11], out = 1 - go(t, 6.1, 0.7), at = (x: number, y: number, z: number): V3 => {
        const p = place(q, [x, y, z])
        return [p[0] - 0.55, p[1], p[2]]
      }
      // walls: twelve books, three high
      for (let i = 0; i < 12; i++) {
        const col = i % 4, row = Math.floor(i / 4), n = cited.indexOf(i), k = n < 0 ? 0 : go(t, 1.4 + n * 0.3, 0.6) * out, lit = n < 0 ? 0 : flash(t, 1.7 + n * 0.3, 1.4) + 0.5 * k
        const p = at(-0.57 + col * 0.38, -0.56 + row * 0.31, k * 0.62)
        b.add(p, [0.178, 0.143, 0.48], { q, r: 0.03, tone: 0.4 + roll() * 0.12, seed: i + 0.3, glow: lit * 0.16, hue: BOOKS[(i * 5) % 8] })
        const face = at(-0.57 + col * 0.38, -0.56 + row * 0.31, k * 0.62 + 0.49)
        b.add(face, [0.12, 0.014, 0.012], { q, r: 0.01, glow: 0.45 + lit * 2.2, hue: CREAM })
      }
      // roof: two slopes of sheets
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (let z = 0; z < 2; z++) {
        const x = s * (0.16 + i * 0.27), y = 0.62 - i * 0.185
        b.add(at(x, y, (z - 0.5) * 0.56), [0.17, 0.04, 0.272], { q: turn(q, spin(Z, -s * 0.6)), r: 0.03, tone: 0.44 + 0.05 * hash(i + z * 7 + s), seed: i + z * 3 + s, hue: TILE })
      }
      b.add(at(0.42, 0.66, -0.2), [0.08, 0.2, 0.08], { q, r: 0.02, tone: 0.4, hue: BARK })
      b.add(at(0, -0.76, 0), [0.86, 0.04, 0.62], { q, r: 0.03, tone: 0.34, etch: ETCH.tracks[1], hue: INK })
      // the question, then the answer with its four sources
      const ask = go(t, 0.15, 0.45, outBack) * out, say = go(t, 3.4, 0.5, outBack) * out, glow = flash(t, 4, 1.2)
      if (ask > 0.03) {
        b.add([1.05, 0.62, 0.4], [0.42 * ask, 0.15 * ask, 0.05], { r: 0.05, tone: 0.5, glow: flash(t, 0.5, 0.6) * 0.5, hue: BLUE })
        b.add([0.98, 0.62, 0.47], [0.24 * ask, 0.022, 0.012], { r: 0.01, glow: 1.1 })
      }
      if (say > 0.03) {
        b.add([1.15, -0.08, 0.5], [0.56 * say, 0.38 * say, 0.05], { r: 0.05, tone: 0.5, glow: glow * 0.35, hue: SEA })
        for (let i = 0; i < 3; i++) b.add([1.15 - 0.42 + [0.42, 0.42, 0.25][i] * say * go(t, 3.7 + i * 0.2, 0.4), 0.16 - i * 0.12, 0.57], [[0.42, 0.42, 0.25][i] * say * go(t, 3.7 + i * 0.2, 0.4) + 0.001, 0.022, 0.012], { r: 0.01, glow: 0.8 + glow })
        for (let i = 0; i < 4; i++) {
          const k = go(t, 4.2 + i * 0.12, 0.3, outBack) * out
          if (k > 0.03) b.add([0.79 + i * 0.24, -0.29, 0.57], [0.09 * k, 0.055 * k, 0.02], { r: 0.02, glow: 1.9, hue: AMBER })
        }
      }
      lamps.push([1.1, 0.1, 1, 0.6, 0.4 * ask + glow * 2, SEA], [-0.2, -0.3, 1.2, 0.7, 1.4 * during(t, 1.6, 5.8, 0.5), AMBER])
    },
  },
} satisfies Record<string, Figure>

export type FigureName = keyof typeof figures

import { disc, during, flash, go, type Figure } from './figures'
import { add, clamp, hash, outBack, rotate, smooth, spin, turn, type V3 } from './math'
import { hue } from './shot'

const Y: V3 = [0, 1, 0]
const Z: V3 = [0, 0, 1]
const GOLD = hue('#ffb02e'), PAPER = hue('#ffe6b0'), STEEL = hue('#c6d6ec', 0.6), BEACON = hue('#ff4034'), SIGNAL = hue('#35bdff')
const BLUE = hue('#2f6bff'), RIM = hue('#59a6ff'), GREEN = hue('#46e08c'), VIOLET = hue('#6a4fe0')

/** What stands in the ice beside each part of the experience section. */
export const marks = {
  /** a remark is written down */
  quote: {
    loop: 7,
    beats: [0.3, 0.6],
    wide: true,
    tone: '#ffb02e',
    draw(t, b, lamps) {
      b.hue = GOLD
      for (let i = 0; i < 2; i++) {
        const k = go(t, 0.1 + i * 0.3, 0.5, outBack) * (1 - go(t, 6.5, 0.4)), x = -1.04 + i * 0.7
        const o = { tone: 0.55, seed: 3 + i, glow: 0.12 + flash(t, 0.4 + i * 0.3, 0.6) * 1.4 + 0.2 * k }
        if (k < 0.02) continue
        disc(b, [x, -0.14, 0], 0.26 * k, 0.15 * k, spin(Z, 0.2), o)
        // the tail leaves the ball on its left and curls over to the right
        const bend: V3[] = [[-0.19, -0.06, 0], [-0.17, 0.16, 0], [-0.07, 0.34, 0], [0.12, 0.45, 0]]
        for (let n = 0; n < 3; n++) {
          const [from, to] = [bend[n], bend[n + 1]], dx = to[0] - from[0], dy = to[1] - from[1]
          b.add([x + ((from[0] + to[0]) / 2) * k, ((from[1] + to[1]) / 2) * k, 0], [(Math.hypot(dx, dy) / 2 + 0.05) * k, (0.085 - n * 0.018) * k, 0.13 * k], { ...o, r: 0.06, q: spin(Z, Math.atan2(dy, dx)) })
        }
      }
      const wide = [0.6, 0.53, 0.62, 0.46, 0.27]
      wide.forEach((w, i) => {
        const k = clamp((t - 1 - i * 0.6) / 0.6) * (1 - go(t, 6.3, 0.4))
        if (k > 0.02) b.add([0.22 + w * k, 0.44 - i * 0.24, 0], [w * k, 0.045, 0.06], { r: 0.03, tone: 0.45, glow: 0.42 + (k < 1 ? 1.8 : 0), hue: PAPER })
      })
      lamps.push([-0.7, 0.3, 0.6, 0.6, 0.9 * during(t, 0.4, 6.3), GOLD])
    },
  },

  /** a mast sends a live picture out to every side */
  mast: {
    loop: 4.5,
    beats: [0.2, 1.7, 3.2],
    wide: true,
    tone: '#35bdff',
    draw(t, b, lamps) {
      b.hue = STEEL
      const foot = 0.42, high = 1.45, base = -0.88
      for (let s = 0; s < 4; s++) {
        const a = (s * Math.PI) / 2 + 0.5
        for (let i = 0; i < 6; i++) {
          const y0 = i / 6, y1 = (i + 1) / 6, r0 = foot * (1 - y0 * 0.88), r1 = foot * (1 - y1 * 0.88), ym = base + ((y0 + y1) / 2) * high
          const lean = Math.atan2(r0 - r1, high / 6), face = spin(Y, a)
          b.add([Math.sin(a) * ((r0 + r1) / 2), ym, Math.cos(a) * ((r0 + r1) / 2)], [0.026, high / 12, 0.026], { q: turn(face, spin([1, 0, 0], -lean)), r: 0.012, tone: 0.55, seed: i })
          const c: V3 = [Math.sin(a + Math.PI / 4) * r0 * 0.707, base + y0 * high, Math.cos(a + Math.PI / 4) * r0 * 0.707]
          b.add(c, [r0 * 0.7, 0.014, 0.014], { q: spin(Y, a + Math.PI / 4), r: 0.01, tone: 0.45, seed: i + 5 })
        }
      }
      const top: V3 = [0, base + high + 0.12, 0], beat = [0.2, 1.7, 3.2].reduce((sum, at) => sum + flash(t, at, 0.5), 0)
      b.add([0, top[1] - 0.06, 0], [0.02, 0.14, 0.02], { r: 0.02, tone: 0.6 })
      b.add([0, top[1] + 0.1, 0], [0.062, 0.062, 0.062], { r: 0.062, glow: 1 + beat * 4, hue: BEACON })
      lamps.push([0, top[1] + 0.1, 0.3, 0.5, 0.6 + beat * 2, BEACON])
      for (const at of [-1.3, 0.2, 1.7, 3.2]) {
        const age = t - at
        if (age < 0 || age > 2.4) continue
        const r = 0.16 + age * 0.62, bright = (1 - age / 2.4) ** 1.4 * smooth(0, 0.15, age)
        for (const side of [-1, 1]) {
          for (let i = 0; i < 9; i++) {
            const a = ((i - 4) / 4) * 0.72, x = side * Math.cos(a) * r, y = top[1] + 0.1 + Math.sin(a) * r
            if (y > 1 || Math.abs(x) > 1.62) continue
            b.add([x, y, 0], [0.013, r * 0.094, 0.013], { q: spin(Z, side * a), r: 0.012, glow: 2.4 * bright, hue: SIGNAL })
          }
        }
      }
    },
  },

  /** a shield is checked, and five years light up under it */
  shield: {
    loop: 6.5,
    beats: [1.2, 1.9, 2.25, 2.6, 2.95, 3.3],
    wide: true,
    tone: '#2f6bff',
    draw(t, b, lamps) {
      const cell = 0.135, tilt = spin(Y, Math.sin(t * 0.97) * 0.22)
      const inside = (x: number, y: number) => y < 0.62 && Math.abs(x) < (y > -0.05 ? 0.6 : 0.6 * Math.sqrt(Math.max(0, 1 - ((y + 0.05) / 0.68) ** 2)))
      for (let j = -5; j <= 5; j++) {
        for (let i = -5; i <= 5; i++) {
          const x = i * cell, y = j * cell
          if (!inside(x, y)) continue
          const rim = !inside(x + cell, y) || !inside(x - cell, y) || !inside(x, y - cell) || !inside(x, y + cell)
          const wave = flash(t, 1.2 + Math.hypot(x, y) * 0.5, 0.35)
          b.add(rotate(tilt, [x, y + 0.24, 0]), [cell * 0.44, cell * 0.44, rim ? 0.13 : 0.085], { q: tilt, r: 0.02, tone: rim ? 0.55 : 0.36 + hash(i * 7 + j) * 0.12, seed: hash(i + j * 9), glow: wave * 0.6, hue: rim ? RIM : BLUE })
        }
      }
      const stroke = (from: V3, to: V3, k: number) => {
        const d: V3 = [to[0] - from[0], to[1] - from[1], 0], long = Math.hypot(d[0], d[1]) * k
        if (k > 0.02) b.add(rotate(tilt, add(from, d, k / 2)), [long / 2 + 0.045, 0.05, 0.05], { q: turn(tilt, spin(Z, Math.atan2(d[1], d[0]))), r: 0.045, glow: 2.2, hue: GREEN })
      }
      const off = 1 - go(t, 6, 0.3)
      stroke([-0.27, 0.25, 0.17], [-0.07, 0.06, 0.17], go(t, 0.7, 0.25) * off)
      stroke([-0.07, 0.06, 0.17], [0.3, 0.49, 0.17], go(t, 0.92, 0.35) * off)
      for (let i = 0; i < 5; i++) {
        const lit = go(t, 1.9 + i * 0.35, 0.2) * off
        b.add([(i - 2) * 0.32, -0.78, 0.12], [0.125, 0.045 + 0.02 * lit, 0.1], { r: 0.03, tone: 0.35, seed: i, glow: lit * (1.1 + flash(t, 1.9 + i * 0.35, 0.3) * 2), hue: GREEN })
      }
      lamps.push([0, 0.3, 0.9, 0.6, 0.8 * during(t, 0.9, 6), GREEN], [0, -0.7, 0.6, 0.5, 0.7 * during(t, 2, 6), GREEN])
    },
  },

  /** a graduate's cap, thrown and caught */
  cap: {
    loop: 5.5,
    beats: [0.6, 1.75],
    wide: true,
    tone: '#8b6bff',
    draw(t, b, lamps) {
      b.hue = VIOLET
      const up = t > 0.6 && t < 1.75 ? 4 * ((t - 0.6) / 1.15) * (1 - (t - 0.6) / 1.15) : 0, land = flash(t, 1.75, 0.35)
      const q = turn(spin([1, 0, 0], 0.3 + up * 0.25), spin(Y, 0.62 + Math.sin(t * 1.14) * 0.16 + up * 0.5)), at: V3 = [0, -0.02 + up * 0.3 - land * 0.04, 0]
      const part = (v: V3, h: V3, o: Parameters<typeof b.add>[2]) => b.add(add(at, rotate(q, v)), h, { ...o, q: o?.q ? turn(q, o.q) : q })
      part([0, 0.18, 0], [0.8, 0.045, 0.8], { r: 0.03, tone: 0.42, seed: 0.3, etch: 10 })
      part([0, 0.25, 0], [0.07, 0.03, 0.07], { r: 0.03, tone: 0.6, glow: 0.6 + land * 3, hue: GOLD })
      for (let i = 0; i < 6; i++) part([0, -0.08, 0], [0.45, 0.22, 0.26], { r: 0.05, tone: 0.32, seed: i * 0.2, q: spin(Y, (i * Math.PI) / 6) })
      // the tassel
      const sway = Math.sin(t * 3.2) * (0.12 + land * 0.5)
      part([0.36, 0.24, 0.36], [0.5, 0.012, 0.012], { r: 0.01, glow: 1.4, q: spin(Y, -Math.PI / 4), hue: GOLD })
      for (let i = 0; i < 4; i++) {
        const y = 0.14 - i * 0.12
        part([0.72 + sway * i * 0.06, y, 0.72 + sway * i * 0.05], i === 3 ? [0.045, 0.1, 0.045] : [0.014, 0.065, 0.014], { r: 0.012, glow: i === 3 ? 1.7 : 1.2, hue: GOLD })
      }
      lamps.push([0.5, 0.5, 0.9, 0.6, 0.7 + land, GOLD])
    },
  },
} satisfies Record<string, Figure>

export type MarkName = keyof typeof marks

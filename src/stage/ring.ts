import { Blocks, hue, type Hue, type Lamp } from './shot'
import { add, clamp, hash, inOut, mix, rotate, spin, turn, type V3 } from './math'

const PIECES = 12
const RADIUS = 2.05

/** the colour of each quarter, from the top left clockwise */
export const tones = ['#ff8a3c', '#9a78ff', '#2f9dff', '#1fd0a0']
const hues = tones.map((t) => hue(t))

/** A broken ring of stone that comes together. Four quarters, one for each service, each with light of its own colour. */
export class Ring {
  readonly blocks = new Blocks(256)
  readonly lamps: Lamp[] = []
  private heat = [0, 0, 0, 0]
  /** how strong the light is that runs round */
  private runs = 0
  motion = 0
  private last = 0

  /** joined: 0 scattered to 1 whole. pick: the quarter in use, or -1. run: how far round the light is, 0 to 1, or -1 for none */
  update(dt: number, t: number, joined: number, pick: number, run: number) {
    const { blocks, lamps, heat } = this
    blocks.clear()
    lamps.length = 0
    for (let i = 0; i < 4; i++) heat[i] += ((pick === i ? 1 : 0) - heat[i]) * Math.min(1, dt * 7)
    this.runs += ((run >= 0 ? 1 : 0) - this.runs) * Math.min(1, dt * 5)
    this.motion += (clamp(Math.abs(joined - this.last) / Math.max(dt, 0.001) / 1.2) - this.motion) * Math.min(1, dt * 6)
    this.last = joined
    const lit = clamp((joined - 0.72) / 0.28)
    for (let p = 0; p < PIECES; p++) {
      const quarter = Math.floor(p / 3), k = inOut(clamp(joined * 1.5 - hash(p + 4) * 0.5)), away = 1 - k, hot = heat[quarter], light = hues[quarter]
      const stone: Hue = [light[0], light[1], light[2], 0.24 + 0.4 * hot]
      const middle = Math.PI - ((p + 0.5) / PIECES) * Math.PI * 2
      const shove: V3 = [(hash(p * 3) - 0.5) * 7 * away, (hash(p * 5) - 0.4) * 5 * away, (hash(p * 7) - 0.3) * 7 * away]
      const tumble = spin([hash(p) - 0.5, hash(p * 11) - 0.5, hash(p * 13) - 0.5], away * (2.6 + hash(p * 17) * 2) + away * t * 0.12)
      const out: V3 = [Math.cos(middle) * hot * 0.16, Math.sin(middle) * hot * 0.16, hot * 0.22], hub: V3 = [Math.cos(middle) * RADIUS, Math.sin(middle) * RADIUS, 0]
      for (let s = 0; s < 4; s++) {
        const round = (p + (s + 0.5) / 4) / PIECES, a = Math.PI - round * Math.PI * 2, dir: V3 = [Math.cos(a), Math.sin(a), 0], bow = spin([0, 0, 1], a - Math.PI / 2)
        const place = (r: number, z: number): V3 => {
          const local: V3 = [dir[0] * r - hub[0], dir[1] * r - hub[1], z]
          return add(add(add(hub, rotate(tumble, local)), shove), out)
        }
        const q = turn(tumble, bow), edge = s === 0 || s === 3
        // the light that runs round, with a tail behind it
        const behind = (((run - round) % 1) + 1) % 1, front = Math.min(behind, 1 - behind)
        const passing = this.runs * lit * Math.max(Math.exp(-((front / 0.022) ** 2)), behind < 0.5 ? Math.exp(-behind / 0.055) * 0.8 : 0)
        blocks.add(place(RADIUS, 0), [0.142, 0.2, 0.27 - (edge ? 0.012 : 0)], { q, r: 0.035, tone: 0.34 + hash(p * 4) * 0.12, seed: hash(p) + s * 0.02, hue: stone })
        // the light along its inner side
        blocks.add(place(RADIUS - 0.215, 0), [0.128, 0.016, 0.2], { q, r: 0.014, hue: light, glow: mix(0.35, 1.25 + hot * 2.4, Math.max(lit, hot * 0.6)) + passing * 3.4 })
      }
    }
    for (let i = 0; i < 4; i++) {
      const a = Math.PI - ((i + 0.5) / 4) * Math.PI * 2
      lamps.push([Math.cos(a) * 1.45, Math.sin(a) * 1.45, 0.75, 1, lit * 0.9 + heat[i] * 2.6, hues[i]])
    }
  }
}

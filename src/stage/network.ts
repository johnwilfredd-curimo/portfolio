import { clamp, dice, smooth, type V3 } from './math'
import { spot, type Spot, type Web } from './web'

/** What the background answers to. scroll counts in screens; hand is the pointer in pixels of the picture, y upwards. */
export type Moment = { t: number; dt: number; scroll: number; lean: [number, number]; hand: { x: number; y: number } | null }
/** made for one shape of the page; focus: the distance that is sharp */
export type Network = { focus: number; draw: (web: Web, now: Moment) => void }

const around = (v: number, half: number) => ((((v + half) % (2 * half)) + 2 * half) % (2 * half)) - half
const { cos, sin, hypot, max, min, abs, PI } = Math

/** Points in space with everything that is needed to join them. */
class Points {
  readonly at: Float32Array
  readonly spots: Spot[]
  /** light left over from something that passed, and from the pointer */
  readonly glow: Float32Array
  readonly n: number
  constructor(tones: number[]) {
    this.n = tones.length
    this.at = new Float32Array(this.n * 3)
    this.spots = tones.map(spot)
    this.glow = new Float32Array(this.n)
  }
  put(web: Web, i: number, x: number, y: number, z: number, light: number) {
    this.at.set([x, y, z], i * 3)
    web.place(this.spots[i], x, y, max(z, 0.6), light * smooth(1.5, 4.5, z))
  }
  apart(i: number, j: number) {
    const { at } = this
    return hypot(at[i * 3] - at[j * 3], at[i * 3 + 1] - at[j * 3 + 1], at[i * 3 + 2] - at[j * 3 + 2])
  }
  /** how much a triangle catches the light as it turns */
  shine(i: number, j: number, k: number) {
    const { at } = this, u = [0, 1, 2].map((a) => at[j * 3 + a] - at[i * 3 + a]), v = [0, 1, 2].map((a) => at[k * 3 + a] - at[i * 3 + a])
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(...n) || 1
    return abs((n[0] * 0.35 + n[1] * 0.55 + n[2] * 0.76) / l) ** 3
  }
  /** The points near the pointer light up, and thin lines join the nearest ones to it. */
  reach(web: Web, { hand, dt }: Moment) {
    const far = 185 * web.px, near: [number, number][] = []
    for (let i = 0; i < this.n; i++) {
      this.glow[i] *= Math.exp(-dt * 2.6)
      if (!hand) continue
      const s = this.spots[i], close = 1 - hypot(s.x - hand.x, s.y - hand.y) / far
      if (close <= 0) continue
      this.glow[i] = max(this.glow[i], close * 0.9)
      if (s.blur < 5 * web.px) near.push([close, i])
    }
    if (!hand) return
    const tip = spot()
    Object.assign(tip, { x: hand.x, y: hand.y, light: 1 })
    for (const [close, i] of near.sort((a, b) => b[0] - a[0]).slice(0, 6)) {
      tip.tone = this.spots[i].tone
      web.line(tip, this.spots[i], 1.4, close * 1.1, close * 1.6)
    }
  }
}

type Run = { from: number; to: number; way: number }
/** Lines between points that are close to each other, and small lights that run along them from point to point: data on its way. */
class Links {
  private pairs: number[] = []
  private runs: Run[]
  private roll = dice(91)
  private points: Points
  private reach: number
  constructor(points: Points, reach: number, runs: number) {
    this.points = points
    this.reach = reach
    this.runs = Array.from({ length: runs }, () => ({ from: -1, to: -1, way: 1 }))
  }
  draw(web: Web, light: number, wide = 1.1) {
    const { points: p, reach } = this
    this.pairs.length = 0
    for (let i = 0; i < p.n; i++) {
      const x = p.at[i * 3], y = p.at[i * 3 + 1], z = p.at[i * 3 + 2]
      for (let j = i + 1; j < p.n; j++) {
        const dx = p.at[j * 3] - x
        if (dx > reach || dx < -reach) continue
        const dy = p.at[j * 3 + 1] - y
        if (dy > reach || dy < -reach) continue
        const d = hypot(dx, dy, p.at[j * 3 + 2] - z)
        if (d >= reach) continue
        this.pairs.push(i, j)
        const much = light * (1 - d / reach) ** 1.15
        web.line(p.spots[i], p.spots[j], wide, much * (1 + p.glow[i] * 1.5), much * (1 + p.glow[j] * 1.5))
      }
    }
  }
  run(web: Web, dt: number, light = 1) {
    const { points: p, pairs } = this, tail = spot(), head = spot()
    for (const r of this.runs) {
      const long = r.from < 0 ? 0 : p.apart(r.from, r.to)
      r.way += (dt * 2.3) / max(long, 0.3)
      if (r.way >= 1 || long > this.reach) {
        const here = r.to, next: number[] = []
        if (here >= 0) {
          p.glow[here] = 1
          for (let i = 0; i < pairs.length; i += 2) {
            const other = pairs[i] === here ? pairs[i + 1] : pairs[i + 1] === here ? pairs[i] : -1
            if (other >= 0 && other !== r.from) next.push(other)
          }
        }
        r.way = 0
        if (next.length && this.roll() > 0.12) Object.assign(r, { from: here, to: next[Math.floor(this.roll() * next.length)] })
        else if (pairs.length) {
          const i = Math.floor((this.roll() * pairs.length) / 2) * 2
          Object.assign(r, { from: pairs[i], to: pairs[i + 1] })
        }
      }
      if (r.from < 0) continue
      const a = p.spots[r.from], b = p.spots[r.to], on = (s: Spot, w: number) => {
        s.x = a.x + (b.x - a.x) * w
        s.y = a.y + (b.y - a.y) * w
        s.k = a.k + (b.k - a.k) * w
        s.blur = a.blur + (b.blur - a.blur) * w
        s.light = min(a.light, b.light)
        s.tone = b.tone
      }
      on(tail, max(0, r.way - 0.42))
      on(head, r.way)
      web.line(tail, head, 1.9, 0, light)
      web.dot(head, 0.055, light)
    }
  }
}

/** Small groups of points drift over the whole page and join up where they meet. */
export function network(wide: number): Network {
  const REACH = 3.3
  const roll = dice(23), many = Math.round(clamp(wide, 0.8, 2.4) * 18), groups: { x: number; y: number; z: number; go: V3; turn: number }[] = [], own: { group: number; off: V3; beat: number; size: number }[] = [], thirds: [number, number, number][] = []
  for (let g = 0; g < many; g++) {
    const z = g % 9 === 5 ? 4.6 + roll() * 1.6 : 8 + roll() ** 1.4 * 13, size = g % 4 === 3 ? 2 : 4 + Math.floor(roll() * 5), first = own.length, spread = 1.15 + roll() * 0.9
    groups.push({ x: ((g + 0.5) / many) * 2 - 1, y: ((g * 0.618034 + 0.31) % 1) * 2 - 1, z, go: [(roll() - 0.5) * 0.34, (roll() - 0.5) * 0.18, 0], turn: (roll() - 0.5) * 0.22 })
    for (let i = 0; i < size; i++) {
      const a = roll() * PI * 2, up = roll() * 2 - 1, r = spread * (0.45 + 0.75 * roll()), flat = Math.sqrt(1 - up * up)
      own.push({ group: g, off: [cos(a) * flat * r, up * r, sin(a) * flat * r], beat: roll() * 6.28, size: 0.036 + roll() ** 3 * 0.045 })
      if (i > 1 && roll() < 0.42) thirds.push([first + i, first + i - 1, first + i - 2])
    }
  }
  const points = new Points(own.map(() => Math.floor(roll() * 6))), links = new Links(points, REACH, Math.round(clamp(wide, 0.6, 2) * 6))
  return {
    focus: 11,
    draw(web, now) {
      const { t, dt, scroll, lean } = now
      own.forEach((o, i) => {
        const g = groups[o.group], wideHalf = web.tan * g.z * wide + 3, highHalf = web.tan * g.z + 3, a = g.turn * t + o.group
        const x = around(g.x * wideHalf + g.go[0] * t, wideHalf), y = around(g.y * highHalf + g.go[1] * t + scroll * 3.4, highHalf), c = cos(a), s = sin(a), [ox, oy, oz] = o.off
        points.put(web, i, x + ox * c - oz * s + sin(t * 0.31 + o.beat) * 0.16 - lean[0] * 0.55, y + oy + sin(t * 0.27 + o.beat * 2) * 0.16 + lean[1] * 0.35, g.z + ox * s + oz * c, 1 - smooth(16, 24, g.z) * 0.55)
      })
      points.reach(web, now)
      for (const [a, b, c] of thirds) {
        // only as strong as the faintest of its three lines, or its edge would stand there alone
        const close = 1 - max(points.apart(a, b), points.apart(b, c), points.apart(a, c)) / REACH
        if (close > 0) web.facet(points.spots[a], points.spots[b], points.spots[c], min(1, close * 1.3) * (0.12 + 0.75 * points.shine(a, b, c)))
      }
      links.draw(web, 1.25)
      own.forEach((o, i) => web.dot(points.spots[i], o.size, 1.35 + points.glow[i]))
      links.run(web, dt)
    },
  }
}

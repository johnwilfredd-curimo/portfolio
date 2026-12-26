import { Blocks, camera, type Camera, type Shot } from './shot'
import { ETCH } from './etch'
import { add, clamp, cross, dice, dot, hash, mix, outExpo, project, rotate, smooth, spin, sub, turn, unit, type Quat, type V3 } from './math'

type Part = {
  at: V3
  half: V3
  q: Quat
  out: V3
  side: V3
  r: number
  tone: number
  seed: number
  etch: number
  top: boolean
  /** when it arrives while the chip is being put together, 0 to 1 */
  late: number
  lift: number
  speed: number
  heat: number
}
export type Link = { x: number; y: number; value: number }

const SIZE = 3
const TALL = 1.5
const CELL = 0.5

/** A processor built from separate blocks over a white light, on a board whose tracks carry light away. */
export class Chip {
  private parts: Part[] = []
  private legs = new Blocks(256)
  private tracks = new Blocks(512)
  private wires = new Blocks(256)
  private blocks = new Blocks(512)
  private flash = 0
  private wave = -1
  private waveFrom: V3 = [0, 0, 0]
  /** how much is moving, 0 to 1, for the sound */
  motion = 0
  links: Link[] = []

  constructor() {
    this.cover()
    this.walls()
    this.board()
    for (const p of this.parts) this.wires.add(p.at, p.half, { q: p.q, seed: p.seed })
  }

  private part(p: Omit<Part, 'lift' | 'speed' | 'heat' | 'side' | 'seed'> & { seed?: number }) {
    const seed = p.seed ?? hash(this.parts.length + 3)
    const any: V3 = [hash(seed * 91) - 0.5, hash(seed * 37) - 0.5, hash(seed * 53) - 0.5]
    this.parts.push({ ...p, seed, side: unit(cross(p.out, any)), lift: 0, speed: 0, heat: 0 })
  }

  /** the lid: uneven tiles, with a raised middle */
  private cover() {
    const n = (SIZE * 2) / CELL, taken = new Set<number>(), roll = dice(7)
    const shapes = [[3, 2], [2, 3], [2, 2], [2, 2], [3, 1], [1, 3], [2, 1], [1, 2], [1, 1]]
    const middle = (i: number, j: number) => i >= 3 && i < 9 && j >= 3 && j < 9
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        if (taken.has(j * n + i) || middle(i, j)) continue
        const first = Math.floor(roll() * 7)
        const [w, d] = [...shapes.slice(first), [1, 1]].find(([w, d]) => {
          for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) if (i + x >= n || j + y >= n || taken.has((j + y) * n + i + x) || middle(i + x, j + y)) return false
          return true
        })!
        for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) taken.add((j + y) * n + i + x)
        const at: V3 = [(i + w / 2) * CELL - SIZE, TALL - 0.2 + (roll() - 0.5) * 0.05, (j + d / 2) * CELL - SIZE]
        const mark = w * d >= 4 ? [ETCH.tracks[0], ETCH.tracks[1], ETCH.pads, ETCH.coil, ETCH.frame, ETCH.dots, ETCH.code, ETCH.cross][Math.floor(roll() * 8)] : w === d || roll() < 0.35 ? ETCH.plain : -1
        this.part({ at, half: [(w * CELL) / 2 - 0.022, 0.2, (d * CELL) / 2 - 0.022], q: [0, 0, 0, 1], out: [0, 1, 0], r: 0.045, tone: 0.3 + roll() * 0.2, etch: mark, top: true, late: 0.35 + 0.3 * (Math.hypot(at[0], at[2]) / 4.2) + roll() * 0.12 })
      }
    }
    // the raised middle: a large square with my mark, framed by long bars
    const y = TALL + 0.06
    const put = (x: number, z: number, hx: number, hz: number, mark: number, tone: number) =>
      this.part({ at: [x, y, z], half: [hx - 0.022, 0.3, hz - 0.022], q: [0, 0, 0, 1], out: [0, 1, 0], r: 0.05, tone, etch: mark, top: true, late: 0.62 + roll() * 0.12 })
    put(0, 0, 0.75, 0.75, ETCH.name, 0.5)
    for (const s of [-1, 1]) {
      put(s * 1.125, -0.375, 0.375, 0.375, ETCH.pads, 0.36)
      put(s * 1.125, 0.375, 0.375, 0.375, ETCH.coil, 0.4)
      put(-0.75, s * 1.125, 0.75, 0.375, ETCH.tracks[2], 0.38)
      put(0.75, s * 1.125, 0.75, 0.375, ETCH.wires, 0.42)
    }
  }

  /** three courses of brick on each side */
  private walls() {
    const roll = dice(23), courses = 3, high = (TALL - 0.24) / courses
    for (let side = 0; side < 4; side++) {
      const a = (side * Math.PI) / 2, out: V3 = [Math.sin(a), 0, Math.cos(a)], along: V3 = [Math.cos(a), 0, -Math.sin(a)]
      // local up points out of the wall
      const q = turn(spin([0, 1, 0], a), spin([1, 0, 0], Math.PI / 2))
      for (let c = 0; c < courses; c++) {
        let x = -SIZE + (c % 2 ? 0.4 : 0)
        while (x < SIZE - 0.05) {
          let w = 0.5 + Math.floor(roll() * 4) * 0.25
          if (SIZE - x - w < 0.45) w = SIZE - x
          const mid = add(add([0, 0.12 + high * (c + 0.5), 0], out, SIZE - 0.2), along, x + w / 2)
          this.part({ at: mid, half: [w / 2 - 0.02, 0.2, high / 2 - 0.02], q, out, r: 0.045, tone: 0.28 + roll() * 0.2, etch: w > 0.9 ? [ETCH.bars, ETCH.dots, ETCH.plain][Math.floor(roll() * 3)] : -1, top: false, late: 0.12 + c * 0.1 + roll() * 0.1 })
          x += w
        }
      }
    }
  }

  /** legs around the edge, each with a track that leaves without crossing its neighbours */
  private board() {
    const roll = dice(5), legs = 13
    for (let side = 0; side < 4; side++) {
      const a = (side * Math.PI) / 2, face = spin([0, 1, 0], a)
      const world = (across: number, y: number, away: number): V3 => rotate(face, [across, y, away])
      for (let i = 0; i < legs; i++) {
        const across = (i - (legs - 1) / 2) * 0.42, far = Math.abs(across), tone = 0.3
        const o = { q: face, tone, seed: hash(side * 40 + i), etch: -2 }
        this.legs.add(world(across, 0.62, SIZE + 0.1), [0.085, 0.04, 0.16], { ...o, r: 0.03 })
        this.legs.add(world(across, 0.34, SIZE + 0.25), [0.085, 0.31, 0.035], { ...o, r: 0.03 })
        this.legs.add(world(across, 0.05, SIZE + 0.44), [0.085, 0.04, 0.2], { ...o, r: 0.03 })
        // out, then 45 degrees away from the middle, then on
        const seed = hash(side * 17 + i * 3 + 1)
        const p: [number, number][] = [[across, SIZE + 0.62]]
        const go = (dx: number, dz: number) => p.push([p[p.length - 1][0] + dx, p[p.length - 1][1] + dz])
        const spread = far * 0.95 * Math.sign(across)
        go(0, 0.35 + (2.6 - far) * 0.42)
        if (far > 0.1) go(spread, Math.abs(spread))
        go(0, 1.4 + roll() * 2.4)
        if (roll() < 0.6) {
          const jog = 0.24 * Math.sign(across || 1)
          go(jog, Math.abs(jog))
          go(0, 2 + roll() * 5)
        }
        let s = 0
        for (let k = 1; k < p.length; k++) {
          const [x0, z0] = p[k - 1], [x1, z1] = p[k], length = Math.hypot(x1 - x0, z1 - z0)
          const q = turn(face, spin([0, 1, 0], Math.atan2(-(z1 - z0), x1 - x0)))
          this.tracks.add(world((x0 + x1) / 2, 0.012, (z0 + z1) / 2), [length / 2 + 0.018, 0.008, 0.018], { q, r: 0.004, tone: s, seed, leak: length, etch: 99 })
          s += length
        }
        const [ex, ez] = p[p.length - 1]
        this.tracks.add(world(ex, 0.014, ez), [0.055, 0.02, 0.055], { q: face, r: 0.02, tone: s, seed, leak: 0.05, etch: 99 })
      }
    }
  }

  /** a tap sends a ring through every block */
  strike(ray: { eye: V3; dir: V3 } | null) {
    const at = ray && this.hit(ray)
    this.wave = 0
    this.waveFrom = at || [0, TALL, 0]
    this.flash = 1
  }

  private hit({ eye, dir }: { eye: V3; dir: V3 }): V3 | null {
    const t = (TALL - eye[1]) / dir[1]
    return t > 0 ? add(eye, dir, t) : null
  }

  /** ray: where the pointer looks. built: how far the chip has been put together. */
  update(dt: number, t: number, ray: { eye: V3; dir: V3 } | null, eye: V3, built = 1, light = 1) {
    const { blocks, parts } = this
    blocks.clear()
    dt = Math.min(dt, 0.04)
    if (this.wave >= 0) this.wave = this.wave > 1.6 ? -1 : this.wave + dt
    this.flash *= Math.exp(-dt * 2.6)
    let busy = 0, near = 0
    const facing = unit(eye)
    // on its own, a slow swell crosses the lid now and then
    const turnOf = Math.floor(t / 5.5), beat = (t % 5.5) / 5.5, way = hash(turnOf + 2) * 6.28
    for (const p of parts) {
      let want = 0
      if (ray) {
        const d = sub(p.at, ray.eye), along = dot(d, ray.dir), away = Math.sqrt(Math.max(dot(d, d) - along * along, 0))
        if (dot(p.out, facing) > 0.05) want = Math.exp(-((away / 0.78) ** 2)) * (0.5 + 0.75 * hash(p.seed * 71))
        if (away < 2.6) near = Math.max(near, 1 - away / 2.6)
      } else if (p.top && built >= 1) {
        const x = (p.at[0] * Math.cos(way) + p.at[2] * Math.sin(way)) / 4, d = x - mix(-1.7, 1.7, beat)
        want = Math.exp(-((d / 0.16) ** 2)) * 0.42 * hash(p.seed * 71 + turnOf)
      }
      if (this.wave >= 0) {
        const d = Math.hypot(...sub(p.at, this.waveFrom)) - this.wave * 6.5
        want += Math.exp(-((d / 0.7) ** 2)) * 1.25 * Math.exp(-this.wave * 1.1) * (0.6 + 0.6 * hash(p.seed * 13))
      }
      const k = mix(38, 78, hash(p.seed * 29)) * (want > p.lift ? 1.5 : 0.62)
      p.speed += ((want - p.lift) * k - p.speed * 2 * Math.sqrt(k) * 0.72) * dt
      p.lift += p.speed * dt
      p.heat += (Math.max(want, p.lift) - p.heat) * Math.min(1, dt * 5)
      busy += Math.abs(p.speed)

      const come = built >= 1 ? 1 : clamp((built - p.late * 0.86) / 0.14)
      if (come <= 0) continue
      const land = outExpo(come), up = p.lift, away = (1 - land) * 1.5
      const at = add(add(p.at, p.out, up * (p.top ? 0.85 : 0.75) + away), p.side, up * 0.1)
      const angle = up * (0.34 + 0.5 * hash(p.seed * 7)) * (hash(p.seed * 3) < 0.5 ? -1 : 1) + (1 - land) * 0.9
      const q = Math.abs(angle) > 0.001 ? turn(spin(p.side, angle), p.q) : p.q
      const half: V3 = land < 1 ? [p.half[0] * land, p.half[1] * land, p.half[2] * land] : p.half
      blocks.add(at, half, { q, r: p.r, tone: p.tone, seed: p.seed, etch: p.etch, leak: (0.75 + 0.45 * Math.sin(t * 0.9 + p.at[0] * 1.1 - p.at[2] * 0.8) + 5.5 * clamp(p.heat, 0, 1.2) + this.flash * 2) * light, glow: (1 - smooth(0.4, 1, come)) * 0.6 * light })
    }
    // the light inside
    const power = (3 + 6 * near + 9 * this.flash) * light
    if (light > 0) blocks.add([0, TALL / 2 - 0.1, 0], [SIZE - 0.46, TALL / 2 - 0.32, SIZE - 0.46], { r: 0.05, glow: power, tone: 0 })
    this.motion += (clamp(busy / 14) - this.motion) * Math.min(1, dt * 9)
    this.power = power
  }
  private power = 0

  /** the few blocks that are out furthest, in screen pixels, for the thin lines between them */
  trace(cam: Camera, w: number, h: number) {
    const m = camera(cam, w / h)
    this.links = this.parts
      .filter((p) => p.lift > 0.3)
      .sort((a, b) => b.lift - a.lift)
      .slice(0, 5)
      .map((p) => {
        const { x, y } = project(m, add(p.at, p.out, p.lift * 0.8 + 0.2), w, h)
        return { x, y, value: 8 + p.lift * 40 + hash(p.seed) * 6 }
      })
    return this.links
  }

  /** where every block will stand, in screen pixels: the first thing to appear when the chip is planned */
  points(cam: Camera, w: number, h: number) {
    const m = camera(cam, w / h)
    return this.parts.map((p) => ({ ...project(m, p.at, w, h), seed: p.seed }))
  }

  shot(time: number, cam: Camera, o: Partial<Shot> & { drawn?: number; wire?: number; legs?: number; light?: number } = {}): Shot {
    const { drawn = 1, wire = 0, light = 1, legs = 1, ...rest } = o
    return {
      camera: cam,
      fixed: legs ? [this.legs] : [],
      flat: legs ? [this.tracks] : [],
      moving: this.blocks,
      wires: { blocks: this.wires, drawn, alpha: wire },
      lamps: [[0, 0.4, 0, 1.6, this.power * 0.16]],
      floor: { y: 0, foot: [0, 0, SIZE - 0.05, SIZE - 0.05], spill: 0.25 * this.power * light, dots: 0.035, reach: 17, mirror: 1 },
      fade: [8.5, 13.5],
      sun: 7,
      pool: [0, 0, 0, 5.5],
      keyPower: 1.5,
      glow: 0.1,
      flow: light,
      time,
      ...rest,
    }
  }
}

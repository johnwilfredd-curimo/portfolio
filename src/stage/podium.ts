import { siUpwork } from 'simple-icons'
import { Blocks, hue, type Lamp } from './shot'
import { clamp, dice, spin, type V3 } from './math'

const SIZE = 220
/** where the edge of a figure turns round, in units of the drawing */
const ROUND = 5

/** Where every grain belongs, and which way the surface faces there. */
type Goal = { places: Float32Array; faces: Float32Array }

/** Places all over the skin of a thick shape cut out of a flat drawing. It stops after every few thousand of them, so that something else can happen in between. */
function* sample(draw: (c: CanvasRenderingContext2D) => void, count: number, high: number, deep: number, seed: number): Generator<void, Goal> {
  const sheet = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE }), c = sheet.getContext('2d', { willReadFrequently: true })!
  c.fillStyle = c.strokeStyle = '#fff'
  c.lineJoin = 'round'
  draw(c)
  const { data } = c.getImageData(0, 0, SIZE, SIZE), roll = dice(seed), n = SIZE
  // how far each spot is from the edge: once from the top left, once from the bottom right
  const far = Float32Array.from({ length: n * n }, (_, i) => (data[i * 4 + 3] > 128 ? 99 : 0))
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= n || y >= n ? 0 : far[y * n + x])
  for (const way of [1, -1]) {
    for (let k = 0; k < n * n; k++) {
      const i = way > 0 ? k : n * n - 1 - k, x = i % n, y = Math.floor(i / n)
      far[i] = Math.min(far[i], at(x - way, y) + 1, at(x, y - way) + 1, at(x - way, y - way) + 1.414, at(x + way, y - way) + 1.414)
    }
  }
  const skin: number[] = [], rim: number[] = []
  far.forEach((d, i) => {
    if (d > 0) skin.push(i)
    if (d > 0 && d <= 1.5) rim.push(i)
  })
  const outward = (x: number, y: number) => {
    const dx = at(x - 2, y) - at(x + 2, y), dy = at(x, y + 2) - at(x, y - 2), l = Math.hypot(dx, dy)
    return l > 0.01 ? [dx / l, dy / l] : [0, 0]
  }
  const unit = high / n, places = new Float32Array(count * 4), faces = new Float32Array(count * 4)
  // the walls get their fair share of grains
  const share = clamp((rim.length * deep * 2) / (rim.length * deep * 2 + skin.length * unit * 2), 0.12, 0.45)
  for (let i = 0; i < count; i++) {
    if (i % 4000 === 0) yield
    const wall = roll() < share, from = wall ? rim : skin, spot = from[Math.floor(roll() * from.length)], x = spot % n, y = Math.floor(spot / n), d = far[spot]
    const [ox, oy] = outward(x, y), side = roll() < 0.5 ? 1 : -1, bend = wall ? 1 : clamp(1 - d / ROUND) ** 1.2, flat = Math.sqrt(1 - bend * bend)
    const z = wall ? (roll() * 2 - 1) * (deep - ROUND * unit * 0.6) : side * (deep - ROUND * unit * (1 - flat) * 0.7)
    places.set([((x + roll()) / n - 0.5) * high, (0.5 - (y + roll()) / n) * high, z, clamp(1 - d / 14)], i * 4)
    faces.set([ox * bend, oy * bend, wall ? 0 : side * flat, 0], i * 4)
  }
  return { places, faces }
}

const envelope = (c: CanvasRenderingContext2D) => {
  c.lineWidth = 19
  c.beginPath()
  c.roundRect(15, 42, 190, 136, 15)
  c.stroke()
  c.beginPath()
  c.moveTo(22, 56)
  c.lineTo(110, 124)
  c.lineTo(198, 56)
  c.stroke()
}
/* the letters "in" */
const linked = (c: CanvasRenderingContext2D) => {
  c.fillRect(28, 84, 39, 110)
  c.beginPath()
  c.arc(47.5, 46, 24, 0, 7)
  c.fill()
  c.fillRect(86, 84, 38, 110)
  c.beginPath()
  c.moveTo(121, 102)
  c.bezierCurveTo(134, 72, 197, 72, 197, 132)
  c.lineTo(197, 194)
  c.lineTo(158, 194)
  c.lineTo(158, 140)
  c.bezierCurveTo(158, 106, 122, 110, 122, 140)
  c.fill()
}
const upwork = (c: CanvasRenderingContext2D) => {
  c.translate(8, 8)
  c.scale(204 / 24, 204 / 24)
  c.fill(new Path2D(siUpwork.path))
}

/** the colour of each figure's own mark */
export const colours = [hue('#dbe6f5', 0.6), hue('#4aa3ff', 0.75), hue('#6fdc4b', 0.75)]

/** The end of the page: round slabs of stone with rings of light between them, seen from low down. */
export class Podium {
  readonly goals: Goal[] = []
  readonly blocks = new Blocks(700)
  /** the big ring of light at the ceiling, which throws no shadow */
  readonly ring = new Blocks(100)
  readonly lamps: Lamp[] = [[0, 3.2, 0.5, 1.7, 1.7], [0, -1.7, 2, 1.3, 1.5, hue('#9fd8ff')]]

  private readonly work: Generator<void, void>

  constructor(count: number) {
    this.work = this.parts(count)
  }

  /** Works out the next small part of the scene, or all that is left. Returns false when there is nothing left. */
  prepare(all = false) {
    let more
    do more = !this.work.next().done
    while (all && more)
    return more
  }

  private *parts(count: number) {
    this.goals.push(yield* sample(envelope, count, 4.05, 0.32, 3))
    this.goals.push(yield* sample(linked, count, 3.75, 0.38, 5))
    this.goals.push(yield* sample(upwork, count, 4.1, 0.36, 7))
    yield
    this.build()
  }

  private build() {
    const { blocks } = this, cold = hue('#bfe4ff'), ring = (radius: number, y: number, n: number, half: V3, o: Parameters<Blocks['add']>[2], to = blocks) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2
        to.add([Math.sin(a) * radius, y, Math.cos(a) * radius], half, { q: spin([0, 1, 0], a), r: 0.02, seed: (i % 5) * 0.21 + radius, ...o })
      }
    }
    // a round slab is a fan of bars through its middle; each lies a hair higher than the last, so none of them flicker
    const slab = (radius: number, y: number, thick: number, n: number, tone: number) => {
      const wide = radius * Math.tan(Math.PI / n / 2) + 0.004
      for (let i = 0; i < n; i++) blocks.add([0, y + i * 0.0004, 0], [radius, thick, wide], { q: spin([0, 1, 0], (i / n) * Math.PI), r: 0.035, tone, seed: radius })
    }
    slab(1.42, -1.98, 0.1, 18, 0.36)
    ring(1.52, -2.08, 84, [0.06, 0.02, 0.1], { glow: 2.1, hue: cold })
    slab(2.5, -2.2, 0.09, 28, 0.3)
    ring(2.66, -2.3, 130, [0.067, 0.02, 0.15], { glow: 2.3, hue: cold })
    slab(4.05, -2.42, 0.09, 40, 0.25)
    ring(4.24, -2.5, 170, [0.081, 0.02, 0.17], { glow: 2, hue: cold })
    ring(1.75, 3.2, 96, [0.06, 0.05, 0.12], { glow: 3.4 }, this.ring)
  }
}

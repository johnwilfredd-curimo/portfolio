import { day, ink } from '../lib/theme'
import { cross } from './links'
import { dice, project, type Mat, type V3 } from './math'

type Point = { a: number; speed: number; r: number; y: number; bob: number; own: number }

/** Points that float around a subject and the thin broken lines between them, partly in front of it and partly behind. */
export class Drift {
  private points: Point[]
  private lines: [number, number][] = []
  private reach: V3

  /** reach: how far out the points go, in the units of the scene */
  constructor(seed: number, count: number, reach: V3) {
    const roll = dice(seed)
    this.reach = reach
    this.points = Array.from({ length: count }, (_, i) => ({
      a: ((i + roll() * 0.7) / count) * Math.PI * 2,
      speed: (0.05 + roll() * 0.07) * (roll() < 0.3 ? -1 : 1),
      r: 0.72 + roll() * 0.42,
      y: roll() * 2 - 1,
      bob: 0.06 + roll() * 0.1,
      own: roll() * 6.28,
    }))
    // chains of three or four, which make open triangles and zigzags; every third point stays alone
    for (let i = 0; i + 2 < count; i += 4) {
      this.lines.push([i, i + 1], [i + 1, i + 2])
      if (roll() < 0.45) this.lines.push([i + 2, i])
    }
  }

  /** Draw over a scene that is already in the canvas. shown: 0 to 1, how much of it is there. k: pixels to draw for each pixel of the page. free: how much of a line may be seen at a place, 0 to 1, to keep words clear. */
  draw(out: CanvasRenderingContext2D, cam: Mat, w: number, h: number, k: number, t: number, shown: number, alpha = 1, free: (x: number, y: number) => number = () => 1) {
    if (shown <= 0) return
    const [rx, ry, rz] = this.reach, middle = project(cam, [0, 0, 0], w, h).d
    const at = this.points.map((p): V3 => {
      const a = p.a + p.speed * t
      return [Math.sin(a) * rx * p.r, (p.y + Math.sin(t * 0.4 + p.own) * p.bob) * ry, Math.cos(a) * rz * p.r]
    })
    const seen = at.map((p) => project(cam, p, w, h))
    out.strokeStyle = out.fillStyle = ink()
    out.lineWidth = Math.max(1, k * 0.8)
    const piece = (a: { x: number; y: number }, b: { x: number; y: number }, front: boolean, gone: number) => {
      out.globalCompositeOperation = front ? 'source-over' : 'destination-over'
      out.globalAlpha = (front ? 0.72 - 0.2 * day.now : 0.42) * alpha * Math.min(free(a.x, a.y), free(b.x, b.y))
      out.setLineDash([6 * k, 4.5 * k])
      out.lineDashOffset = gone - t * 7 * k
      out.beginPath()
      out.moveTo(a.x, a.y)
      out.lineTo(b.x, b.y)
      out.stroke()
    }
    this.lines.forEach(([i, j], n) => {
      const drawn = Math.min(1, Math.max(0, shown * 1.8 - (n / this.lines.length) * 0.8))
      if (drawn <= 0) return
      const [p, q] = [at[i], at[j]], end = q.map((v, c) => p[c] + (v - p[c]) * drawn) as V3, a = seen[i], b = project(cam, end, w, h)
      if ((a.d < middle) === (b.d < middle)) return piece(a, b, a.d < middle, 0)
      // a line that passes the subject is split where it does
      const s = (middle - a.d) / (b.d - a.d), m = project(cam, p.map((v, c) => v + (end[c] - v) * s) as V3, w, h)
      piece(a, m, a.d < middle, 0)
      piece(m, b, b.d < middle, Math.hypot(m.x - a.x, m.y - a.y))
    })
    out.setLineDash([])
    seen.forEach((p, i) => {
      const there = Math.min(1, Math.max(0, shown * 2 - i / seen.length))
      if (there <= 0) return
      const front = p.d < middle
      out.globalCompositeOperation = front ? 'source-over' : 'destination-over'
      out.globalAlpha = (front ? 0.95 : 0.55) * there * alpha * free(p.x, p.y)
      cross(out, p.x, p.y, (i % 3 ? 3.5 : 5) * k * there, Math.max(1, k * 0.9))
    })
    out.globalAlpha = 1
    out.globalCompositeOperation = 'source-over'
  }
}

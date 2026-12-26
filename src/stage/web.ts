import type { V3 } from './math'

/** A point as it lands on the picture, in pixels, y upwards. k: pixels for one unit at its distance; blur: how far out of focus it is. */
export type Spot = { x: number; y: number; z: number; k: number; blur: number; light: number; tone: number }
export const spot = (tone = 0): Spot => ({ x: 0, y: 0, z: 1, k: 1, blur: 0, light: 0, tone })

const STROKE = 16
const CORNER = 6

/** Points, lines and thin triangles, collected anew for every picture. The eye is at 0, looks along z, and rests on one distance: what is nearer or farther gets soft. */
export class Web {
  readonly strokes = new Float32Array(3600 * STROKE)
  readonly corners = new Float32Array(900 * CORNER)
  n = 0
  m = 0
  w = 1
  h = 1
  /** drawn pixels for each pixel of the page */
  px = 1
  tones: V3[] = []
  /** the picture's half height at a distance of 1 */
  tan = 0.47
  private focus = 12
  private open = 0

  begin(w: number, h: number, px: number, tones: V3[], focus: number, open = 0.0115) {
    Object.assign(this, { w, h, px, tones, focus, open: open * Math.max(h, w * 0.5), n: 0, m: 0 })
  }
  /** x and y in units, z away from the eye */
  place(s: Spot, x: number, y: number, z: number, light: number) {
    const k = this.h / 2 / this.tan / z
    s.x = this.w / 2 + x * k
    s.y = this.h / 2 + y * k
    s.z = z
    s.k = k
    s.blur = Math.min(this.open * Math.abs(1 - this.focus / z), this.open * 2.4)
    s.light = light
  }
  private stroke(ax: number, ay: number, bx: number, by: number, ra: number, rb: number, sa: number, sb: number, ta: number, la: number, tb: number, lb: number) {
    if (this.n >= 3600 || la + lb < 0.004) return
    const far = Math.max(ra + sa, rb + sb)
    if (Math.max(ax, bx) < -far || Math.min(ax, bx) > this.w + far || Math.max(ay, by) < -far || Math.min(ay, by) > this.h + far) return
    const a = this.tones[ta % this.tones.length], b = this.tones[tb % this.tones.length]
    this.strokes.set([ax, ay, bx, by, ra, rb, sa, sb, a[0], a[1], a[2], la, b[0], b[1], b[2], lb], this.n++ * STROKE)
  }
  /** size in units; a point out of focus becomes a pale disc, one in focus has a glow around it */
  dot(s: Spot, size: number, light = 1, glow = 0.16) {
    const r = Math.max(size * s.k, 0.9 * this.px), all = r + s.blur, much = light * s.light * (r / all) ** 1.15, soft = 0.7 * this.px + s.blur * 0.3
    this.stroke(s.x, s.y, s.x, s.y, all, all, soft, soft, s.tone, much, s.tone, much)
    const wide = r * 3 + 2 * this.px, faint = much * glow * (r / all)
    if (faint > 0.012) this.stroke(s.x, s.y, s.x, s.y, wide, wide, wide, wide, s.tone, faint, s.tone, faint)
  }
  /** wide in pixels of the page; the light may differ at the two ends */
  line(a: Spot, b: Spot, wide: number, light: number, end = light) {
    const r = wide * 0.5 * this.px, edge = 0.6 * this.px, less = (blur: number) => (r + edge) / (r + edge + blur * 0.8)
    this.stroke(a.x, a.y, b.x, b.y, r, r, edge + a.blur, edge + b.blur, a.tone, light * a.light * less(a.blur), b.tone, end * b.light * less(b.blur))
  }
  facet(a: Spot, b: Spot, c: Spot, light: number) {
    if (this.m + 3 > 900 || light < 0.004) return
    for (const s of [a, b, c]) {
      const t = this.tones[s.tone % this.tones.length]
      this.corners.set([s.x, s.y, t[0], t[1], t[2], (light * s.light) / (1 + s.blur * 0.5)], this.m++ * CORNER)
    }
  }
}

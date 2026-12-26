import { look, perspective, still, times, type Mat, type Quat, type V3 } from './math'
import type { Trail } from './trail'

export const STRIDE = 20

/** A colour, and how much of it the stone itself takes. The light of a block always has all of it. */
export type Hue = readonly [r: number, g: number, b: number, stone: number]
export const hue = (hex: string, stone = 1): Hue => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, stone]
}
export const mixHue = (a: Hue, b: Hue, k: number): Hue => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k]
export const WHITE: Hue = [1, 1, 1, 0]

/** A growing list of rounded blocks, ready for the graphics card. */
export class Blocks {
  n = 0
  data: Float32Array
  /** the colour of everything added from here on */
  hue = WHITE
  constructor(size = 256) {
    this.data = new Float32Array(size * STRIDE)
  }
  clear() {
    this.n = 0
    this.hue = WHITE
    return this
  }
  add(at: V3 | readonly number[], half: V3 | readonly number[], o: { r?: number; q?: Quat; glow?: number; tone?: number; seed?: number; leak?: number; etch?: number; hue?: Hue } = {}) {
    if ((this.n + 1) * STRIDE > this.data.length) {
      const more = new Float32Array(this.data.length * 2)
      more.set(this.data)
      this.data = more
    }
    const { r = 0.03, q = still, glow = 0, tone = 0.42, seed = 0, leak = 0, etch: mark = -1, hue: c = this.hue } = o
    this.data.set([at[0], at[1], at[2], r, half[0], half[1], half[2], glow, q[0], q[1], q[2], q[3], tone, seed, leak, mark, c[0], c[1], c[2], c[3]], this.n++ * STRIDE)
  }
}

export type Lamp = [x: number, y: number, z: number, reach: number, power: number, hue?: Hue]
export type Camera = { eye: V3; at: V3; fov: number; shift?: [number, number] }

export type Shot = {
  camera: Camera
  /** things that never move are sent once */
  fixed?: Blocks[]
  /** the same, but too flat to throw a shadow or show in the floor */
  flat?: Blocks[]
  moving?: Blocks
  /** draw the edges of these blocks as thin lines */
  wires?: { blocks: Blocks; drawn: number; alpha: number }
  /** a figure made of grains */
  grains?: { on: Grains; size: number; turn: number; hue: Hue }
  /** words and dots on a round wall behind everything */
  wall?: { words: string; radius: number; low: number; high: number; turn: number; alpha: number }
  /** a block of ice around everything else */
  ice?: { blocks: Blocks; frost: number; hue?: Hue }
  /** where the pointer has been: a net of light runs outward from there over everything it meets. size: how much of half the view's height the subject takes. pane: how bright the net is on the glass in front */
  rub?: { trail: Trail; size: number; pane?: number }
  lamps?: Lamp[]
  key?: V3
  keyPower?: number
  /** soft light from the front */
  fill?: number
  floor?: { y: number; foot: [x: number, z: number, hx: number, hz: number]; spill: number; dots: number; reach: number; mirror: number; hue?: Hue } | null
  fade?: [from: number, to: number]
  /** half width of what casts shadows, and its middle; 0 turns shadows off */
  sun?: number
  sunAt?: V3
  /** the large light is strongest behind this point and fades over this distance */
  pool?: [x: number, y: number, z: number, size: number]
  glow?: number
  fringe?: number
  smear?: number
  exposure?: number
  dim?: number
  /** how far the picture fades out at its left, right, top and bottom, as parts of its size */
  edge?: [number, number, number, number]
  /** left, low, right and high end of a part with words in front of it, as parts of the size, counted from the lower left corner */
  quiet?: [number, number, number, number]
  flow?: number
  /** the colour of the light that runs along the tracks, in the light look */
  run?: V3
  /** light that runs outward through everything that glows */
  pulse?: number
  /** how uneven the stone is */
  bump?: number
  time: number
}

/** Buffers of a figure made of grains; see Engine.grains */
export type Grains = {
  count: number
  ways: { vao: WebGLVertexArrayObject; feed: WebGLTransformFeedback }[]
  goals: { place: WebGLBuffer; face: WebGLBuffer }[]
  goal: number
  now: number
}

export function camera({ eye, at, fov, shift }: Camera, aspect: number): Mat {
  return times(perspective(fov, aspect, 0.3, 90, shift), look(eye, at))
}

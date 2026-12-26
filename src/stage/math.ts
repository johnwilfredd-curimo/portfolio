export type V3 = [x: number, y: number, z: number]
export type Quat = [x: number, y: number, z: number, w: number]
export type Mat = Float32Array

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const outExpo = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * clamp(t)))
export const inOut = (t: number) => {
  const c = clamp(t)
  return c < 0.5 ? 4 * c ** 3 : 1 - (-2 * c + 2) ** 3 / 2
}
export const outBack = (t: number) => {
  const c = clamp(t) - 1
  return 1 + 2.2 * c ** 3 + 1.2 * c ** 2
}

export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const unit = (a: V3): V3 => {
  const l = Math.hypot(...a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
export const mixV = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

/** Turn by an angle around an axis. */
export const spin = (axis: V3, angle: number): Quat => {
  const [x, y, z] = unit(axis), s = Math.sin(angle / 2)
  return [x * s, y * s, z * s, Math.cos(angle / 2)]
}
/** First b, then a. */
export const turn = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
]
export const rotate = (q: Quat, v: V3): V3 => {
  const u: V3 = [q[0], q[1], q[2]], c = cross(u, add(cross(u, v), v, q[3]))
  return add(v, c, 2)
}
export const still: Quat = [0, 0, 0, 1]

/** Column-major projection. shift moves the subject across the frame, in half screens. */
export function perspective(fov: number, aspect: number, near: number, far: number, shift: [number, number] = [0, 0]): Mat {
  const f = 1 / Math.tan((fov * Math.PI) / 360)
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, -shift[0], -shift[1], (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0])
}
export function box(half: number, near: number, far: number): Mat {
  return new Float32Array([1 / half, 0, 0, 0, 0, 1 / half, 0, 0, 0, 0, 2 / (near - far), 0, 0, 0, (far + near) / (near - far), 1])
}
export function look(eye: V3, at: V3, up: V3 = [0, 1, 0]): Mat {
  const z = unit(sub(eye, at)), x = unit(cross(up, z)), y = cross(z, x)
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1])
}
export function times(a: Mat, b: Mat): Mat {
  const out = new Float32Array(16)
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]
  return out
}
/** Where a point lands on a picture of w by h, and how far away it is. */
export function project(cam: Mat, [x, y, z]: V3, w: number, h: number) {
  const px = cam[0] * x + cam[4] * y + cam[8] * z + cam[12], py = cam[1] * x + cam[5] * y + cam[9] * z + cam[13], pw = cam[3] * x + cam[7] * y + cam[11] * z + cam[15]
  return { x: (px / pw / 2 + 0.5) * w, y: (0.5 - py / pw / 2) * h, d: pw }
}

/** Repeatable random numbers. */
export function dice(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return s - Math.floor(s)
}

/** The line that passes through a spot on the picture; x and y run from -1 to 1, y up. */
export function ray({ eye, at, fov, shift = [0, 0] }: { eye: V3; at: V3; fov: number; shift?: [number, number] }, x: number, y: number, aspect: number) {
  const ahead = unit(sub(at, eye)), right = unit(cross(ahead, [0, 1, 0])), up = cross(right, ahead), k = Math.tan((fov * Math.PI) / 360)
  return { eye, dir: unit(add(add(ahead, right, (x - shift[0]) * k * aspect), up, (y - shift[1]) * k)) }
}

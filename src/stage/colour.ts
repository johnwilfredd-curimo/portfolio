import type { V3 } from './math'

const straight = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const curved = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)

export const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as V3
export const hex = (c: V3) => '#' + c.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')

export type Tone = { light: number; strong: number; angle: number }
/** How light and how strong a colour such as #ff8a3c is, and its angle on the colour wheel (OKLab). */
export function wheel(colour: string): Tone {
  const [r, g, b] = rgb(colour).map(straight)
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b)
  const x = 1.978 * l - 2.4286 * m + 0.4506 * s, y = 0.0259 * l + 0.7828 * m - 0.8087 * s
  return { light: 0.2105 * l + 0.7936 * m - 0.0041 * s, strong: Math.hypot(x, y), angle: Math.atan2(y, x) }
}
/** Lightness, strength and angle as red, green and blue. What a screen cannot show gets weaker, not darker. */
export function paint(light: number, strong: number, angle: number): V3 {
  for (let c = strong; ; c *= 0.93) {
    const x = c * Math.cos(angle), y = c * Math.sin(angle), l = (light + 0.3963 * x + 0.2158 * y) ** 3, m = (light - 0.1056 * x - 0.0639 * y) ** 3, s = (light - 0.0895 * x - 1.2915 * y) ** 3
    const out: V3 = [4.0767 * l - 3.3077 * m + 0.231 * s, -1.2684 * l + 2.6098 * m - 0.3413 * s, -0.0042 * l - 0.7034 * m + 1.7076 * s]
    if (c < 0.004 || out.every((v) => v > -0.002 && v < 1.002)) return out.map((v) => curved(Math.min(1, Math.max(0, v)))) as V3
  }
}

/** Five shades from pale to dark: as they are given, or made from one colour. */
export function shades(given: string): Tone[] {
  const all = given.split(' ').map(wheel)
  if (all.length > 1) return all
  const { light: l, strong: c, angle } = all[0]
  return [
    { light: l + (1 - l) * 0.75, strong: c * 0.3, angle },
    { light: l + (1 - l) * 0.4, strong: c * 0.7, angle },
    all[0],
    { light: l * 0.7, strong: c * 0.85, angle },
    { light: l * 0.46, strong: c * 0.55, angle },
  ]
}

/** the pale page, where it is deep and where it is bright */
export type Sky = { low: V3; high: V3 }
/** From two colours, or from one, which is then what the page looks like as a whole. Dark words have to be read on it, so it is never deep or loud. */
export function sky(given: string): Sky {
  const [low, high] = given.split(' ')
  if (high) return { low: rgb(low), high: rgb(high) }
  const one = wheel(low), l = Math.max(one.light, 0.86), c = Math.min(one.strong, 0.075)
  return { low: paint(l - 0.06, c * 1.2, one.angle), high: paint(l + (1 - l) * 0.75, c * 0.35, one.angle) }
}
/** The plain colours that belong to such a page: night, the page itself, and shade, what lies behind words. */
export function plain({ low, high }: Sky) {
  const at = (f: number) => low.map((v, i) => v + (high[i] - v) * f) as V3
  return { night: at(0.6), shade: at(0.84), white: wheel(hex(low)).light > 0.86 }
}

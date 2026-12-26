import { colors, find, pages } from '../looks'
import { paint, shades, sky, wheel } from './colour'
import type { V3 } from './math'

/* The colours of the page's background: light on the black page, ink on the pale one. */

/** Six tones, which the moving parts share out among themselves, each as light on the black page and as ink on the pale one. fog: a faint mist on the black page; run: the light that runs along the tracks of the chip on the pale one. */
export type Hue = { tones: { night: V3; ink: V3 }[]; fog: V3; run: V3 }
/** the light that a scene needs to show a colour: its film curve (GRADE_FRAG) lifts the dark parts */
const lit = (c: V3) => c.map((v) => v * 0.6 + v ** 4 * 0.95) as V3

/** Works something out once for each key. */
function once<T>(make: (key: string) => T) {
  const made = new Map<string, T>()
  return (key: string) => {
    if (!made.has(key)) made.set(key, make(key))
    return made.get(key)!
  }
}

/** The colour of a section, as its words have it. All of them are brought to the same lightness, so none is louder than another. */
export const hue = once((hex): Hue => {
  const { strong, angle } = wheel(hex), c = Math.min(strong, 0.19), one = { night: paint(0.74, c, angle), ink: paint(0.58, c, angle) }
  return { tones: Array.from({ length: 6 }, () => one), fog: paint(0.34, 0.1, angle), run: lit(paint(0.48, c, angle)) }
})

/**
 * Five shades from pale to dark, for the opening. On the black page they are what they are, only the darkest is lifted a little, or it could not be seen there. On the pale page all of them are deeper, for the same reason: white turns to grey.
 */
const range = once((given): Hue => {
  const all = shades(given), main = all.indexOf(all.reduce((a, z) => (z.strong > a.strong + 0.005 ? z : a))), { strong, angle } = all[main], grey = strong < 0.03
  const tones = all.map((c) => {
    const low = Math.max(c.light, 0.42), much = (c.strong * low) / c.light
    // a strong or deep colour gets more light than a pale one, or the pale ones would be all that is seen
    const power = (grey ? 1 : 0.85) + much * (1.15 - low) * 4
    return { night: paint(low, much, c.angle).map((v) => v * power) as V3, ink: paint(0.36 + (c.light - 0.28) * 0.45, Math.min(0.24, c.strong * (1 + Math.max(0, c.light - 0.5) * 1.8)), c.angle) }
  })
  // the strongest shade comes twice, because it gives the palette its name
  return { tones: [...tones, tones[main]], fog: grey ? [0.13, 0.14, 0.17] : paint(0.32, Math.min(strong, 0.1), angle), run: grey ? [0.03, 0.036, 0.055] : lit(paint(0.44, strong, angle)) }
})
const ground = once(sky)

const { dataset } = document.documentElement
/** The colours of the opening and of the pale page, by the names that stand on <html>. The style lab may put colours there themselves. */
export const opening = () => range(find(colors, dataset.first)?.[1] ?? (dataset.first || '#ffffff'))
export const page = () => ground(find(pages, dataset.page)?.[1] ?? (dataset.page || '#ffffff'))

/** What one picture needs. */
export type Air = { tones: V3[]; low: V3; high: V3; fog: V3 }

import { useSyncExternalStore } from 'react'
import { find, fontAt, names, type Face } from '../looks'
import { line } from './letters'

/* The name and the JC mark in the style that stands on <html> (data-name and data-tall, see looks.ts): the site's own capitals, or a font. */

/** How high the site's own capitals are, and how much a font is stretched that has no heights of its own in looks.ts: one for each of the three heights. */
const OWN = [100, 160, 220]
const TALL = [1, 1.2, 1.42]

/** One line of a drawing: a path, or words in a font. x, y: where it starts and stands; tall: how much it is stretched. */
export type Line = { x: number; y: number; tall: number } & ({ path: string } | { text: string; font: { fontFamily: string; fontWeight: number; fontStretch: string; fontSize: number } })
/** foot: where the last line stands. In some fonts the J hangs lower than that. */
export type Drawing = { width: number; height: number; foot: number; lines: Line[] }
/** for wide windows, for tablets, and for phones. apart: for wide windows too, where the head of the photo stands between the first two words */
export type Drawings = { one: Drawing; two: Drawing; three: Drawing; apart?: Drawing }
type Letters = { name: Drawings; mark: Drawing }

const NAME = 'JOHN WILFREDD CURIMO'
/** The name on one, two and three lines. A new one begins before the second and the third word, whatever stands between them. */
const broken = (text: string) => {
  const [first, second, last] = text.split(/(?=wilfredd|curimo)/i)
  return [[text], [first + second, last], [first, second, last]].map((lines) => lines.map((l) => l.trim()))
}
const root = document.documentElement
const between = () => root.dataset.photo === '3' && root.dataset.place?.[0] === 'p'
type Make = (words: string[], extra: number) => Drawing
/** make draws some lines, with this much of the extra height. The name gets the most lines that do not make it too high for its width. */
function name(make: Make, text = NAME): Drawings {
  const lines = broken(text), fit = (from: number, extra: number, most: number) => {
    for (let i = from; i > 0; i--) {
      const d = make(lines[i], extra)
      if (d.height / d.width <= most) return d
    }
    return make(lines[0], extra)
  }
  return { one: make(lines[0], 1), two: fit(1, 0.7, 0.36), three: fit(2, 0.5, 0.66), ...(between() && { apart: parted(make, lines) }) }
}
/** How much of the width the head gets. */
const ROOM = 0.145
/** One line with room for the head after the first word. The letters get narrower for it, not lower. */
function parted(make: Make, [one, , three]: string[][]): Drawing {
  const words = three.map((w) => make([w], 1)), whole = make(one, 1), all = words.reduce((sum, w) => sum + w.width, 0), space = (whole.width - all) / 2
  const width = (all + space) / (1 - ROOM), k = width / whole.width
  let from = 0
  const lines = words.flatMap((w, i) => {
    const put = w.lines.map((l) => ({ ...l, x: l.x + from, y: whole.lines[0].y * k, tall: l.tall * k }))
    from += w.width + (i ? space : width * ROOM)
    return put
  })
  return { width, height: whole.height * k, foot: whole.foot * k, lines }
}
const both = (letters: Make, mark = letters, text?: string): Letters => ({ name: name(letters, text), mark: mark(['JC'], 0) })

const own = (step: number) =>
  both((words, extra) => {
    const tall = 100 + (OWN[step] - 100) * extra, pitch = tall * 1.26, made = words.map((w) => line(w, tall)), foot = pitch * (words.length - 1) + tall
    return { width: Math.max(...made.map((l) => l.width)), height: foot, foot, lines: made.map((l, i) => ({ path: l.path, x: 0, y: i * pitch, tall: 1 })) }
  })

const sheets = new Map<string, Promise<unknown>>()
/** The style sheet of a font, once. index.html already has the one for the style of the site. */
function sheet(id: string, face: Face) {
  let there = sheets.get(id)
  if (!there) {
    there = document.getElementById(id)
      ? Promise.resolve()
      : new Promise((done) => {
          const link = Object.assign(document.createElement('link'), { id, rel: 'stylesheet', href: fontAt(face) })
          link.onload = link.onerror = done
          document.head.append(link)
        })
    sheets.set(id, there)
  }
  return there
}

async function set(key: string, face: Face, step: number) {
  const { family, weight, text = NAME } = face, capitals = text === NAME, most = (face.tall ?? TALL)[step], ctx = document.createElement('canvas').getContext('2d')!
  await sheet(`face-${key}`, face)
  if (!(await document.fonts.load(`${weight} 100px "${family}"`, text)).length) throw new Error(family + ' did not load')
  const letters = (wide: string): Make => (words, extra) => {
    ctx.font = `${wide} ${weight} 100px "${family}"`
    const tall = 1 + (most - 1) * extra, cap = ctx.measureText('H').actualBoundingBoxAscent, made = words.map((w) => ({ text: w, ink: ctx.measureText(w) }))
    const over = Math.max(...made.map((l) => l.ink.actualBoundingBoxAscent)), under = Math.max(...made.map((l) => l.ink.actualBoundingBoxDescent)), pitch = capitals ? cap + Math.max(cap * 0.16, under + cap * 0.04) : over + under + cap * 0.08
    return {
      width: Math.max(...made.map((l) => l.ink.actualBoundingBoxLeft + l.ink.actualBoundingBoxRight)),
      height: (over + pitch * (words.length - 1) + made.at(-1)!.ink.actualBoundingBoxDescent) * tall,
      foot: (over + pitch * (words.length - 1)) * tall,
      lines: made.map((l, i) => ({ text: l.text, x: l.ink.actualBoundingBoxLeft, y: (over + pitch * i) * tall, tall, font: { fontFamily: `"${family}"`, fontWeight: weight, fontStretch: wide, fontSize: 100 } })),
    }
  }
  // the mark is too small for letters as narrow as those of the name can be
  return both(letters(face.wide?.[step] ?? 'normal'), letters('normal'), text)
}

/** What stands on <html>: a name from looks.ts, or a font as the style lab writes it, such as "Bebas Neue:700". Nothing for the site's own capitals. */
function faceOf(key: string): Face | undefined {
  const known = find(names, key)
  if (known || !key) return known?.[1]
  const [family, weight = '400'] = key.split(':')
  return { family, weight: +weight, axes: weight === '400' ? undefined : `wght@${weight}` }
}

/** ready: false while the font is on its way when the page opens. The photo and the figures hang from the letters, so nothing is shown before that. */
let made: Letters & { style: string; ready: boolean } = { style: '', ready: false, ...own(0) }
let wanted = ''
const listeners = new Set<() => void>()

async function change() {
  const key = root.dataset.name ?? '', step = Math.min(2, Math.max(0, Number(root.dataset.tall ?? 1) || 0)), style = `${key} ${step} ${between()}`, face = faceOf(key)
  wanted = style
  if (style === made.style) return
  let next: Letters
  try {
    next = face ? await Promise.race([set(key, face, step), new Promise<never>((_, no) => setTimeout(() => no(new Error(face.family + ' takes too long')), made.ready ? 9000 : 2500))]) : own(step)
  } catch (error) {
    console.warn('The name keeps its style:', error)
    if (made.ready) return
    next = own(step)
  }
  // something else may have been chosen while the font was on its way
  if (style !== wanted) return
  made = { style, ready: true, ...next }
  for (const f of listeners) f()
}
new MutationObserver(change).observe(root, { attributes: true, attributeFilter: ['data-name', 'data-tall', 'data-place', 'data-photo'] })
void change()

export const letters = () => made
export const onLetters = (f: () => void) => {
  listeners.add(f)
  return () => void listeners.delete(f)
}
export const useLetters = () => useSyncExternalStore(onLetters, letters)

/** Draws one of them on a canvas around the point 0, 0, as large as this box allows. */
export function stamp(c: CanvasRenderingContext2D, { width, height, lines }: Drawing, wide: number, high: number) {
  const k = Math.min(wide / width, high / height)
  for (const l of lines) {
    c.save()
    c.scale(k, k)
    c.translate(l.x - width / 2, l.y - height / 2)
    c.scale(1, l.tall)
    if ('path' in l) c.fill(new Path2D(l.path), 'evenodd')
    else {
      const { fontStretch, fontWeight, fontSize, fontFamily } = l.font
      c.font = `${fontStretch} ${fontWeight} ${fontSize}px ${fontFamily}`
      c.fillText(l.text, 0, 0)
    }
    c.restore()
  }
}

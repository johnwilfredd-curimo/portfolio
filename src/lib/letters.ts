/** A corner of a letter: x, y and how round it is. Letters are 100 units tall. */
type Corner = [x: number, y: number, round: number]
/** middle: between these two heights lie the bars and cuts that stay in the middle when the letter gets taller; what is above keeps to the top, what is below to the foot. */
type Glyph = { width: number; middle: [number, number]; shapes: Corner[][] }

const slot = (x0: number, y0: number, x1: number, y1: number, r: number): Corner[] => [
  [x0, y0, r],
  [x0, y1, r],
  [x1, y1, r],
  [x1, y0, r],
]

/* Wide, heavy letters with one large radius outside, a small one inside, and a thin cut where strokes meet. */
const glyphs: Record<string, Glyph> = {
  J: { width: 94, middle: [50, 50], shapes: [[[57, 0, 4], [94, 0, 4], [94, 100, 44], [0, 100, 40], [0, 55, 4], [35, 55, 4], [35, 66, 7], [50, 66, 3], [57, 59, 3]]] },
  O: { width: 124, middle: [50, 50], shapes: [[[0, 0, 44], [124, 0, 44], [124, 100, 44], [0, 100, 44]], slot(37, 35, 87, 65, 9)] },
  H: { width: 112, middle: [20, 80], shapes: [[[0, 0, 4], [37, 0, 4], [37, 33, 5], [75, 33, 5], [75, 0, 4], [112, 0, 4], [112, 100, 4], [75, 100, 4], [75, 74, 3], [68, 67, 3], [37, 67, 5], [37, 100, 4], [0, 100, 4]]] },
  N: { width: 116, middle: [50, 50], shapes: [[[0, 0, 4], [30, 0, 4], [38, 8, 2], [46, 0, 4], [116, 0, 44], [116, 100, 4], [79, 100, 4], [79, 35, 9], [37, 35, 9], [37, 100, 4], [0, 100, 4]]] },
  W: { width: 172, middle: [40, 40], shapes: [[[0, 0, 4], [37, 0, 4], [37, 65, 9], [68, 65, 9], [68, 16, 4], [104, 16, 4], [104, 65, 9], [135, 65, 9], [135, 0, 4], [172, 0, 4], [172, 100, 44], [94, 100, 4], [86, 92, 2], [78, 100, 4], [0, 100, 44]]] },
  I: { width: 37, middle: [30, 80], shapes: [[[0, 0, 4], [37, 0, 4], [37, 100, 4], [0, 100, 4], [0, 66, 3], [11, 60, 2], [11, 56, 2], [0, 56, 3]]] },
  L: { width: 84, middle: [50, 50], shapes: [[[0, 0, 4], [37, 0, 4], [37, 65, 9], [84, 65, 4], [84, 100, 4], [0, 100, 42]]] },
  F: { width: 98, middle: [38, 90], shapes: [[[0, 0, 42], [98, 0, 4], [98, 33, 4], [45, 33, 7], [45, 44, 7], [90, 44, 4], [90, 76, 4], [44, 76, 3], [37, 83, 3], [37, 100, 4], [0, 100, 4]]] },
  R: { width: 116, middle: [36, 80], shapes: [[[0, 0, 4], [113, 0, 40], [113, 67, 28], [90, 67, 1], [116, 100, 4], [73, 100, 4], [50, 71, 3], [37, 71, 4], [37, 100, 4], [0, 100, 4]], slot(37, 30, 77, 42, 6)] },
  E: { width: 98, middle: [33, 67], shapes: [[[0, 0, 42], [98, 0, 4], [98, 28, 4], [44, 28, 5], [44, 37, 5], [90, 37, 4], [90, 63, 4], [44, 63, 5], [44, 72, 5], [98, 72, 4], [98, 100, 4], [0, 100, 42]]] },
  D: { width: 118, middle: [40, 60], shapes: [[[0, 0, 4], [118, 0, 46], [118, 100, 46], [0, 100, 4], [0, 57, 3], [10, 51, 2], [10, 47, 2], [0, 47, 3]], slot(37, 35, 81, 65, 9)] },
  C: { width: 110, middle: [50, 50], shapes: [[[0, 0, 44], [110, 0, 4], [110, 35, 4], [37, 35, 9], [37, 65, 9], [102, 65, 3], [110, 73, 3], [110, 100, 4], [0, 100, 44]]] },
  U: { width: 116, middle: [50, 50], shapes: [[[0, 0, 4], [37, 0, 4], [37, 65, 9], [79, 65, 9], [79, 0, 4], [116, 0, 4], [116, 100, 4], [86, 100, 4], [78, 92, 2], [70, 100, 4], [0, 100, 44]]] },
  M: { width: 172, middle: [50, 50], shapes: [[[0, 0, 4], [30, 0, 4], [38, 8, 2], [46, 0, 4], [172, 0, 44], [172, 100, 4], [135, 100, 4], [135, 35, 9], [104, 35, 9], [104, 84, 4], [68, 84, 4], [68, 35, 9], [37, 35, 9], [37, 100, 4], [0, 100, 4]]] },
}

const GAP = 7
const SPACE = 46

function outline(corners: Corner[], dx: number, more: number, [from, to]: [number, number]) {
  const n = (v: number) => +v.toFixed(2)
  return (
    corners
      .map(([x, y, round]): Corner => [x, y + (y > to ? more : y >= from ? more / 2 : 0), round])
      .map(([x, y, round], i, all) => {
        const [ax, ay] = all[(i + all.length - 1) % all.length]
        const [bx, by] = all[(i + 1) % all.length]
        const la = Math.hypot(ax - x, ay - y), lb = Math.hypot(bx - x, by - y)
        const r = Math.min(round, la / 2 + 6, lb / 2 + 6, la, lb)
        const start = [x + ((ax - x) / la) * r + dx, y + ((ay - y) / la) * r]
        const end = [x + ((bx - x) / lb) * r + dx, y + ((by - y) / lb) * r]
        // a little fuller than a circle, as the corners of a pressed metal plate are
        const k = 0.6
        return `${i ? 'L' : 'M'}${n(start[0])} ${n(start[1])}C${n(start[0] + (x + dx - start[0]) * k)} ${n(start[1] + (y - start[1]) * k)} ${n(end[0] + (x + dx - end[0]) * k)} ${n(end[1] + (y - end[1]) * k)} ${n(end[0])} ${n(end[1])}`
      })
      .join('') + 'Z'
  )
}

/** One line of the site's own capitals as an SVG path, 100 units tall or more. Taller letters keep the weight of their strokes; only the straight parts get longer. */
export function line(text: string, tall = 100) {
  let x = 0
  let path = ''
  for (const char of text.toUpperCase()) {
    const glyph = glyphs[char]
    if (!glyph) {
      x += SPACE - GAP
      continue
    }
    path += glyph.shapes.map((shape) => outline(shape, x, tall - 100, glyph.middle)).join('')
    x += glyph.width + GAP
  }
  return { path, width: x - GAP }
}

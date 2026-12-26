import { letters, stamp } from '../lib/faces'
import { dice } from './math'

export const ETCH = { name: 0, tracks: [1, 2, 3], pads: 4, coil: 5, comb: 6, code: 7, cross: 8, weave: 9, frame: 10, dots: 11, plain: 12, arrow: 13, wires: 14, bars: 15 }

/** Fine circuit patterns for the faces of the blocks: a sheet of 4 by 4 drawings, white on black. */
export function etch() {
  const sheet = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 })
  const c = sheet.getContext('2d')!
  c.fillStyle = '#000'
  c.fillRect(0, 0, 1024, 1024)
  c.strokeStyle = c.fillStyle = '#fff'
  c.lineCap = c.lineJoin = 'round'
  const roll = dice(41)
  const cell = (at: number, draw: () => void, width = 3) => {
    c.save()
    c.translate((at % 4) * 256, Math.floor(at / 4) * 256)
    c.beginPath()
    c.rect(4, 4, 248, 248)
    c.clip()
    c.lineWidth = width
    draw()
    c.restore()
  }
  const path = (...p: number[]) => {
    c.beginPath()
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
    c.stroke()
  }
  const ring = (x: number, y: number, r: number) => {
    c.beginPath()
    c.arc(x, y, r, 0, 7)
    c.stroke()
  }
  const dot = (x: number, y: number, r: number) => {
    c.beginPath()
    c.arc(x, y, r, 0, 7)
    c.fill()
  }

  cell(ETCH.name, () => {
    c.strokeRect(22, 22, 212, 212)
    c.save()
    c.translate(128, 128)
    stamp(c, letters().mark, 152, 112)
    c.restore()
    for (const [x, y] of [[36, 36], [220, 36], [36, 220], [220, 220]]) dot(x, y, 4)
  })
  ETCH.tracks.forEach((at, k) =>
    cell(at, () => {
      for (let i = 0; i < 9; i++) {
        const y = 24 + i * 26, bend = 60 + roll() * 110, up = (roll() < 0.5 ? -1 : 1) * 13 * (1 + k)
        path(-4, y, bend, y, bend + Math.abs(up), y + up, 260, y + up)
        if (roll() < 0.5) ring(bend, y, 6)
      }
    }),
  )
  cell(ETCH.pads, () => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (x < 2 || x > 5 || y < 2 || y > 5) dot(30 + x * 28, 30 + y * 28, 6)
    c.strokeRect(92, 92, 72, 72)
  })
  cell(ETCH.coil, () => {
    const p: number[] = []
    for (let i = 0; i < 11; i++) {
      const r = 104 - i * 9
      p.push(128 - r, 128 - r, 128 + r, 128 - r, 128 + r, 128 + r, 128 - r + 9, 128 + r, 128 - r + 9, 128 - r + 9)
    }
    path(...p)
  })
  cell(ETCH.comb, () => {
    for (let i = 0; i < 16; i++) path(20 + i * 14.4, i % 2 ? 40 : 20, 20 + i * 14.4, i % 2 ? 236 : 216)
    path(20, 20, 222, 20)
    path(34, 236, 236, 236)
  })
  cell(ETCH.code, () => {
    for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) if (roll() < 0.48 || !x || y === 12) c.fillRect(24 + x * 16, 24 + y * 16, 14, 14)
  })
  cell(ETCH.cross, () => {
    ring(128, 128, 88)
    ring(128, 128, 34)
    path(128, 10, 128, 246)
    path(10, 128, 246, 128)
  })
  cell(ETCH.weave, () => {
    for (let i = -8; i < 9; i++) path(i * 32, 0, i * 32 + 256, 256)
  }, 2)
  cell(ETCH.frame, () => {
    c.strokeRect(20, 20, 216, 216)
    c.strokeRect(36, 36, 184, 184)
    dot(52, 52, 5)
  })
  cell(ETCH.dots, () => {
    for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) dot(18 + x * 22, 18 + y * 22, 2.6)
  })
  cell(ETCH.plain, () => c.strokeRect(16, 16, 224, 224), 2)
  cell(ETCH.arrow, () => {
    path(40, 200, 40, 40, 200, 40)
    path(40, 40, 216, 216)
    ring(216, 216, 10)
  })
  cell(ETCH.wires, () => {
    for (let i = 0; i < 6; i++) path(20 + i * 14, -4, 20 + i * 14, 120 - i * 14, 120 - i * 2, 220 - i * 14 - i * 2, 260, 220 - i * 16)
    for (let i = 0; i < 5; i++) dot(180, 24 + i * 22, 6)
  })
  cell(ETCH.bars, () => {
    for (let i = 0; i < 24; i++) c.fillRect(20 + i * 9, 50, roll() < 0.4 ? 6 : 3, 156)
  })
  return sheet
}

import { shifted } from './scramble'
import { calm, cover, pointer, tick } from './ticker'

/* A light follows the pointer over the words. Letters that its edge passes are other signs for a moment. */

const REACH = 135
/** seconds a letter needs to become itself again */
const SETTLE = 0.24

type Lit = {
  text: string
  layers: Text[]
  over: HTMLElement
  places: Float32Array
  inside: Uint8Array
  left: Float32Array
  shown: string
  wide: number
  size: number
}

const words = new Map<HTMLElement, { text: string; over: boolean; lit?: Lit }>()
let lighted = 0
let stop: (() => void) | undefined
let down = false
/** a finger that scrolls the page still carries the light, which pointer events alone would not tell */
let finger: { x: number; y: number } | null = null

function light(el: HTMLElement, text: string): Lit {
  const [plain, show, base, over] = Array.from({ length: 4 }, () => document.createElement('span'))
  plain.className = 'sr-only'
  plain.textContent = text
  show.ariaHidden = 'true'
  show.className = 'torch'
  over.className = 'torch__lit'
  const layers = [base, over].map((l) => l.appendChild(document.createTextNode(text)))
  show.append(base, over)
  el.replaceChildren(plain, show)
  const lit: Lit = { text, layers, over, places: new Float32Array(text.length * 2), inside: new Uint8Array(text.length), left: new Float32Array(text.length), shown: text, wide: 0, size: 0 }
  measure(el, lit)
  return lit
}
function measure(el: HTMLElement, lit: Lit) {
  const box = el.getBoundingClientRect(), range = document.createRange()
  for (let i = 0; i < lit.text.length; i++) {
    range.setStart(lit.layers[0], i)
    range.setEnd(lit.layers[0], i + 1)
    const r = range.getBoundingClientRect()
    lit.places[i * 2] = r.left + r.width / 2 - box.left
    lit.places[i * 2 + 1] = r.top + r.height / 2 - box.top
  }
  lit.wide = box.width
}
const write = (lit: Lit, text: string) => {
  if (lit.shown === text) return
  lit.shown = text
  for (const layer of lit.layers) layer.data = text
}
export function douse(el: HTMLElement) {
  const word = words.get(el)
  if (!word?.lit) return
  word.lit = undefined
  lighted--
  el.textContent = word.text
}

function run({ dt }: { dt: number }) {
  const at = finger ?? (pointer.x >= 0 && !pointer.touch ? pointer : null)
  if (!at && !lighted) return
  const marked = !(getSelection()?.isCollapsed ?? true)
  for (const [el, word] of words) {
    const box = el.getBoundingClientRect(), shown = box.bottom > 0 && box.top < innerHeight
    const x = at ? at.x - box.left : 0, y = at ? at.y - box.top : 0
    // nothing under an open project or menu is lit
    const near = !!at && shown && (word.over || !cover.on) && x > -REACH && x < box.width + REACH && y > -REACH && y < box.height + REACH
    if (!word.lit) {
      // words that are still being written, or marked to be copied, are left alone
      if (!near || down || marked || el.dataset.busy !== undefined) continue
      word.lit = light(el, word.text)
      lighted++
    }
    const { lit } = word
    if (Math.abs(lit.wide - box.width) > 1) measure(el, lit)
    lit.size += ((near ? 1 : 0) - lit.size) * Math.min(1, dt * (near ? 9 : 6))
    if (near) {
      lit.over.style.setProperty('--x', `${x.toFixed(1)}px`)
      lit.over.style.setProperty('--y', `${y.toFixed(1)}px`)
    }
    lit.over.style.setProperty('--r', `${(REACH * lit.size).toFixed(1)}px`)
    if (down || marked) {
      write(lit, lit.text)
      lit.left.fill(0)
      continue
    }
    let busy = false, out = ''
    const edge = REACH * 0.78 * lit.size
    for (let i = 0; i < lit.text.length; i++) {
      const inside = near && Math.hypot(lit.places[i * 2] - x, lit.places[i * 2 + 1] - y) < edge ? 1 : 0
      if (inside !== lit.inside[i]) {
        lit.inside[i] = inside
        lit.left[i] = SETTLE * (0.45 + Math.random() * 0.75)
      }
      if (lit.left[i] > 0) {
        lit.left[i] -= dt
        busy = true
      }
      out += lit.left[i] > 0 ? shifted(lit.text[i], Math.ceil((lit.left[i] / SETTLE) * 5)) : lit.text[i]
    }
    write(lit, out)
    if (!near && !busy && lit.size < 0.02) douse(el)
  }
}

if (!calm()) {
  const follow = (e: TouchEvent) => (finger = e.touches.length ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null)
  for (const name of ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const) addEventListener(name, follow, { passive: true })
  // the plain words are back before the mouse starts to mark them
  addEventListener('pointerdown', (e) => (down = e.pointerType === 'mouse'), { passive: true })
  for (const name of ['pointerup', 'pointercancel'] as const) addEventListener(name, () => (down = false), { passive: true })
}

/** The words of this element answer to the light from now on. */
export function hold(el: HTMLElement, text: string) {
  if (calm()) return () => {}
  words.set(el, { text, over: !!el.closest('dialog') })
  stop ??= tick(run)
  return () => {
    douse(el)
    words.delete(el)
    if (words.size) return
    stop?.()
    stop = undefined
  }
}

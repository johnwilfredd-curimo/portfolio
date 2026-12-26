import { useRef, useSyncExternalStore } from 'react'
import { useStage } from '../lib/stage'
import { day } from '../lib/theme'
import { calm, pointer, scroll } from '../lib/ticker'
import { hue, opening, page, type Air } from '../stage/air'
import { mixV } from '../stage/math'
import { network, type Network } from '../stage/network'
import { Web } from '../stage/web'

const root = document.documentElement
const watch = (f: () => void) => {
  const eye = new MutationObserver(f)
  eye.observe(root, { attributes: true, attributeFilter: ['data-first', 'data-page'] })
  addEventListener('scroll', f, { passive: true })
  return () => {
    eye.disconnect()
    removeEventListener('scroll', f)
  }
}
/** What the one still picture of reduced motion depends on: the colours that stand on <html> (looks.ts), and the section that is being read. */
const chosen = () => `${root.dataset.first} ${root.dataset.page} ${calm() ? here() : ''}`

/** The colour of the section that has reached the middle of the screen; none in the opening, which has shades of its own. */
function here() {
  let found = ''
  for (const s of document.querySelectorAll<HTMLElement>('main > section[id]')) if (s.getBoundingClientRect().top < innerHeight * 0.45) found = s.id === 'top' ? '' : getComputedStyle(s).getPropertyValue('--hue').trim()
  return found
}
/** Everything one picture needs, in the look of this moment. */
function mixed(part: string): Air {
  const { tones, fog } = part ? hue(part) : opening()
  return { tones: tones.map((t) => mixV(t.night, t.ink, day.now)), fog, ...page() }
}

/** The page's background, behind everything: small groups of points that drift and join up, in the colour of the section that is being read. */
export function Backdrop() {
  // with reduced motion nothing but this would draw it again
  useSyncExternalStore(watch, chosen)
  const lean = useRef<[number, number]>([0, 0]), spent = useRef(0), web = useRef<Web>(null), made = useRef<{ wide: number; net: Network }>(null), air = useRef<{ now: Air; at: number; part: string }>(null)
  const canvas = useStage(
    ({ engine, out, canvas, w, h, ratio, t, dt, still }) => {
      // thirty pictures a second are plenty for something this soft; thin lines that follow a mouse get sixty
      const mouse = pointer.x >= 0 && !pointer.touch
      spent.current += dt
      if (!still && spent.current < (mouse ? 0.012 : 0.028)) return
      const step = still ? 0 : Math.min(spent.current, 0.1), x = mouse ? (pointer.x / innerWidth) * 2 - 1 : 0, y = mouse ? (pointer.y / innerHeight) * 2 - 1 : 0, k = Math.min(1, step * 1.5)
      spent.current = 0
      lean.current = [lean.current[0] + (x - lean.current[0]) * k, lean.current[1] + (y - lean.current[1]) * k]

      const a = (air.current ??= { now: mixed(''), at: -1, part: '' })
      if (still || t - a.at > 0.25) {
        a.at = t
        a.part = here()
      }
      const goal = mixed(a.part), f = still ? 1 : Math.min(1, step * 2.2)
      a.now = { tones: a.now.tones.map((c, i) => mixV(c, goal.tones[i], f)), low: mixV(a.now.low, goal.low, f), high: mixV(a.now.high, goal.high, f), fog: mixV(a.now.fog, goal.fog, f) }

      const wide = w / h, now = made.current
      if (!now || Math.abs(now.wide / wide - 1) > 0.15) made.current = { wide, net: network(wide) }
      const { net } = made.current!, sheet = (web.current ??= new Web()), box = canvas.getBoundingClientRect()
      sheet.begin(w, h, ratio, a.now.tones, net.focus)
      net.draw(sheet, { t, dt: step, scroll: scroll.y / innerHeight, lean: lean.current, hand: mouse ? { x: (pointer.x - box.left) * ratio, y: h - (pointer.y - box.top) * ratio } : null })
      engine.web(sheet, t, a.now, 0.86, out)
    },
    { most: 1_150_000 },
  )
  return <canvas ref={canvas} className="backdrop" aria-hidden="true" />
}

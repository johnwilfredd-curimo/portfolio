import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { Item } from '../content'
import { useOpenProject } from '../lib/open'
import { sound, touch } from '../lib/sound'
import { engine } from '../lib/stage'
import { onTheme } from '../lib/theme'
import { calm, cover, pointer, tick } from '../lib/ticker'
import { Drift } from '../stage/drift'
import type { Engine } from '../stage/engine'
import { figures, type Figure } from '../stage/figures'
import { Blocks, camera, hue, type Lamp, type Shot } from '../stage/shot'
import { Trail } from '../stage/trail'
import { Decode } from './Decode'

/** How each small scene is filmed, in the row and as the starting point of the opened view. */
function film(figure: Figure, blocks: Blocks, lamps: Lamp[], t: number): Shot {
  blocks.clear()
  lamps.length = 0
  figure.draw(t % figure.loop, blocks, lamps)
  const wide = !!figure.wide
  return {
    camera: wide ? { eye: [0.7, 0.9, 7.4], at: [0, -0.06, 0], fov: 20 } : { eye: [0.9, 1.1, 8.4], at: [0, 0, 0], fov: 25 },
    moving: blocks,
    lamps,
    floor: { y: wide ? -0.93 : -1.47, foot: [0, 0, 0.6, 0.3], spill: 0.2, dots: 0, reach: 6, mirror: 1, hue: hue(figure.tone) },
    fade: [30, 40],
    sun: 2.4,
    key: [-0.75, 0.75, -0.02],
    keyPower: 1.95,
    fill: 0.085,
    bump: 0.3,
    glow: 0.13,
    time: t,
  }
}

const blocks = new Blocks(256)
const lamps: Lamp[] = []
/** how much of half a card's height the net counts as one step out */
const NET = 0.74

/** A curved row of small moving scenes. It drifts by itself, can be dragged, and each one opens. */
export function Row({ items, wide = false, label }: { items: Item[]; wide?: boolean; label: string }) {
  const root = useRef<HTMLDivElement>(null), openProject = useOpenProject(), [paused, setPaused] = useState(false), halted = useRef(false)
  // five wide scenes need a second round to fill a very wide screen
  const cards = wide ? [...items, ...items] : items

  useEffect(() => {
    halted.current = paused
  }, [paused])

  useEffect(() => {
    const el = root.current!, all = [...el.querySelectorAll<HTMLElement>('.card')], views = all.map((c) => c.querySelector('canvas')!), pens = views.map((v) => v.getContext('2d')!)
    let made: Engine | null = null, at = wide ? 0.04 : 0.1, speed = 0, held: { x: number; id: number; moved: number } | null = null, goal: number | null = null, seen = false, stop: (() => void) | undefined
    let step = 0.2, radius = 900, w = 0, h = 0, pw = 0, ph = 0, round = 0, reach = 1, over = -1
    const gone: (boolean | undefined)[] = []
    const lines = all.map((_, i) => new Drift(i * 7 + (wide ? 60 : 3), wide ? 10 : 8, wide ? [1.75, 0.95, 1.2] : [1.05, 1.35, 1]))
    // a net of light under the pointer, for the card that has it and the one that had it last
    const nets = new Map<number, Trail>()
    const measure = () => {
      const s = getComputedStyle(el), gap = parseFloat(s.getPropertyValue('--gap')), view = parseFloat(s.getPropertyValue('--view'))
      w = all[0].offsetWidth
      h = all[0].offsetHeight
      step = parseFloat(s.getPropertyValue('--step'))
      radius = (w + gap) / step
      const k = Math.min(devicePixelRatio || 1, 1.6) * (h > 300 ? 1 : 1.15)
      pw = Math.round(w * k)
      ph = Math.round(h * k)
      for (const v of views) if (v.width !== pw || v.height !== ph) Object.assign(v, { width: pw, height: ph })
      // the angle at which a card has left the screen
      for (reach = 0.05; reach < 1.35; reach += 0.02) {
        const x = Math.sin(reach) * radius, z = (1 - Math.cos(reach)) * radius
        if (((x - w * 0.62) * view) / Math.max(view - z, 60) > innerWidth / 2) break
      }
      if (!stop) place(0)
    }
    const angle = (i: number) => {
      const whole = all.length * step, a = (((i * step - at) % whole) + whole * 1.5) % whole
      return a - whole / 2
    }
    const place = (t: number) => {
      round++
      all.forEach((card, i) => {
        // only what has changed is written, because every write makes the browser work out the card's style again
        const a = angle(i), out = Math.abs(a) > reach
        if (out !== gone[i]) {
          gone[i] = out
          card.style.visibility = out ? 'hidden' : ''
        }
        if (out) return
        card.style.transform = `translate(-50%, -50%) translate3d(${(Math.sin(a) * radius).toFixed(1)}px, 0, ${((1 - Math.cos(a)) * radius).toFixed(1)}px) rotateY(${(-a).toFixed(4)}rad)`
        // every card is drawn on every second frame, half of them on each; the one under the pointer on all of them
        const net = nets.get(i)
        if (!made || made.lost || (t && !net && (round + i) % 2)) return
        const n = i % items.length, figure = figures[items[n].figure], shot = film(figure, blocks, lamps, t + n * 1.7 + (t ? 0 : figure.loop * 0.62))
        if (net) shot.rub = { trail: net, size: NET, pane: 0.62 }
        made.draw(shot, pw, ph, pens[i], 0)
        lines[i].draw(pens[i], camera(shot.camera, pw / ph), pw, ph, pw / w, t, 1, 0.8)
        if (card.dataset.on === undefined) card.dataset.on = ''
      })
    }
    const run = ({ t, dt }: { t: number; dt: number }) => {
      if (cover.on) return
      const before = at
      if (goal !== null) {
        const whole = all.length * step, d = ((((goal - at) % whole) + whole * 1.5) % whole) - whole / 2
        at += d * Math.min(1, dt * 6)
      } else if (!held) {
        const drift = halted.current ? 0 : wide ? 0.035 : 0.042
        speed += (drift - speed) * Math.min(1, dt * (Math.abs(speed) > 0.2 ? 1.6 : 2.6))
        at += speed * dt
      }
      let rubbed = 0
      if (over >= 0 && !nets.has(over)) nets.set(over, new Trail())
      for (const [i, net] of nets) {
        const box = all[i].getBoundingClientRect(), x = ((pointer.x - box.left) / box.width) * 2 - 1, y = 1 - ((pointer.y - box.top) / box.height) * 2
        net.update(dt, (x * w) / h / NET, y / NET, i === over && !pointer.touch && pointer.x >= 0 && Math.abs(x) < 1 && Math.abs(y) < 1)
        rubbed = Math.max(rubbed, net.energy)
        if (i !== over && !net.on) nets.delete(i)
      }
      place(t)
      sound.level('glass', Math.max(held ? Math.min(1, (Math.abs(at - before) / dt) * 0.5) : 0, rubbed * 0.9))
    }
    const wake = () => {
      stop?.()
      stop = undefined
      if (!seen) return
      if (calm()) return place(0)
      stop = tick(run)
    }
    const sight = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      if (!seen) sound.level('glass', 0)
      if (seen && !made) void engine().then((m) => ((made = m), wake()))
      wake()
    })
    const sizes = new ResizeObserver(measure)

    const down = (e: PointerEvent) => {
      if (e.button) return
      held = { x: e.clientX, id: e.pointerId, moved: 0 }
      goal = null
    }
    const move = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return
      const dx = e.clientX - held.x
      held.x = e.clientX
      held.moved += Math.abs(dx)
      if (held.moved > 6 && !el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId)
      at -= (dx / radius) * 0.86
      speed = speed * 0.7 - (dx / radius) * 60 * 0.3 * 0.86
      if (calm()) place(0)
    }
    const up = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return
      if (held.moved > 6) {
        // a drag is not a tap
        el.dataset.dragged = ''
        setTimeout(() => delete el.dataset.dragged, 60)
      } else speed = 0
      speed = Math.max(-2.4, Math.min(2.4, speed))
      held = null
    }
    const focus = (e: FocusEvent) => {
      const card = (e.target as HTMLElement).closest<HTMLElement>('.card')
      if (!card?.matches(':focus-visible')) return
      goal = all.indexOf(card) * step
      if (calm()) {
        at = goal
        place(0)
      }
    }
    const blur = () => (goal = null)
    const point = (e: PointerEvent) => (over = e.pointerType === 'mouse' ? all.indexOf((e.target as HTMLElement).closest<HTMLElement>('.card')!) : -1)
    const away = () => (over = -1)
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      at += e.deltaX / radius
      if (calm()) place(0)
    }
    measure()
    sizes.observe(el)
    sight.observe(el)
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerover', point)
    el.addEventListener('pointerleave', away)
    // released anywhere, also outside the row
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    el.addEventListener('focusin', focus)
    el.addEventListener('focusout', blur)
    el.addEventListener('wheel', wheel, { passive: false })
    const look = onTheme(() => calm() && place(0))
    return () => {
      stop?.()
      look()
      sizes.disconnect()
      sight.disconnect()
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerover', point)
      el.removeEventListener('pointerleave', away)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
      el.removeEventListener('focusin', focus)
      el.removeEventListener('focusout', blur)
      el.removeEventListener('wheel', wheel)
    }
  }, [items, wide])

  return (
    <div className={`row ${wide ? 'row--wide' : ''}`}>
      <div className="row__arc" ref={root} role="group" aria-label={label} onDragStart={(e) => e.preventDefault()}>
        {cards.map((item, i) => {
          const copy = i >= items.length
          return (
            <button
              key={i}
              type="button"
              className="card"
              style={{ '--tone': figures[item.figure].tone } as CSSProperties}
              aria-haspopup="dialog"
              aria-hidden={copy || undefined}
              tabIndex={copy ? -1 : undefined}
              aria-label={`${item.name}, ${item.tag}. Open`}
              onPointerEnter={touch.onPointerEnter}
              // a copy is hidden from screen readers, so it must not take the focus either
              onMouseDown={(e) => copy && e.preventDefault()}
              onClick={(e) => {
                if (root.current?.dataset.dragged !== undefined) return
                const box = e.currentTarget.getBoundingClientRect(), turned = new DOMMatrix(getComputedStyle(e.currentTarget).transform)
                openProject(item, { x: box.left + box.width / 2, y: box.top + box.height / 2, w: box.width, h: box.height, yaw: Math.atan2(turned.m13, turned.m11) })
              }}
            >
              <img className="card__still" src={item.img.src} alt="" loading="lazy" width={item.img.width} height={item.img.height} />
              <canvas aria-hidden="true" />
              <span className="card__name">
                <Decode text={item.name} as="'text'," />
              </span>
              <span className="card__tag">
                <svg viewBox="0 0 10 10" aria-hidden="true">
                  <path d="M2.4 1.2 8.6 5 2.4 8.8z" />
                </svg>
                <Decode text={item.tag} />
              </span>
            </button>
          )
        })}
      </div>
      <p className="row__hint">
        <span>Drag to see more. Tap any project to open it, with sound.</span>
        <button type="button" className="row__pause" aria-pressed={paused} onClick={() => setPaused(!paused)} {...touch}>
          <Decode text={paused ? 'Move the row' : 'Pause the row'} as="camelCase()" />
        </button>
      </p>
    </div>
  )
}

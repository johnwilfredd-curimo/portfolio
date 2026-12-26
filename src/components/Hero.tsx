import { useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from 'react'
import { stats } from '../content'
import { useLetters } from '../lib/faces'
import { sound, touch } from '../lib/sound'
import { ray, useStage } from '../lib/stage'
import { calm, pointer, scroll } from '../lib/ticker'
import { opening } from '../stage/air'
import { Chip } from '../stage/chip'
import { traceLinks } from '../stage/links'
import { clamp, inOut, mix, smooth, type V3 } from '../stage/math'
import { Decode } from './Decode'
import { Name } from './Name'

const FOV = 34
/** half the chip's width in its own units, over twice the tangent of half the view */
const SPAN = 4.94 / (2 * Math.tan((FOV * Math.PI) / 360))

/* Where the three parts of the opening stand, from left to right: t the words, c the chip, p the photo (data-place on <html>, see looks.ts). */
const root = document.documentElement
const place = () => root.dataset.place ?? 'tcp'
const watch = (f: () => void) => {
  const eye = new MutationObserver(f)
  eye.observe(root, { attributes: true, attributeFilter: ['data-place', 'data-photo', 'data-text'] })
  return () => eye.disconnect()
}

type Box = { left: number; top: number; w: number; h: number }
/** Where a part of the opening is laid out, without what moves it. */
function laid(part: HTMLElement, inside: HTMLElement): Box {
  const box = { left: 0, top: 0, w: part.offsetWidth, h: part.offsetHeight }
  for (let e: HTMLElement | null = part; e && e !== inside; e = e.offsetParent as HTMLElement | null) {
    box.left += e.offsetLeft
    box.top += e.offsetTop
  }
  return box
}

type Spot = { x: number; y: number; r: number }
/**
 * On a wide screen the chip has words at its left, below its left corner. It gives way to them: it moves as far as the figures above it allow, and gets smaller if that is not enough.
 * edge: its right end. top: what it must stay below. words: the upper right corners of what it must stay clear of.
 */
function beside(first: Spot, edge: number, top: number, words: { x: number; y: number }[]): Spot {
  for (let r = first.r; r > first.r * 0.4; r *= 0.98) {
    const x = edge - r, lo = top + 0.58 * r
    // seen from above, the chip is a diamond: how far below its middle its lower left side is, where the words end
    const hi = Math.min(...words.map((c) => {
      const along = Math.min(1, ((c.x - x) / r + 0.95) / 0.95)
      return c.y - (along <= 0 ? -1 : 0.2 + 0.42 * along) * r
    }))
    if (lo <= hi) return { x, y: clamp(first.y, lo, hi), r }
  }
  return first
}

export function Hero() {
  const chip = useRef<Chip>(null), me = useRef<HTMLImageElement>(null), hint = useRef<HTMLParagraphElement>(null)
  const view = useRef<HTMLDivElement>(null), facts = useRef<HTMLDListElement>(null), line = useRef<HTMLParagraphElement>(null), hello = useRef<HTMLParagraphElement>(null), go = useRef<HTMLDivElement>(null)
  const state = useRef({ built: 0, x: 0, y: 0, links: 0, at: { x: 0, y: 0, r: 1 } }), [drawn, setDrawn] = useState(false), { name, ready } = useLetters()
  // with reduced motion nothing but this would draw the scene again in its new place
  useSyncExternalStore(watch, () => `${root.dataset.place} ${root.dataset.photo} ${root.dataset.text}`)

  const canvas = useStage(({ engine, out, canvas, w, h, ratio, t, dt, still }) => {
    const c = (chip.current ??= new Chip()), s = state.current, wide = w / h
    if (!drawn) setDrawn(true)
    s.built = still ? 1 : Math.min(1, s.built + dt / 2.7)
    const box = canvas.getBoundingClientRect(), photo = me.current!, inside = pointer.x >= 0 && pointer.y < box.bottom
    const px = inside ? ((pointer.x - box.left) / box.width) * 2 - 1 : 0, py = inside ? 1 - ((pointer.y - box.top) / box.height) * 2 : 0, k = Math.min(1, dt * 2.4)
    s.x += (px - s.x) * k
    s.y += (py - s.y) * k
    // everything stands on one screen when the wrapper has no box of its own; a phone has one
    const inner = canvas.parentElement!, own = view.current!.offsetHeight > 0, order = place(), chipAt = order.indexOf('c')
    // all of it is worked out for a chip with the words or the photo at its left, and mirrored where it stands the other way round
    const turned = own ? order.indexOf('p') < chipAt : order === 'pct' || chipAt === 0, seen = (part: HTMLElement): Box => {
      const b = laid(part, inner)
      return turned ? { ...b, left: box.width - b.left - b.w } : b
    }
    const person = seen(photo), figures = seen(facts.current!), first = seen(line.current!), say = seen(hello.current!), buttons = seen(go.current!), last = seen(go.current!.lastElementChild as HTMLElement)
    const below = figures.top + figures.h + 8, mid = Math.min(innerHeight, box.height) * 0.58
    let at: Spot, words: Box | null = null
    if (own) {
      // beside the photo, a little behind it, and as large as the room on its other side allows
      const over = person.left + person.w * (wide < 1 ? 0.36 : 0.3), r = Math.min(person.h * 0.56, over / 1.88)
      at = { x: over - r, y: person.top + person.h * (wide > 1 ? 0.49 : 0.56), r }
      if (wide > 1) at = beside(at, over, below, [{ x: first.left + first.w, y: first.top }, { x: turned ? buttons.left + buttons.w : last.left + last.w + 12, y: buttons.top - 4 }])
    } else {
      const most = Math.min(person.h * 0.56, innerHeight * 0.36, (box.height - below) / 1.34)
      words = { left: first.left, top: first.top, w: Math.max(say.w, first.w), h: buttons.top + buttons.h - first.top }
      if (chipAt === 1) at = beside({ x: 0, y: mid, r: most }, person.left + person.w * 0.1, below, [{ x: words.left + words.w, y: words.top }])
      else {
        // at the outer edge of the page
        const edge = box.width - box.width * 0.012, photoBeside = Math.abs(order.indexOf('p') - chipAt) === 1
        if (photoBeside) {
          const from = person.left + person.w * 0.87, r = Math.min(most, (edge - from) / 2)
          at = { x: (from + edge) / 2, y: clamp(mid, below + 0.58 * r, box.height), r }
        } else at = beside({ x: 0, y: mid, r: Math.min(most, edge / 2) }, edge, below, [{ x: words.left + words.w, y: words.top }])
      }
    }
    if (turned) at = { ...at, x: box.width - at.x }
    s.at = at
    photo.style.transform = `translate3d(${(s.x * -9).toFixed(1)}px, 0, 0)`
    if (hint.current) {
      // under the middle of the chip, but never on the buttons
      const half = hint.current.offsetWidth / 2 + 24, row = laid(go.current!, inner), end = laid(go.current!.lastElementChild as HTMLElement, inner), stop = end.left + end.w
      let x = clamp(at.x, half, box.width - half)
      if (x + half > row.left && x - half < stop) x = at.x > (row.left + stop) / 2 ? stop + half : row.left - half
      hint.current.style.left = `${x.toFixed(0)}px`
    }
    const quiet = words && (turned ? [1 - (words.left + words.w) / box.width, 0, 1 - words.left / box.width, 1 - words.top / box.height] : [words.left / box.width, 0, (words.left + words.w) / box.width, 1 - words.top / box.height]) as [number, number, number, number]
    const gone = clamp(-box.top / box.height), far = (SPAN * box.height) / at.r
    const turn = (0.54 + (1 - inOut(s.built)) * 0.5) * (turned ? -1 : 1) + s.x * 0.16 + Math.sin(t * 0.13) * 0.05, high = 0.51 + s.y * -0.07 + gone * 0.5
    const eye: V3 = [Math.sin(turn) * Math.cos(high) * far, Math.sin(high) * far, Math.cos(turn) * Math.cos(high) * far]
    const cam = { eye, at: [0, 0.35, 0] as V3, fov: FOV, shift: [(at.x / box.width) * 2 - 1, 1 - (at.y / box.height) * 2] as [number, number] }
    const look = inside && s.built > 0.9 ? ray(cam, px, py, wide) : null
    const light = smooth(0.72, 1, s.built)
    c.update(dt, t, look, eye, mix(0, 1, smooth(0.16, 0.86, s.built)), light)
    if (still) for (let i = 0; i < 50; i++) c.update(1 / 60, t, null, eye)
    engine.draw(
      c.shot(t, cam, { drawn: smooth(0, 0.5, s.built), wire: 0.5 * (1 - smooth(0.55, 0.95, s.built)), light, run: opening().run, edge: [0, 0, 0, 0.17], quiet: quiet ?? undefined, fringe: 0.0012 + Math.min(0.012, Math.abs(scroll.speed) * 0.0035), dim: 1 - gone * 0.55 }),
      w, h, out, 1,
    )
    if (look) traceLinks(out, c.trace(cam, w, h), ratio)
    if (c.links.length > s.links) sound.play((['beepA', 'beepB', 'beepC'] as const)[Math.floor(Math.random() * 3)], { gain: 0.4, gap: 1.4, pan: px * 0.6 })
    s.links = look ? c.links.length : 0
    sound.level('blocks', c.motion * 0.8 * (1 - gone))
  })

  const strike = (e: MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('a, button')) return
    const box = canvas.current!.getBoundingClientRect(), { x, y, r } = state.current.at
    if (calm() || Math.hypot(e.clientX - box.left - x, (e.clientY - box.top - y) * 1.4) > r * 1.05) return
    sound.play('strike', { gain: 0.9 })
    chip.current?.strike(null)
  }

  return (
    <section id="top" className="hero" data-set={ready || undefined} onClick={strike} style={{ '--caps': name.one.foot / name.one.width, '--drop': name.one.height / name.one.foot } as CSSProperties}>
      <canvas ref={canvas} className="hero__chip" aria-hidden="true" />
      <div className="hero__still" />
      {!drawn && <p className="hero__wait" aria-hidden="true" />}
      <div className="hero__view" ref={view}>
        <Name />
        <div className="hero__role">
          <p>
            <Decode text="// Workflow and AI Automation Specialist" as="role: 'text'," delay={0.3} />
          </p>
          <p>
            <Decode text="// Electronics Engineer" as="also: 'text'," delay={0.42} />
          </p>
          <p>
            <Decode text="// Philippines" as="base: 'text'," delay={0.54} />
          </p>
        </div>
        <dl className="facts" ref={facts}>
          {stats.map((s, i) => (
            <div key={s.label} data-decode>
              <dt>{s.label}</dt>
              <dd>
                <Decode text={s.value} delay={0.4 + i * 0.12} />
              </dd>
            </div>
          ))}
        </dl>
        <div className="hero__room">
          <img ref={me} className="hero__me" src={`${import.meta.env.BASE_URL}profile.webp`} width={900} height={1172} alt="John Wilfredd Curimo" fetchPriority="high" />
        </div>
        <p className="hero__line" ref={line}>
          <Decode text="I build automations that save time and scale businesses." as="return 'text';" delay={0.35} time={0.85} torch />
        </p>
        <div className="hero__go" ref={go}>
          <a className="button button--main corners" href="#contact" {...touch}>
            <Decode text="Get in Touch" as="camelCase()" delay={0.5} />
          </a>
          <a className="button corners" href="#work" {...touch}>
            <Decode text="View all projects" as="camelCase()" delay={0.6} />
          </a>
        </div>
      </div>
      <p className="hero__hello" ref={hello}>
        <Decode
          delay={0.5}
          time={1.5}
          torch
          text={"Hi, I'm a Workflow and AI Automation Specialist and Electronics Engineer. I help businesses eliminate repetitive work by designing reliable, scalable workflows with Make, n8n, Zapier, and GoHighLevel, augmented with Python, API integrations, and AI-\u2060powered logic."}
        />
      </p>
      <p className="hero__hint" ref={hint}>
        <Decode text="Move over the chip, or tap it." delay={2} />
      </p>
    </section>
  )
}

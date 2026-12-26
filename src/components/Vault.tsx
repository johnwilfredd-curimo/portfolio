import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { tidy, type Item } from '../content'
import type { From } from '../lib/open'
import { sound, touch } from '../lib/sound'
import { engine, stageOff, useStage } from '../lib/stage'
import { ink } from '../lib/theme'
import { calm, cover, pointer } from '../lib/ticker'
import { Drift } from '../stage/drift'
import { figures, type Figure, type FigureName } from '../stage/figures'
import { clamp, hash, inOut, mix, project, smooth, type V3 } from '../stage/math'
import { Blocks, camera, hue, type Lamp } from '../stage/shot'
import { Trail } from '../stage/trail'
import { Arrow } from './Arrow'
import { Decode } from './Decode'
import { ModeSwitch, SoundSwitch } from './Switches'

/** seconds: the ice flies to the middle; there it stands alone until it is clicked; then it is entered */
const COME = 0.95
const ENTER = 1.5
const SWAP = 0.75
/** how far the camera stands from the ice, and from where it looks while the ice stands alone */
const FAR = 10.5
const YAW = 0.46
const HIGH = 0.15

const blocks = new Blocks(256)
const ice = new Blocks(4)
const lamps: Lamp[] = []
const drifts = { tall: new Drift(11, 18, [1.75, 1.95, 1.6]), wide: new Drift(23, 18, [2.5, 1.5, 1.7]) }

const bump = (v: number) => Math.sin(clamp(v) * Math.PI) ** 2
const orbit = (yaw: number, high: number, far: number): V3 => [Math.sin(yaw) * Math.cos(high) * far, Math.sin(high) * far, Math.cos(yaw) * Math.cos(high) * far]
/** a reading with a sign and two places, as on an instrument */
const reading = (v: number) => `${v < 0 ? '-' : '+'}${Math.abs(v).toFixed(2).padStart(5, '0')}`

/** A project on its own: it comes out of the row in a block of ice. A click enters the ice and the project is explained. */
export function Vault({ item, from, onStep, onClose }: { item: Item; from?: From; onStep: (by: 1 | -1) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null), label = useRef<HTMLDivElement>(null), readout = useRef<HTMLParagraphElement>(null), call = useRef<HTMLButtonElement>(null)
  const [phase, setPhase] = useState<'alone' | 'open'>(() => (from && !calm() ? 'alone' : 'open'))
  // t: since it left the row; into: since it was entered; warm: how much the ice was rubbed
  const state = useRef({ t: 0, into: phase === 'open' ? ENTER : 0, go: phase === 'open', swap: 1, by: 1, figure: item.figure as FigureName, next: item.figure as FigureName, x: 0, y: 0, open: phase === 'open', yaw: 0, warm: 0, read: 0, placed: '', beep: 0 })
  const net = useRef<Trail>(null)

  // the Back button takes the project away without closing it first; closing gives the focus back to the card
  useLayoutEffect(() => {
    const el = dialog.current!
    return () => el.close()
  }, [])

  useEffect(() => {
    const el = dialog.current!
    if (!el.open) el.showModal()
    // the browser would choose the first button, which is the sound; Enter should enter the ice
    call.current?.focus({ preventScroll: true })
    cover.on = true
    if (!state.current.open) sound.play('click', { gain: 0.75 })
    // without 3D there is nothing to wait for
    void engine().then(() => stageOff() && setPhase('open'))
    return () => {
      cover.on = false
      sound.level('glass', 0)
      sound.level('dust', 0)
    }
  }, [])

  useEffect(() => {
    const s = state.current
    if (s.next === item.figure) return
    s.next = item.figure
    if (calm()) s.figure = item.figure
    else s.swap = 0
    dialog.current?.querySelector('.vault__body')?.scrollTo(0, 0)
  }, [item])

  const enter = useCallback(() => {
    const s = state.current
    if (s.go) return
    s.go = true
    dialog.current!.dataset.entered = ''
    if (stageOff()) return setPhase('open')
    sound.play('click', { gain: 0.9, gap: 0.2 })
    sound.play('enter', { gain: 0.95, late: Math.max(0.22, COME - s.t) })
  }, [])

  // the words take the focus, so that the arrow keys and the page keys work at once
  useEffect(() => {
    if (phase === 'open') dialog.current?.querySelector<HTMLElement>('.vault__body')?.focus({ preventScroll: true })
  }, [phase, item])

  const leave = useCallback(() => {
    const el = dialog.current
    if (!el || el.dataset.leaving !== undefined) return
    el.dataset.leaving = ''
    sound.play('leave', { gain: 0.7 })
    setTimeout(
      () => {
        cover.on = false
        el.close()
        onClose()
      },
      calm() ? 0 : 420,
    )
  }, [onClose])

  const step = useCallback(
    (by: 1 | -1) => {
      state.current.by = by
      sound.play('enter', { gain: 0.35, rate: 1.7, gap: 0.3 })
      onStep(by)
    },
    [onStep],
  )

  const canvas = useStage(
    ({ engine, out, w, h, ratio, t, dt, still }) => {
      const s = state.current, trail = (net.current ??= new Trail())
      s.t = still ? 99 : s.t + dt
      if (still) s.into = ENTER
      else if (s.go && s.t >= COME) s.into += dt
      if (s.swap < 1) {
        s.swap = Math.min(1, s.swap + dt / SWAP)
        if (s.swap > 0.45) s.figure = s.next
      }
      const figure: Figure = figures[s.figure], wide = !!figure.wide, aspect = w / h, tight = aspect < 1.05, own = hue(figure.tone)
      const come = inOut(clamp(s.t / COME)), into = clamp(s.into / ENTER), push = bump(into), shake = s.swap < 1 ? bump(s.swap) : 0
      if (into > 0.6 && !s.open) {
        s.open = true
        setPhase('open')
        sound.play('text', { gain: 0.7, late: 0.25 })
      }

      const near = pointer.x >= 0 && !still, k = Math.min(1, dt * 3.2), px = (pointer.x / innerWidth) * 2 - 1, py = 1 - (pointer.y / innerHeight) * 2
      s.x += ((near ? px : 0) - s.x) * k
      s.y += ((near ? py : 0) - s.y) * k

      // how much of the view the ice, and later the figure, may fill
      const halfW = wide ? 1.8 : 1.14, halfH = wide ? 1.12 : 1.72, deep = wide ? 0.95 : 0.85
      const lens = (share: number, fit: number) => Math.max(halfH / (FAR * share), (halfW * 1.16) / (FAR * fit * aspect))
      const start = from ? { lens: halfH / (FAR * (from.h / innerHeight)), x: (from.x / innerWidth) * 2 - 1, y: 1 - (from.y / innerHeight) * 2 } : { lens: lens(0.5, 0.6), x: 0, y: 0 }
      const alone = { lens: tight ? lens(0.5, 0.74) : lens(0.6, 0.5), x: 0, y: tight ? 0.08 : -0.02 }
      const open = tight ? { lens: lens(0.4, 0.84), x: 0, y: 0.54 } : { lens: lens(wide ? 0.62 : 0.84, 0.54), x: 0.47, y: 0.02 }
      const settle = inOut((into - 0.42) / 0.58)
      const blend = (a: number, b: number, c: number) => mix(mix(a, b, come), c, settle)
      const angle = blend((from?.yaw ?? 0) * -0.8, YAW + Math.sin(t * 0.5) * 0.1 + s.x * 0.45, 0.3 + Math.sin(t * 0.24) * 0.16 + s.x * 0.34) + shake * 0.5 * s.by
      const high = blend(0.02, HIGH - s.y * 0.14, 0.13 - s.y * 0.08), dolly = FAR * (1 - 0.46 * bump(into * 0.98))
      const zoom = Math.exp(blend(Math.log(start.lens), Math.log(alone.lens), Math.log(open.lens)))
      const shift: [number, number] = [blend(start.x, alone.x, open.x) - shake * 0.12 * s.by, blend(start.y, alone.y, open.y)]
      const cam = { eye: orbit(angle, high, dolly), at: [0, 0, 0] as V3, fov: (Math.atan(zoom) * 360) / Math.PI, shift }

      // where the pointer is on the ice, or later on the figure
      const size = halfH / (zoom * dolly), ux = (px - shift[0]) * (aspect / size), uy = (py - shift[1]) / size
      const quiet = push > 0.02 || shake > 0 || come < 1
      trail.update(dt, px * (aspect / size), py / size, near && !pointer.touch && !quiet && Math.abs(ux) < (halfW / halfH) * 1.3 + 0.1 && Math.abs(uy) < 1.15)

      // the scene waits at its best moment while the ice is on its way
      const scene = still ? figure.loop * 0.62 : t % figure.loop
      blocks.clear()
      lamps.length = 0
      figure.draw(scene, blocks, lamps)
      const melt = smooth(0.12, 0.56, into), grow = 1 + 1.7 * smooth(0, 0.6, into)
      ice.clear().add([0, 0, 0], [halfW * grow, halfH * grow, deep * grow], { r: 0.12, tone: 0.5 })
      const under = mix(wide ? -1.2 : -1.78, wide ? -0.93 : -1.47, melt)
      engine.draw(
        {
          camera: cam,
          moving: blocks,
          lamps,
          ice: melt < 1 ? { blocks: ice, frost: 1 - melt, hue: own } : undefined,
          rub: { trail, size },
          floor: { y: under, foot: [0, 0, mix(1.1, 0.7, melt), mix(0.8, 0.4, melt)], spill: 0.5 * come, dots: 0.03 * come, reach: 8.5, mirror: smooth(0.5, 1, into), hue: own },
          fade: [30, 40],
          sun: 2.7,
          key: [-0.75, 0.75, -0.02],
          keyPower: 2,
          fill: 0.09,
          bump: 0.3,
          glow: 0.13,
          fringe: 0.0012 + push * 0.03 + shake * 0.02,
          smear: push * 0.9 + shake,
          dim: 1 - push * 0.62 - shake * 0.55,
          time: t,
        },
        w, h, out, 1,
      )

      // dust in the dark, drifting past
      const dust = smooth(0.35, 0.9, into)
      if (dust > 0) {
        out.fillStyle = ink()
        for (let i = 0; i < 70; i++) {
          const depth = 0.3 + hash(i * 3) * 0.7, x = (((hash(i) + t * 0.006 * depth - s.x * 0.03 * depth) % 1) + 1) % 1, y = (((hash(i * 7) - t * 0.011 * depth + s.y * 0.02 * depth) % 1) + 1) % 1
          out.globalAlpha = dust * (0.1 + 0.4 * hash(i * 11)) * depth * (0.6 + 0.4 * Math.sin(t * 1.3 + i))
          out.beginPath()
          out.arc(x * w, y * h, (0.7 + hash(i * 13) * 1.3) * depth * ratio, 0, 7)
          out.fill()
        }
        out.globalAlpha = 1
      }
      // the lines fade where the words begin
      const free = (x: number, y: number) => mix(1, tight ? 1 - smooth(0.42, 0.5, y / h) : smooth(0.5, 0.6, x / w), settle)
      drifts[wide ? 'wide' : 'tall'].draw(out, camera(cam, aspect), w, h, ratio, t, smooth(COME * 0.7, COME + 1.1, s.t) * (1 - push) * (1 - shake), 1, free)

      if (into < 0.3) labels(s, { w, h, ratio, aspect, wide, tight, halfW, halfH, deep, zoom: alone.lens, shift: [alone.x, alone.y] }, into)

      // sound: ice that is rubbed or turns, blocks that land
      const turned = Math.abs(angle - s.yaw) / Math.max(dt, 0.001)
      s.yaw = angle
      sound.level('glass', quiet ? 0 : Math.max(trail.energy, into < 0.3 ? clamp(turned * 0.4 - 0.06) * 0.5 : 0))
      sound.level('dust', dust * 0.25)
      if (s.beep < 2 && !s.open && s.t > COME * 0.9 + s.beep * 0.42) sound.play(s.beep++ ? 'beepB' : 'beepA', { gain: 0.55 })
      const was = (t - dt) % figure.loop
      if (!still && dust > 0.9) for (const at of figure.beats) if (was < at && scene >= at) sound.play('land', { gain: 0.3, rate: 0.85 + hash(at) * 0.4, pan: tight ? 0 : 0.35 })

      s.warm = (s.warm + trail.energy * dt * 1.5) * Math.exp(-dt * 0.22)
      if (readout.current && t - s.read > 0.13) {
        s.read = t
        const [now, more] = readout.current.querySelectorAll('span')
        now.textContent = reading(s.warm - 4.2 + Math.sin(t * 0.6) * 0.05)
        more.textContent = reading(s.warm + 0.3 + Math.sin(t * 0.6) * 0.05)
      }

      type Room = { w: number; h: number; ratio: number; aspect: number; wide: boolean; tight: boolean; halfW: number; halfH: number; deep: number; zoom: number; shift: [number, number] }
      /** the labels stand around the ice; thin lines run from them into it */
      function labels(s: typeof state.current, r: Room, into: number) {
        const key = `${r.w} ${r.h} ${r.wide}`
        if (s.placed !== key) {
          s.placed = key
          const m = camera({ eye: orbit(YAW, HIGH, FAR), at: [0, 0, 0], fov: (Math.atan(r.zoom) * 360) / Math.PI, shift: r.shift }, r.aspect)
          const all = [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c) => project(m, [a * r.halfW, b * r.halfH, c * r.deep], r.w / r.ratio, r.h / r.ratio))))
          const xs = all.map((p) => p.x), ys = all.map((p) => p.y)
          for (const [name, v] of Object.entries({ l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) })) dialog.current!.style.setProperty(`--${name}`, `${v.toFixed(0)}px`)
          dialog.current!.dataset.placed = ''
        }
        const there = smooth(COME * 0.75, COME + 0.35, s.t), alpha = 1 - smooth(0, 0.12, into)
        if (there <= 0 || alpha <= 0 || !label.current || !call.current) return
        const name = label.current.getBoundingClientRect(), ask = call.current.getBoundingClientRect(), edge = parseFloat(dialog.current!.style.getPropertyValue('--l'))
        out.globalAlpha = alpha
        out.strokeStyle = ink()
        out.lineWidth = Math.max(1, r.ratio)
        out.beginPath()
        const line = (points: [number, number][]) => {
          // drawn from its start to its end
          let left = there * points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0)
          out.moveTo(points[0][0] * r.ratio, points[0][1] * r.ratio)
          for (let i = 1; i < points.length && left > 0; i++) {
            const [a, b] = [points[i - 1], points[i]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(1, left / long)
            out.lineTo(mix(a[0], b[0], k) * r.ratio, mix(a[1], b[1], k) * r.ratio)
            left -= long
          }
        }
        const y = name.bottom + 9.5, turn = Math.max(name.left + 74, edge + 6), low = ask.bottom + 0.5
        line([[name.left, y], [turn, y], [turn + 58, y + 58]])
        line([[ask.right, low], [ask.left, low]])
        out.stroke()
        out.globalAlpha = 1
      }
    },
    { over: true },
  )

  const tone = figures[item.figure].tone
  const ghost = `${item.code}  ${item.name.toUpperCase()}  `
  return (
    <dialog
      ref={dialog}
      className="vault"
      aria-label={item.name}
      data-phase={phase}
      style={{ '--tone': tone } as CSSProperties}
      onCancel={(e) => {
        e.preventDefault()
        leave()
      }}
      onKeyDown={(e) => {
        if (phase !== 'open') return
        if (e.key === 'ArrowRight') step(1)
        if (e.key === 'ArrowLeft') step(-1)
      }}
      onClick={(e) => phase === 'alone' && !(e.target as HTMLElement).closest('.vault__bar') && enter()}
    >
      <div className="vault__mist" aria-hidden="true" />
      <div className="vault__ghost" aria-hidden="true">
        <span>{ghost.repeat(3)}</span>
        <span>{ghost.repeat(3)}</span>
        <span>{ghost.repeat(3)}</span>
      </div>
      <canvas ref={canvas} className="vault__stage" aria-hidden="true" />

      {phase === 'alone' && (
        <div className="vault__signs">
          <div className="vault__label" ref={label}>
            <p>
              <Decode text={item.code} delay={COME * 0.85} time={0.4} />
            </p>
            <p>
              <Decode text={item.name.toUpperCase()} delay={COME * 0.95} time={0.45} />
            </p>
          </div>
          <p className="vault__temp" ref={readout} aria-hidden="true">
            TEMP <span>-04.20</span>
            <br />
            <span>+00.30</span>
          </p>
          <button type="button" className="vault__enter" ref={call} onClick={enter}>
            <Decode text={item.tag.split(' · ')[0].toUpperCase()} delay={COME + 0.15} time={0.3} />
            <br />
            <Decode text={matchMedia('(pointer: coarse)').matches ? 'TAP TO EXPLORE' : 'CLICK TO EXPLORE'} as="camelCase()" delay={COME + 0.25} time={0.35} />
          </button>
        </div>
      )}

      {phase === 'open' && (
        <div className="vault__body" key={item.slug} tabIndex={-1}>
          <Details item={item} />
        </div>
      )}
      {phase === 'open' && (
        <nav className="vault__steps" aria-label="Other projects">
          <button type="button" onClick={() => step(-1)} {...touch}>
            <Arrow back />
            <Decode text="Previous" as="camelCase()" />
          </button>
          <button type="button" onClick={() => step(1)} {...touch}>
            <Decode text="Next" as="camelCase()" />
            <Arrow />
          </button>
        </nav>
      )}

      <div className="vault__bar">
        <SoundSwitch />
        <ModeSwitch />
        <button type="button" className="vault__close corners" onClick={leave} {...touch}>
          <Decode text="Close" as="camelCase()" />
        </button>
      </div>
    </dialog>
  )
}

function Details({ item }: { item: Item }) {
  const { run, links, img } = item
  return (
    <article className="vault__text">
      <h2 className="vault__title">
        <span aria-hidden="true" className="title__mark">
          //////
        </span>
        <Decode text={item.name} as="const CONSTANT_CASE = {" time={0.5} />
      </h2>
      <p className="vault__stack">
        <Decode text={tidy(item.group === 'ml' ? item.tag : item.stack.join(' · '))} delay={0.15} time={0.4} torch />
      </p>
      {item.group === 'work' ? (
        item.summary.map((p) => (
          <p key={p}>
            <Decode text={tidy(p)} delay={0.25} torch />
          </p>
        ))
      ) : (
        <ul className="vault__points">
          {item.summary.map((p, i) => (
            <li key={p}>
              <Decode text={tidy(p)} delay={0.25 + i * 0.2} time={0.7} torch />
            </li>
          ))}
        </ul>
      )}
      {run && <Run stops={run} />}
      {item.tryThis && (
        <p className="vault__try">
          <strong>Try this:</strong>
          <Decode text={tidy(item.tryThis)} delay={0.9} torch />
        </p>
      )}
      {item.group === 'ml' && (
        <p className="vault__stack">
          <Decode text={tidy(item.stack.join(' · '))} delay={1} torch />
        </p>
      )}
      {links.length > 0 && (
        <ul className="vault__links">
          {links.map((l, i) => (
            <li key={l.href}>
              <a href={l.href} target="_blank" rel="noreferrer" {...touch}>
                <span aria-hidden="true">/// </span>
                <Decode text={l.label} as="camelCase()" delay={1.1 + i * 0.08} />
                <span className="sr-only"> of {item.name}, opens in a new tab</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <figure className="vault__shot">
        <a href={img.src} target="_blank" rel="noreferrer" className="corners" aria-label={`Screenshot of ${item.name}, full size in a new tab`}>
          <img src={img.src} width={img.width} height={img.height} alt={item.alt} />
        </a>
      </figure>
    </article>
  )
}

/** What one run passes through: a light travels from stop to stop. */
function Run({ stops }: { stops: string[] }) {
  const [at, setAt] = useState(calm() ? stops.length : -1)
  useEffect(() => {
    if (calm()) return
    let n = -1
    const beat = setInterval(() => {
      n++
      // a short rest before the light starts again
      const place = n % (stops.length + 3)
      setAt(place)
      if (n < stops.length) sound.play((['beepA', 'beepB', 'beepC'] as const)[n % 3], { gain: 0.3, gap: 0.2 })
    }, 620)
    return () => clearInterval(beat)
  }, [stops])
  return (
    <ol className="run" aria-label="What one run passes through">
      {stops.map((s, i) => (
        <li key={s} data-state={i === at ? 'now' : i < at ? 'past' : undefined} style={{ '--i': i } as CSSProperties}>
          {s}
        </li>
      ))}
    </ol>
  )
}

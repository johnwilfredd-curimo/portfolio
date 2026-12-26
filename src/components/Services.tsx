import { useRef, useState, type CSSProperties } from 'react'
import { services } from '../content'
import { sound, touch } from '../lib/sound'
import { useStage } from '../lib/stage'
import { ink, tint } from '../lib/theme'
import { pointer } from '../lib/ticker'
import { camera } from '../stage/shot'
import { clamp, hash, project, smooth, type V3 } from '../stage/math'
import { Ring, tones } from '../stage/ring'
import { Decode, Title } from './Decode'

/** the services read left to right, the ring's quarters go round; it works both ways */
const QUARTER = [0, 1, 3, 2]
/** seconds for the light to go round once */
const ROUND = 10.4

export function Services() {
  const ring = useRef<Ring>(null), list = useRef<HTMLUListElement>(null), [pick, setPick] = useState(-1), state = useRef({ x: 0, y: 0, last: -1, joined: 0 })

  const canvas = useStage(({ engine, out, canvas, w, h, ratio, t, dt, still }) => {
    const r = (ring.current ??= new Ring()), s = state.current, box = canvas.getBoundingClientRect(), tight = innerWidth < 900, aspect = w / h
    // the pieces find each other while the section scrolls into the middle of the screen
    const come = clamp((innerHeight * 1.02 - box.top) / (innerHeight * (tight ? 0.62 : 0.86)))
    s.joined = still ? 1 : s.joined + (come - s.joined) * Math.min(1, dt * 7)
    const joined = s.joined > 0.996 ? 1 : s.joined, items = [...(list.current?.children ?? [])]
    let now = pick, run = -1
    if (tight) {
      // on a phone the service nearest the middle of the screen has the light
      const away = items.map((el) => Math.abs((el.getBoundingClientRect().top + el.getBoundingClientRect().bottom) / 2 - innerHeight * 0.62))
      now = away.indexOf(Math.min(...away))
    } else if (now < 0 && joined === 1 && !still) {
      run = (t / ROUND) % 1
      now = QUARTER[Math.floor(run * 4)]
    }
    if (now !== s.last && joined === 1) {
      if (s.last >= 0 || pick >= 0) sound.play('land', { gain: pick >= 0 ? 0.45 : 0.2, rate: 0.8 + now * 0.12, pan: now % 2 ? 0.4 : -0.4 })
      s.last = now
    }
    const inside = pointer.x >= 0 && pointer.y > box.top && pointer.y < box.bottom, k = Math.min(1, dt * 2.5)
    s.x += ((inside ? ((pointer.x - box.left) / box.width) * 2 - 1 : 0) - s.x) * k
    s.y += ((inside ? 1 - ((pointer.y - box.top) / box.height) * 2 : 0) - s.y) * k
    r.update(still ? 0.5 : dt, t, joined, now < 0 ? -1 : QUARTER[now], run)
    if (still) for (let i = 0; i < 12; i++) r.update(0.1, t, 1, now < 0 ? -1 : QUARTER[now], -1)

    const far = 9.4, fill = tight ? 0.86 : 0.7, tan = Math.max(2.45 / (far * fill), 2.45 / (far * (tight ? 0.86 : 0.4) * aspect))
    const turn = 0.1 + s.x * 0.3 + Math.sin(t * 0.21) * 0.06 + (1 - joined) * 0.35, up = 0.05 - s.y * 0.22
    const cam = { eye: [Math.sin(turn) * Math.cos(up) * far, Math.sin(up) * far, Math.cos(turn) * Math.cos(up) * far] as V3, at: [0, 0, 0] as V3, fov: (Math.atan(tan) * 360) / Math.PI }
    engine.draw({ camera: cam, moving: r.blocks, lamps: r.lamps, floor: null, sun: 3.8, key: [-0.7, 0.8, -0.1], keyPower: 1.6, fill: 0.06, bump: 0.6, glow: 0.15, fringe: 0.0012 + (1 - joined) * 0.004, time: t }, w, h, out, 1)

    const m = camera(cam, aspect), at = (p: V3) => project(m, p, w, h), whole = smooth(0.9, 1, joined), colour = tones.map(tint)
    out.strokeStyle = out.fillStyle = ink()
    out.font = `500 ${11 * ratio}px "IBM Plex Mono", monospace`
    out.lineWidth = Math.max(1, ratio * 0.8)
    // a thin net inside the ring: every point can reach every other, and has the colour of the quarter it is in
    if (whole > 0) {
      const net = Array.from({ length: 15 }, (_, i) => {
        const a = i * 2.39996 + t * 0.05, d = 1.62 * Math.sqrt((i + 0.4) / 15)
        const x = Math.cos(a) * d + Math.sin(t * 0.6 + i) * 0.05, y = Math.sin(a) * d + Math.cos(t * 0.5 + i * 2) * 0.05
        return { ...at([x, y, (hash(i) - 0.5) * 0.7]), own: y > 0 ? (x < 0 ? 0 : 1) : x < 0 ? 3 : 2 }
      })
      for (let i = 0; i < net.length; i++) {
        out.strokeStyle = out.fillStyle = colour[net[i].own]
        const warm = now >= 0 && QUARTER[now] === net[i].own ? 1 : 0.62
        for (let j = i + 1; j < net.length; j++) {
          const d = Math.hypot(net[i].x - net[j].x, net[i].y - net[j].y) / (box.height * ratio * fill)
          if (d > 0.24) continue
          out.globalAlpha = whole * 0.85 * warm * (1 - d / 0.24)
          out.beginPath()
          out.moveTo(net[i].x, net[i].y)
          out.lineTo(net[j].x, net[j].y)
          out.stroke()
        }
        out.globalAlpha = whole * warm
        out.fillRect(net[i].x - 1.5 * ratio, net[i].y - 1.5 * ratio, 3 * ratio, 3 * ratio)
      }
    }
    // from each quarter to its service
    if (!tight && whole > 0) {
      items.forEach((el, i) => {
        const b = el.getBoundingClientRect(), a = Math.PI - ((QUARTER[i] + 0.5) / 4) * Math.PI * 2, left = i % 2 === 0, from = at([Math.cos(a) * 2.36, Math.sin(a) * 2.36, 0])
        const to = { x: ((left ? b.right + 16 : b.left - 16) - box.left) * ratio, y: (b.top + 15 - box.top) * ratio }, bend = { x: from.x + (to.x - from.x) * 0.45, y: to.y }
        out.strokeStyle = out.fillStyle = i === now ? colour[QUARTER[i]] : ink()
        out.globalAlpha = whole * (i === now ? 1 : 0.32)
        out.beginPath()
        out.moveTo(from.x, from.y)
        out.lineTo(bend.x, bend.y)
        out.lineTo(to.x, to.y)
        out.stroke()
        out.fillRect(from.x - 5 * ratio, from.y - ratio / 2, 10 * ratio, ratio)
        out.fillRect(from.x - ratio / 2, from.y - 5 * ratio, ratio, 10 * ratio)
        out.fillRect(to.x - 2 * ratio, to.y - 2 * ratio, 4 * ratio, 4 * ratio)
      })
    }
    out.globalAlpha = 1
    sound.level('blocks', r.motion * 0.7)
    sound.level('rings', whole * 0.35)
  })

  return (
    <section id="services" className="services">
      <canvas ref={canvas} className="services__ring" aria-hidden="true" />
      <div className="head">
        <Title as="function camelCase() {">Services</Title>
      </div>
      <ul className="services__list" ref={list} onPointerLeave={() => setPick(-1)}>
        {services.map((s, i) => (
          <li key={s.title} data-decode style={{ '--hue': tones[QUARTER[i]] } as CSSProperties} onPointerEnter={(e) => e.pointerType === 'mouse' && setPick(i)}>
            <h3>
              <Decode text={s.title} as="camelCase()" delay={0.2 + i * 0.1} />
            </h3>
            <p>
              <Decode text={s.desc} delay={0.3 + i * 0.1} torch />
            </p>
            {i === 3 && (
              <a href="#tools" {...touch}>
                <span aria-hidden="true">/// </span>
                <Decode text="And more" as="...camelCase" />
                <span className="sr-only">: the tools behind these services</span>
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

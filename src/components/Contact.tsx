import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { BOOKING_URL, EMAIL, LINKEDIN_URL, UPWORK_URL, words } from '../content'
import { sound, touch } from '../lib/sound'
import { ray, stageOff, useStage } from '../lib/stage'
import { pointer } from '../lib/ticker'
import { add, clamp, cross, dot, mix, sub, unit, type V3 } from '../stage/math'
import { colours, Podium } from '../stage/podium'
import type { Grains } from '../stage/shot'
import { Arrow } from './Arrow'
import { Decode } from './Decode'

const ways = [
  { label: 'Email', href: `mailto:${EMAIL}` },
  { label: 'LinkedIn', href: LINKEDIN_URL },
  { label: 'Upwork', href: UPWORK_URL },
]
const FIGURE: V3 = [0, 0.16, 0]
const FAR = 11
const scene = () => new Podium(innerWidth < 900 ? 18000 : 48000)

/** The last scene: a figure of fine grains turns over a lit platform. The pointer stirs it like water, and it bursts into the next way to get in touch. */
export function Contact() {
  const podium = useRef<Podium>(null), grains = useRef<Grains>(null), [at, setAt] = useState(0), [by, setBy] = useState(0)
  const state = useRef({ at: 0, turn: -0.5, burst: 0, x: 0, y: 0, hand: [0, 99, 0] as V3, go: [0, 0, 0] as V3, held: false, begun: false, rush: 0 })

  // working out where every grain belongs takes a moment, so it is done bit by bit while the page is at rest
  useEffect(() => {
    let timer = setTimeout(function next() {
      if (!stageOff() && (podium.current ??= scene()).prepare()) timer = setTimeout(next, 40)
    }, 3500)
    return () => clearTimeout(timer)
  }, [])

  const canvas = useStage(({ engine, out, canvas, w, h, t, dt, still }) => {
    const p = (podium.current ??= scene())
    p.prepare(true)
    const g = (grains.current ??= engine.grains(p.goals)), s = state.current, box = canvas.getBoundingClientRect(), aspect = w / h
    const wide = innerWidth >= 900, px = ((pointer.x - box.left) / box.width) * 2 - 1, py = 1 - ((pointer.y - box.top) / box.height) * 2, near = !still && pointer.x >= 0 && Math.abs(px) < 1 && Math.abs(py) < 1
    if (s.at !== at) {
      s.at = at
      s.burst = 1
    }
    // the first time it is seen, it comes together out of the dark
    if (!s.begun && innerHeight - box.top > box.height * 0.45) {
      s.begun = true
      s.burst = still ? 0 : 1.2
    }
    // slower while it faces us, faster while it is seen from its side
    s.turn = still ? 0.42 : s.burst ? -0.75 : s.turn + dt * 0.78 * (1 - 0.6 * Math.cos(s.turn * 2))
    const k = Math.min(1, dt * 2.6)
    s.x += ((near ? px : 0) - s.x) * k
    s.y += ((near ? py : 0) - s.y) * k
    const yaw = s.x * 0.44 + Math.sin(t * 0.23) * 0.2, high = -0.055 - s.y * 0.15 + Math.sin(t * 0.17) * 0.025
    const eye: V3 = [Math.sin(yaw) * Math.cos(high) * FAR, 0.35 + Math.sin(high) * FAR, Math.cos(yaw) * Math.cos(high) * FAR], aim: V3 = [0, 0.35, 0]
    const tan = Math.max(Math.tan((31 * Math.PI) / 360), 2.75 / (FAR * aspect))
    const cam = { eye, at: aim, fov: (Math.atan(tan) * 360) / Math.PI, shift: [wide ? 0.26 : 0, 0] as [number, number] }

    // the hand moves in the plane that passes through the figure
    let go: V3 = [0, 0, 0]
    if (near) {
      const { dir } = ray(cam, px, py, aspect), ahead = unit(sub(aim, eye)), hit = add(eye, dir, dot(sub(FIGURE, eye), ahead) / dot(dir, ahead))
      if (s.held) go = sub(hit, s.hand).map((v) => clamp(v / Math.max(dt, 0.004), -9, 9)) as V3
      s.hand = hit
    }
    s.held = near
    s.go = s.go.map((v, i) => mix(v, go[i], Math.min(1, dt * 18))) as V3
    const speed = Math.hypot(...s.go)
    if (s.burst) sound.play('burst', { gain: s.at === at && s.rush ? 0.9 : 0.6, gap: 0.12 })
    s.rush = Math.max(s.rush * Math.exp(-dt * 1.6), s.burst, clamp(speed * 0.14))
    const move = (step: number) =>
      engine.stir(g, { goal: at, step, time: t, turn: s.turn, pull: 26, burst: s.burst, at: FIGURE, hand: s.hand, go: s.go, on: near ? 1 : 0 })
    if (still) {
      move(0)
      move(0)
    } else move(Math.min(dt, 0.034))
    s.burst = 0

    engine.draw(
      {
        camera: cam,
        fixed: [p.blocks],
        flat: [p.ring],
        grains: { on: g, size: wide ? 0.0195 : 0.027, turn: s.turn, hue: colours[at] },
        wall: { words: "LET'S AUTOMATE SOMETHING MEANINGFUL TOGETHER    ", radius: 13, low: -3.4, high: 7.6, turn: t * 0.006, alpha: 0.24 },
        lamps: p.lamps,
        floor: { y: -2.6, foot: [0, 0, 4.2, 4.2], spill: 0.5, dots: 0, reach: 12, mirror: 1 },
        sun: 5,
        key: unit(add(cross([0, 1, 0], unit(sub(aim, eye))), [0, 1.6, 0.3])),
        keyPower: 1.3,
        fill: 0.08,
        edge: [0, 0, 0.1, 0.1],
        bump: 0.6,
        glow: 0.12,
        fringe: 0.0007 + s.rush * 0.002,
        pulse: 1,
        time: t,
      },
      w, h, out, 0,
    )
    sound.level('dust', clamp(0.18 + s.rush * 0.8))
    sound.level('rings', 0.5)
  })

  const go = (step: number) => {
    setBy(step)
    setAt((at + step + ways.length) % ways.length)
    sound.play('press', { gain: 0.6 })
    sound.play('text', { gain: 0.6, late: 0.2 })
  }
  const now = ways[at], out = now.href.startsWith('http')

  return (
    <>
      <section id="contact" className="contact">
        <canvas ref={canvas} className="contact__stage" aria-hidden="true" />
        <div className="contact__words">
          <h2>
            <Decode text={words.contact} as='"text";' time={0.9} heard />
          </h2>
          <p>
            <Decode text={words.offer} delay={0.3} torch />
          </p>
          {BOOKING_URL ? (
            <a className="button button--main corners" href={BOOKING_URL} target="_blank" rel="noreferrer" {...touch}>
              <Decode text={words.book} as="camelCase()" delay={0.5} />
              <span className="sr-only">, opens in a new tab</span>
            </a>
          ) : (
            <a className="button button--main corners" href={`mailto:${EMAIL}`} {...touch}>
              <Decode text="Get in Touch" as="camelCase()" delay={0.5} />
            </a>
          )}
        </div>
        <div className="ways" role="group" aria-label="Ways to get in touch">
          <button type="button" aria-label="Previous way to get in touch" onClick={() => go(-1)} {...touch}>
            <Arrow back />
          </button>
          <div className="ways__names">
            <div className="ways__strip" key={at} style={{ '--by': by } as CSSProperties}>
              <span aria-hidden="true">{ways[(at + ways.length - 1) % ways.length].label}</span>
              <a href={now.href} className="corners" {...(out ? { target: '_blank', rel: 'noreferrer' } : {})} {...touch}>
                <Decode text={now.label} as="camelCase()" time={0.4} />
                {out && <span className="sr-only">, opens in a new tab</span>}
              </a>
              <span aria-hidden="true">{ways[(at + 1) % ways.length].label}</span>
            </div>
          </div>
          <button type="button" aria-label="Next way to get in touch" onClick={() => go(1)} {...touch}>
            <Arrow />
          </button>
        </div>
      </section>
      <footer className="foot">
        <div>
          <p className="foot__name">{words.name}</p>
          <p>
            {words.role} & {words.also}
          </p>
          <p>{words.place}</p>
        </div>
        <div>
          <h2>Let's Connect</h2>
          <ul>
            <li>
              <a href={`mailto:${EMAIL}`} {...touch}>
                <Decode text={EMAIL} as="'text'," />
              </a>
            </li>
            <li>
              <a href={LINKEDIN_URL} target="_blank" rel="noreferrer" {...touch}>
                <Decode text="LinkedIn" as="'text'," />
                <span className="sr-only">, opens in a new tab</span>
              </a>
            </li>
            <li>
              <a href={UPWORK_URL} target="_blank" rel="noreferrer" {...touch}>
                <Decode text="Upwork Profile" as="'text'," />
                <span className="sr-only">, opens in a new tab</span>
              </a>
            </li>
          </ul>
        </div>
        <p className="foot__end">
          © {new Date().getFullYear()} {words.name}
          <a href="#top" {...touch}>
            <Decode text="Back to top" as="camelCase()" />
          </a>
        </p>
      </footer>
    </>
  )
}

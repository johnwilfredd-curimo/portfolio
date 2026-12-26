import { useRef, useState } from 'react'
import { steps } from '../content'
import { sound } from '../lib/sound'
import { useStage } from '../lib/stage'
import { ink } from '../lib/theme'
import { hue } from '../stage/air'
import { Chip } from '../stage/chip'
import { traceLinks } from '../stage/links'
import { clamp, hash, smooth, sub, unit, type V3 } from '../stage/math'
import { Decode, Title } from './Decode'

/** Five steps, and a chip that goes through them: points, a plan, blocks, a test, the light switched on. */
export function Process() {
  const root = useRef<HTMLElement>(null), list = useRef<HTMLOListElement>(null), chip = useRef<Chip>(null), run = useRef<V3>(null), state = useRef({ p: 0, step: -1, links: 0 }), [active, setActive] = useState(steps.length), [pick, setPick] = useState(-1)

  const canvas = useStage(({ engine, out, w, h, ratio, t, dt, still }) => {
    const c = (chip.current ??= new Chip()), s = state.current, box = root.current!.getBoundingClientRect()
    const tight = innerWidth < 900, pinned = !tight && innerHeight >= 600, rows = list.current!.getBoundingClientRect()
    // on a phone the steps pass under the chip; on a wide screen the whole section stays while it is scrolled
    const scrolled = (pinned ? clamp((innerHeight * 0.62 - box.top) / Math.max(box.height - innerHeight * 0.52, 1)) : clamp((innerHeight * 0.68 - rows.top) / rows.height)) * steps.length
    const goal = still ? steps.length : pick >= 0 ? pick + 0.94 : scrolled
    s.p = still ? goal : s.p + (goal - s.p) * Math.min(1, dt * 3.4)
    const { p } = s, step = Math.min(steps.length - 1, Math.floor(p + 0.04))
    if (step !== s.step) {
      if (s.step >= 0 && step > s.step) {
        if (step === 4) {
          c.strike(null)
          sound.play('strike', { gain: 0.5 })
        } else sound.play(step === 3 ? 'beepC' : 'land', { gain: 0.5 })
      }
      s.step = step
      setActive(still ? steps.length : step)
    }
    const aspect = w / h, turn = 0.62 + Math.sin(t * 0.17) * 0.12 + p * 0.09, high = 0.62, far = Math.max(15.6, 5 / (Math.tan((34 * Math.PI) / 360) * aspect))
    const eye: V3 = [Math.sin(turn) * Math.cos(high) * far, Math.sin(high) * far, Math.cos(turn) * Math.cos(high) * far]
    const cam = { eye, at: [0, 0.5, 0] as V3, fov: 34 }
    const drawn = smooth(0.95, 1.9, p), built = smooth(1.95, 2.95, p), light = 0.22 * smooth(2.7, 3, p) + 0.78 * smooth(3.95, 4.5, p), testing = !still && p > 3.02 && p < 4
    // the test: a probe follows a path over the lid, and every block on it has to answer
    const a = t * 1.5, spot: V3 = [Math.cos(a) * 2 + Math.cos(a * 2.7) * 0.5, 1.6, Math.sin(a) * 2 + Math.sin(a * 1.9) * 0.5]
    c.update(dt, t, testing ? { eye, dir: unit(sub(spot, eye)) } : null, eye, built, light)
    if (still) for (let i = 0; i < 40; i++) c.update(1 / 60, t, null, eye, 1, 1)
    // on the pale page the tracks have the colour of the section, like the points behind them
    run.current ??= hue(getComputedStyle(root.current!).getPropertyValue('--hue').trim()).run
    engine.draw(c.shot(t, cam, { drawn, wire: 0.75 * (1 - smooth(2.4, 2.98, p)) * smooth(0.9, 1.1, p), legs: p > 1.6 ? 1 : 0, light, run: run.current, edge: tight ? [0.06, 0.06, 0.08, 0.14] : [0.32, 0, 0.1, 0.12], sun: built > 0 ? 7 : 0, floor: { y: 0, foot: [0, 0, 2.95, 2.95], spill: 1.1 * light, dots: 0.05, reach: 15, mirror: 1 } }), w, h, out, 1)

    const early = 1 - smooth(1.7, 2.3, p)
    if (early > 0) {
      out.fillStyle = ink()
      out.font = `500 ${10.5 * ratio}px "IBM Plex Mono", monospace`
      c.points(cam, w, h).forEach((q, i) => {
        const late = hash(i * 7), k = smooth(late * 0.75, late * 0.75 + 0.16, p)
        if (k <= 0) return
        const drift = (1 - smooth(0.7, 1.5, p)) * 7 * ratio, x = q.x + Math.sin(t * 0.8 + i) * drift, y = q.y + Math.cos(t * 0.7 + i * 2) * drift, size = (i % 9 ? 1.1 : 1.6) * ratio
        out.globalAlpha = k * early * (i % 9 ? 0.75 : 1)
        out.fillRect(x - size, y - size, size * 2, size * 2)
        if (i % 11 === 0) {
          out.fillRect(x - 5 * ratio, y - ratio / 2, 10 * ratio, ratio)
          out.fillRect(x - ratio / 2, y - 5 * ratio, ratio, 10 * ratio)
          out.fillText(String(i), x + 8 * ratio, y - 5 * ratio)
        }
      })
      out.globalAlpha = 1
    }
    if (testing) {
      const links = c.trace(cam, w, h)
      traceLinks(out, links, ratio)
      if (links.length > s.links) sound.play((['beepA', 'beepB'] as const)[links.length % 2], { gain: 0.3, gap: 0.7 })
      s.links = links.length
    }
    sound.level('blocks', built > 0 && built < 1 ? 0.5 : c.motion * 0.4)
  })

  return (
    <section id="process" className="process" ref={root}>
      <div className="process__stay">
        <div className="process__chip" aria-hidden="true">
          <canvas ref={canvas} />
        </div>
        <div className="process__words">
          <Title as="async function camelCase() {">My Process</Title>
          <ol ref={list} onPointerLeave={() => setPick(-1)}>
            {steps.map((s, i) => (
              <li key={s.num} data-decode data-state={i === active ? 'now' : i < active ? 'past' : 'next'} onPointerEnter={(e) => e.pointerType === 'mouse' && setPick(i)}>
                <span aria-hidden="true">{s.num}</span>
                <h3>
                  <Decode text={s.title} as="await camelCase();" />
                </h3>
                <p>
                  <Decode text={s.desc} torch />
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

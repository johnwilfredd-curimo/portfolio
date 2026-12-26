import { useRef, type CSSProperties } from 'react'
import { entries, tidy, type Entry } from '../content'
import { sound } from '../lib/sound'
import { useStage } from '../lib/stage'
import { pointer } from '../lib/ticker'
import { Drift } from '../stage/drift'
import { Blocks, camera, hue, type Lamp } from '../stage/shot'
import { Trail } from '../stage/trail'
import { marks, type MarkName } from '../stage/marks'
import type { V3 } from '../stage/math'
import type { Figure } from '../stage/figures'
import { Decode, Title } from './Decode'

const blocks = new Blocks(128)
const ice = new Blocks(4)
const lamps: Lamp[] = []
const figures: MarkName[] = ['quote', 'mast', 'shield', 'cap']

/** how large the slab is in the picture, and how far the camera stands */
const FAR = 11

/** A slab of ice with something in it. It turns towards the pointer, and a net of light spreads where the pointer moves over it. */
function Slab({ mark }: { mark: MarkName }) {
  const state = useRef({ x: 0, y: 0 }), net = useRef<Trail>(null), lines = useRef<Drift>(null)
  const canvas = useStage(
    ({ engine, out, canvas, w, h, ratio, t, dt, still }) => {
      const s = state.current, trail = (net.current ??= new Trail()), drift = (lines.current ??= new Drift(figures.indexOf(mark) * 9 + 5, 12, [2.3, 1.35, 1.4])), box = canvas.getBoundingClientRect(), figure: Figure = marks[mark], k = Math.min(1, dt * 4)
      const x = (pointer.x - box.left) / box.width, y = (pointer.y - box.top) / box.height, near = pointer.x >= 0 && x > -0.2 && x < 1.2 && y > -0.2 && y < 1.2
      s.x += ((near ? x * 2 - 1 : 0) - s.x) * k
      s.y += ((near ? 1 - y * 2 : 0) - s.y) * k
      const turn = 0.36 + Math.sin(t * 0.4 + figures.indexOf(mark)) * 0.1 + s.x * 0.46, high = 0.14 - s.y * 0.2, own = hue(figure.tone)
      blocks.clear()
      lamps.length = 0
      figure.draw(still ? figure.loop * 0.66 : (t + figures.indexOf(mark) * 1.3) % figure.loop, blocks, lamps)
      ice.clear().add([0, 0, 0], [1.8, 1.12, 0.72], { r: 0.12, tone: 0.5 })
      const aspect = w / h, tan = Math.max(1.42 / (FAR * 0.86), 2.2 / (FAR * 0.92 * aspect)), size = 1.12 / (tan * FAR)
      const cam = { eye: [Math.sin(turn) * Math.cos(high) * FAR, Math.sin(high) * FAR, Math.cos(turn) * Math.cos(high) * FAR] as V3, at: [0, -0.05, 0] as V3, fov: (Math.atan(tan) * 360) / Math.PI }
      const ux = ((x * 2 - 1) * aspect) / size, uy = (1 - y * 2) / size
      trail.update(dt, ux, uy, near && !still && !pointer.touch && Math.abs(ux) < 1.85 && Math.abs(uy) < 1.2)
      engine.draw(
        {
          camera: cam,
          moving: blocks,
          lamps,
          ice: { blocks: ice, frost: 1, hue: own },
          rub: { trail, size },
          floor: { y: -1.2, foot: [0, 0, 1.1, 0.6], spill: 0.42, dots: 0, reach: 6.5, mirror: 0, hue: own },
          fade: [30, 40],
          sun: 2.6,
          key: [-0.75, 0.75, -0.05],
          keyPower: 1.9,
          fill: 0.1,
          bump: 0.35,
          glow: 0.13,
          edge: [0.12, 0.12, 0, 0.2],
          time: t,
        },
        w, h, out, 1,
      )
      drift.draw(out, camera(cam, aspect), w, h, ratio, t, 1, 0.8)
      if (near || trail.on) sound.level('glass', trail.energy * 0.9)
    },
    { most: 700_000 },
  )
  return <canvas ref={canvas} className="slab" aria-hidden="true" />
}

/** Subjects with their certificates under them. Each one answers to the pointer for itself. */
function Studies({ groups }: { groups: NonNullable<Entry['groups']> }) {
  return (
    <ul className="studies" role="list">
      {groups.map((g) => (
        <li key={g.subject}>
          <h4>{g.subject}</h4>
          <ul role="list">
            {g.items.map((s) => (
              <li key={s.name} data-decode>
                <Decode text={s.name} as="'text'," delay={0.4} />
                <span className="studies__dot">{'\u00a0· '}</span>
                <small>{s.by}</small>
                {s.parts && (
                  <ul role="list">
                    {s.parts.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  )
}

export function Experience() {
  return (
    <section id="experience" className="experience">
      <div className="head">
        <Title as="class PascalCase {">Experience & Credentials</Title>
      </div>
      <ul className="posts" role="list">
        {entries.map((e, i) => {
          const said = figures[i] === 'quote', words = e.text && <Decode text={said ? `\u201C${e.text}\u201D` : e.text} delay={0.2 + i * 0.1} torch />
          return (
            <li key={e.initials} data-decode style={{ '--hue': marks[figures[i]].tone } as CSSProperties}>
              <Slab mark={figures[i]} />
              <h3>
                <Decode text={e.name} as="camelCase()" delay={0.1 + i * 0.1} />
              </h3>
              <p className="posts__org">{tidy(e.org)}</p>
              {e.groups ? <Studies groups={e.groups} /> : said ? <blockquote>{words}</blockquote> : <p>{words}</p>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

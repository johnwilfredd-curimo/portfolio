import { useEffect, useRef, type CSSProperties } from 'react'
import { useLetters, type Line } from '../lib/faces'
import { sound } from '../lib/sound'
import { calm, settled } from '../lib/ticker'

const BANDS = 16

/** The picture torn into strips that jump sideways and flicker, then snap back together. */
function tear(root: HTMLElement, strength: number, ms: number) {
  if (calm()) return
  const bands = [...root.querySelectorAll<SVGElement>('.name__band')], frames = Math.round(ms / 46)
  const plan = Array.from({ length: frames }, (_, k) => {
    const left = (1 - k / frames) ** 1.3 * strength, row: { x: number; o: number }[] = []
    let x = 0, o = 1
    for (let i = 0; i < BANDS; i++) {
      // a few strips in a row move together
      if (!i || Math.random() < 0.42) {
        x = Math.random() < 0.3 + left * 0.6 ? (Math.random() - 0.5) * 15 * left : 0
        o = Math.random() < left * 0.45 ? 0.08 + Math.random() * 0.5 : 1
      }
      row.push({ x, o })
    }
    return row
  })
  bands.forEach((band, i) => {
    const n = i % BANDS
    band.animate([...plan.map((row) => ({ transform: `translateX(${row[n].x}%)`, opacity: row[n].o, easing: 'steps(1, end)' })), { transform: 'none', opacity: 1 }], { duration: ms })
  })
  root.querySelectorAll('.name__whole').forEach((whole) => whole.animate([{ opacity: 0 }, { opacity: 0 }], { duration: ms }))
  root.querySelectorAll('.name__glow').forEach((glow) =>
    glow.animate([...plan.map(() => ({ opacity: 0.2 + Math.random() * (0.6 + strength * 0.4), easing: 'steps(1, end)' })), { opacity: 0.55 }], { duration: ms }),
  )
}

const Letters = ({ lines }: { lines: Line[] }) =>
  lines.map((l, i) =>
    'path' in l ? (
      <path key={i} d={l.path} fillRule="evenodd" transform={`translate(${l.x} ${l.y}) scale(1 ${l.tall})`} />
    ) : (
      <text key={i} transform={`translate(${l.x} ${l.y}) scale(1 ${l.tall})`} style={l.font}>
        {/* the signs of a name that is written as code have a colour of their own */}
        {l.text.split(/([^\w ]+|_)/).map((part, n) => (n % 2 ? <tspan key={n} className="name__sign">{part}</tspan> : part))}
      </text>
    ),
  )

/** The full name. */
export function Name() {
  const { name, ready } = useLetters(), root = useRef<HTMLHeadingElement>(null), shown = useRef(name)
  useEffect(() => {
    // another style arrives as the first one did
    if (shown.current !== name && root.current!.dataset.on !== undefined) tear(root.current!, 0.9, 620)
    shown.current = name
  }, [name])
  useEffect(() => {
    if (!ready) return
    const el = root.current!
    return settled(() => {
      el.dataset.on = ''
      tear(el, 1.25, 900)
    })
  }, [ready])
  useEffect(() => {
    const el = root.current!
    // again each time the top of the page comes back into view, and when the sound comes on
    let away = false
    const again = (gain: number) => {
      tear(el, 0.9, 620)
      sound.play('name', { gain, gap: 2 })
    }
    const sight = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && away) again(0.5)
      away = !e.isIntersecting
    })
    sight.observe(el)
    const heard = sound.subscribe(() => sound.on && setTimeout(() => away || again(0.6), 700))
    return () => {
      sight.disconnect()
      heard()
    }
  }, [])

  return (
    <h1
      className="name"
      ref={root}
      data-apart={name.apart && ''}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'mouse') return
        tear(root.current!, 0.6, 520)
        sound.play('name', { gain: 0.45, gap: 0.7 })
      }}
    >
      <span className="sr-only">John Wilfredd Curimo</span>
      {Object.entries(name).map(([key, { width, height, lines }]) => (
        <span key={key} aria-hidden="true" className={`name__lines name__lines--${key}`} style={{ aspectRatio: `${width} / ${height}`, '--shape': width / height } as CSSProperties}>
          <svg width="0" height="0" className="name__source">
            <defs>
              <g id={`name-${key}`}>
                <Letters lines={lines} />
              </g>
            </defs>
          </svg>
          {[0, 1].map((i) => (
            <svg key={i} className={`name__glow name__glow--${i}`} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
              <use href={`#name-${key}`} />
            </svg>
          ))}
          <svg className="name__whole" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
            <use href={`#name-${key}`} />
          </svg>
          {Array.from({ length: BANDS }, (_, i) => (
            <svg key={i} className="name__band" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={{ clipPath: `inset(${(i / BANDS) * 100 - (i ? 0.02 : 2)}% -10% ${100 - ((i + 1) / BANDS) * 100 - (i === BANDS - 1 ? 2 : 0.02)}% -10%)` }}>
              <use href={`#name-${key}`} />
            </svg>
          ))}
        </span>
      ))}
    </h1>
  )
}

/** JC in the same letters. Narrow ones are drawn larger, so that the mark weighs the same in every style. */
export function Mark() {
  const { mark, ready } = useLetters()
  return (
    <svg viewBox={`0 0 ${mark.width} ${mark.height}`} className="mark" aria-hidden="true" style={{ '--size': Math.min(1.5, Math.sqrt((2.11 * mark.height) / mark.width)), opacity: ready ? 1 : 0 } as CSSProperties}>
      <Letters lines={mark.lines} />
    </svg>
  )
}

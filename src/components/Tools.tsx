import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { sound } from '../lib/sound'
import { ink } from '../lib/theme'
import { calm, cover, pointer, tick } from '../lib/ticker'
import { clamp, hash } from '../stage/math'
import { glow, toolGroups } from '../tools'
import { Decode, Title } from './Decode'
import { Logo } from './Logo'

/** A wall of blocks with a light behind it, one row for each kind of tool. The light follows the pointer, and the blocks nearest to it lift and glow in their own colours. */
export function Tools() {
  const wall = useRef<HTMLDivElement>(null), light = useRef<HTMLDivElement>(null), lines = useRef<HTMLCanvasElement>(null), [columns, setColumns] = useState(8)

  useEffect(() => {
    const el = wall.current!.querySelector('ul')!
    const count = () => setColumns(getComputedStyle(el).gridTemplateColumns.split(' ').length)
    const sizes = new ResizeObserver(count)
    sizes.observe(el)
    count()
    return () => sizes.disconnect()
  }, [])

  useEffect(() => {
    if (calm()) return
    const el = wall.current!, view = lines.current!, out = view.getContext('2d')!, tiles = [...el.querySelectorAll<HTMLElement>('.tile')], lift = tiles.map(() => 0)
    let spots: { x: number; y: number }[] = [], stop: (() => void) | undefined, x = 0.3, y = 0.4, power = 0, linked = 0, ratio = 1
    const measure = () => {
      ratio = Math.min(devicePixelRatio || 1, 2)
      view.width = Math.round(el.clientWidth * ratio)
      view.height = Math.round(el.clientHeight * ratio)
      spots = tiles.map((t) => ({ x: t.offsetLeft + t.offsetWidth / 2, y: t.offsetTop + t.offsetHeight / 2 }))
      x = el.clientWidth * 0.3
      y = el.clientHeight * 0.4
    }
    const run = ({ t, dt }: { t: number; dt: number }) => {
      if (cover.on) return
      const box = el.getBoundingClientRect(), w = box.width, h = box.height
      const near = pointer.x >= box.left - 40 && pointer.x <= box.right + 40 && pointer.y >= box.top - 40 && pointer.y <= box.bottom + 40
      // left alone, the light wanders over the part of the wall that is on screen
      const top = clamp(-box.top, 0, h), low = clamp(innerHeight - box.top, 0, h)
      const to = near ? { x: pointer.x - box.left, y: pointer.y - box.top } : { x: w * (0.5 + 0.42 * Math.sin(t * 0.31)), y: top + (low - top) * (0.5 + 0.34 * Math.sin(t * 0.47 + 1)) }
      const k = Math.min(1, dt * (near ? 9 : 1.6))
      x += (to.x - x) * k
      y += (to.y - y) * k
      power += ((near ? 1 : 0.62) - power) * Math.min(1, dt * 4)
      light.current!.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
      light.current!.style.opacity = power.toFixed(3)
      let moved = 0
      const reach = tiles[1].offsetHeight * 1.5
      tiles.forEach((tile, i) => {
        const d = Math.hypot(spots[i].x - x, spots[i].y - y) / reach, want = Math.exp(-d * d * 1.5) * power * (0.55 + 0.6 * hash(i * 3)), was = lift[i]
        lift[i] += (want - was) * Math.min(1, dt * (want > was ? 11 : 3.2))
        if (Math.abs(lift[i] - was) < 0.0008 && lift[i] < 0.004) return
        moved += Math.abs(lift[i] - was) / dt
        tile.style.setProperty('--lift', lift[i].toFixed(3))
      })
      const up = lift.map((v, i) => ({ v, i })).filter((p) => p.v > 0.3).sort((a, b) => b.v - a.v).slice(0, 5)
      out.clearRect(0, 0, view.width, view.height)
      if (near) {
        out.strokeStyle = out.fillStyle = ink()
        out.lineWidth = ratio * 0.8
        out.font = `600 ${11 * ratio}px "IBM Plex Mono", monospace`
        const at = (i: number) => ({ x: (tiles[i].offsetLeft + tiles[i].offsetWidth - 13) * ratio, y: (tiles[i].offsetTop + 14 - lift[i] * 8) * ratio })
        up.forEach(({ i, v }, n) => {
          const p = at(i)
          if (n) {
            const q = at(up[n - 1].i)
            out.globalAlpha = 0.5
            out.beginPath()
            out.moveTo(q.x, q.y)
            out.lineTo(p.x, p.y)
            out.stroke()
          }
          out.globalAlpha = 1
          out.fillRect(p.x - 5 * ratio, p.y - ratio / 2, 10 * ratio, ratio)
          out.fillRect(p.x - ratio / 2, p.y - 5 * ratio, ratio, 10 * ratio)
          out.fillText((10 + v * 46).toFixed(0), p.x - 23 * ratio, p.y + 4 * ratio)
        })
        if (up.length > linked) sound.play((['beepA', 'beepB', 'beepC'] as const)[Math.floor(Math.random() * 3)], { gain: 0.3, gap: 2.6, pan: (x / w) * 1.2 - 0.6 })
      }
      linked = near ? up.length : 0
      sound.level('blocks', near ? clamp(moved / 9) * 0.6 : 0)
    }
    measure()
    const sizes = new ResizeObserver(measure)
    sizes.observe(el)
    const sight = new IntersectionObserver(([e]) => {
      stop?.()
      stop = e.isIntersecting ? tick(run) : undefined
      if (!e.isIntersecting) sound.level('blocks', 0)
    })
    sight.observe(el)
    return () => {
      stop?.()
      sizes.disconnect()
      sight.disconnect()
    }
  }, [columns])

  return (
    <section id="tools" className="tools">
      <div className="head">
        <Title as="const CONSTANT_CASE = {">Tools & Technologies</Title>
      </div>
      <div className="wall" ref={wall}>
        <div className="wall__light" ref={light} aria-hidden="true" />
        {toolGroups.map((g, i) => (
          <div key={g.label} role="group" aria-labelledby={`tools-${i}`} className="wall__row">
            <h3 className="tile tile--label" id={`tools-${i}`} data-decode>
              <Decode text={g.label} as="'text': [" />
            </h3>
            <ul role="list">
              {g.tools.map((t) => (
                <li key={t.name} className="tile" style={{ '--brand': glow(t) } as CSSProperties} data-decode>
                  <Logo tool={t} />
                  <span>
                    <Decode text={t.name} as="'text'," />
                  </span>
                </li>
              ))}
              {/* blank blocks up to the end of the row */}
              {Array.from({ length: (columns - (g.tools.length % columns)) % columns }, (_, n) => (
                <li key={n} className="tile tile--blank" role="presentation" aria-hidden="true" />
              ))}
            </ul>
          </div>
        ))}
        <canvas className="wall__lines" ref={lines} aria-hidden="true" />
      </div>
    </section>
  )
}

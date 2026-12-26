import type { CSSProperties } from 'react'
import type { Paint, Tool } from '../tools'

/** "a|b" is a colour for the dark look and one for the light look; "ink" is white in the dark and black in the light */
const colour = (c: string) => {
  const [dark, light = dark] = (c === 'ink' ? '#f4f6fa|#0d1016' : c).split('|')
  return { '--dark': dark, '--light': light } as CSSProperties
}

/** The closed shapes of a drawing, each with a start of its own, so that they can have different colours. */
function shapes(path: string) {
  let x = 0, y = 0
  return path.split(/(?=[Mm])/).map((shape) => {
    const [head, how, a, b] = /^([Mm])\s*(-?(?:\d+\.?\d*|\.\d+))[\s,]*(-?(?:\d+\.?\d*|\.\d+))/.exec(shape)!, rest = shape.slice(head.length), from = how === 'm'
    x = from ? x + +a : +a
    y = from ? y + +b : +b
    // numbers right after the start are lines, in the same way of counting as the start
    return `M${x} ${y}${/^[\s,]*[-.\d]/.test(rest) ? (from ? 'l' : 'L') : ''}${rest}`
  })
}

function Drawing({ name, box, paths, paint }: { name: string; box: string; paths: string[]; paint: Paint }) {
  const { base, but, under, fade } = paint, id = `fade-${name.toLowerCase().replace(/\W+/g, '-')}`
  const parts = (but || under !== undefined) && paths.length === 1 ? shapes(paths[0]) : paths
  // shapes of one colour stay one path, because the holes in a logo are shapes too
  const layers = new Map<string, string>([[base, '']])
  parts.forEach((d, i) => layers.set(but?.[i] ?? base, (layers.get(but?.[i] ?? base) ?? '') + d))
  return (
    <svg viewBox={box} className="logo" aria-hidden="true">
      {fade && (
        <linearGradient id={id} x2={paint.down ? 0 : 1} y2={paint.down ? 1 : 0}>
          {fade.map((c, i) => (
            <stop key={c} offset={i / (fade.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
      )}
      {under !== undefined && <path d={parts[under]} fill="#fff" transform={paint.tuck} />}
      {[...layers].map(([c, d]) => (
        <path key={c} d={d} className="logo__part" style={fade && c === base ? { fill: `url(#${id})` } : colour(c)} stroke={paint.edge && c === base ? paint.edge : undefined} strokeWidth={paint.edge && c === base ? 0.45 : undefined} />
      ))}
    </svg>
  )
}

export function Logo({ tool }: { tool: Tool }) {
  const { name, icon, mark, art, img } = tool
  if (icon) return <Drawing name={name} box="0 0 24 24" paths={[icon.path]} paint={tool.paint ?? { base: `#${icon.hex}` }} />
  if (mark) return <Drawing name={name} box={mark.viewBox} paths={mark.paths} paint={tool.paint ?? { base: `#${mark.hex}` }} />
  if (art) return <svg viewBox={art.viewBox} className="logo" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art.markup }} />
  return <img src={img} alt="" className="logo" />
}

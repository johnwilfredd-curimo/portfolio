import { use, useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react'
import { Coded, written } from '../lib/code'
import { shifted } from '../lib/scramble'
import { onSight } from '../lib/sight'
import { sound } from '../lib/sound'
import { calm, tick } from '../lib/ticker'
import { hold } from '../lib/torch'

type Props = {
  text: string
  /** seconds to wait */
  delay?: number
  /** seconds for the whole text; worked out from its length when left out */
  time?: number
  /** the words answer to a light that follows the pointer */
  torch?: boolean
  /** the letters can be heard as they come in */
  heard?: boolean
}

/**
 * Text whose letters start as other signs and count down to the right ones, left to right: when it first comes on screen, when it changes, and when the link, the button or the part marked data-decode that it is in is pointed at.
 * Screen readers get the plain text while it runs; before and after there is only the text itself.
 */
function Live({ text, delay = 0, time, torch = false, heard = false }: Props) {
  const live = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    if (!calm()) live.current!.dataset.wait = ''
  }, [text])

  useEffect(() => {
    const el = live.current!
    if (calm()) return
    let stop: (() => void) | undefined
    const run = (wait: number, total: number, settle: number) => {
      stop?.()
      const [plain, show, done, fresh, rest] = Array.from({ length: 5 }, () => document.createElement('span'))
      plain.className = 'sr-only'
      plain.textContent = text
      show.ariaHidden = 'true'
      fresh.className = 'decode__fresh'
      rest.className = 'decode__rest'
      rest.textContent = text
      show.append(done, fresh, rest)
      el.replaceChildren(plain, show)
      el.dataset.busy = ''
      delete el.dataset.wait
      const step = Math.max(total - settle, 0.05) / Math.max(text.length, 1)
      let now = -wait, sure = -1
      stop = tick(({ dt }) => {
        now += dt
        const head = Math.min(text.length, Math.floor(now / step)), next = Math.min(text.length, Math.floor((now - settle) / step))
        if (head < 0) return
        const from = Math.max(next, 0)
        if (from !== sure) done.textContent = text.slice(0, (sure = from))
        fresh.textContent = [...text.slice(from, head)].map((c, i) => shifted(c, Math.ceil((1 - (now - (from + i) * step) / settle) * 5))).join('')
        rest.textContent = text.slice(head)
        if (next < text.length) return
        el.textContent = text
        delete el.dataset.busy
        stop?.()
        stop = undefined
      })
    }
    const forget = onSight(el, () => {
      if (heard) sound.play('text', { gain: 0.6, gap: 1.4, late: delay })
      run(delay, time ?? Math.min(1.6, 0.45 + text.length * 0.012), 0.24)
    })

    const host = el.closest('a, button, [data-decode]')
    const again = () => run(0, Math.min(0.62, 0.26 + text.length * 0.016), 0.2)
    const point = (e: Event) => {
      if (((e as PointerEvent).pointerType === 'mouse') !== (e.type === 'pointerenter')) return
      // letters that turn over are always heard; links and buttons see to it themselves
      if (!host!.matches('a, button')) sound.turn(host!.textContent!.length)
      again()
    }
    const focus = () => host!.matches(':focus-visible') && again()
    host?.addEventListener('pointerenter', point)
    host?.addEventListener('pointerdown', point)
    host?.addEventListener('focus', focus)
    const drop = torch ? hold(el, text) : undefined
    return () => {
      forget()
      stop?.()
      drop?.()
      host?.removeEventListener('pointerenter', point)
      host?.removeEventListener('pointerdown', point)
      host?.removeEventListener('focus', focus)
      el.textContent = text
      delete el.dataset.wait
      delete el.dataset.busy
    }
  }, [text, delay, time, torch, heard])

  return (
    <span className={torch ? 'decode decode--torch' : 'decode'} ref={live}>
      {text}
    </span>
  )
}

/** The words themselves, or what a program would say instead where the page is written as code. as: how it says it, see lib/code.ts. */
export function Decode({ as, ...p }: Props & { as?: string }) {
  if (!use(Coded) || !as) return <Live {...p} />
  const [before, words, after] = written(as, p.text)
  return (
    <>
      <span className="sr-only">{p.text}</span>
      <span aria-hidden="true" className={/^['"]/.test(words) ? 'code code--text' : 'code'} style={{ '--room': `${before.length}ch` } as CSSProperties}>
        {before && <span className={/\w/.test(before) ? 'code__word' : 'code__sign'}>{before}</span>}
        {/* words with a light over them are a block of their own, so what ends them belongs to them */}
        <Live {...p} text={p.torch ? words + after : words} />
        {after && !p.torch && <span className="code__sign">{after}</span>}
      </span>
    </>
  )
}

/** A section heading, marked the way a comment is marked in code. */
export function Title({ children, id, as }: { children: string; id?: string; as?: string }) {
  return (
    <h2 className="title" id={id} data-decode>
      <span aria-hidden="true" className="title__mark">
        //////
      </span>
      <Decode text={children} as={as} heard />
    </h2>
  )
}

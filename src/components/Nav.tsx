import { useEffect, useRef, useState } from 'react'
import { sections } from '../content'
import { touch } from '../lib/sound'
import { cover } from '../lib/ticker'
import { Decode } from './Decode'
import { Mark } from './Name'
import { ModeSwitch, SoundSwitch } from './Switches'

export function Nav() {
  const [active, setActive] = useState(''), [open, setOpen] = useState(false), menu = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    // a line a third of the way down the screen decides which section is current
    const seen = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-34% 0px -65% 0px' })
    for (const id of ['top', ...sections.map((s) => s.id)]) {
      const el = document.getElementById(id)
      if (el) seen.observe(el)
    }
    return () => seen.disconnect()
  }, [])

  useEffect(() => {
    if (!open) return
    menu.current?.showModal()
    cover.on = true
    return () => {
      cover.on = false
    }
  }, [open])

  return (
    <header className="nav">
      <a href="#top" className="nav__home" aria-label="JC, back to top" {...touch}>
        <Mark />
      </a>
      <nav aria-label="Sections" className="nav__links">
        {sections.map((s) => (
          <a key={s.id} href={`#${s.id}`} className="corners" aria-current={active === s.id ? 'true' : undefined} {...touch}>
            <Decode text={s.label} as=".camelCase" />
          </a>
        ))}
      </nav>
      <SoundSwitch />
      <ModeSwitch />
      <button type="button" className="nav__more corners" aria-haspopup="dialog" onClick={() => setOpen(true)} {...touch}>
        <Decode text="Menu" as="camelCase()" />
      </button>
      <dialog ref={menu} className="menu" aria-label="Sections" onClose={() => setOpen(false)}>
        <button type="button" className="menu__close corners" onClick={() => menu.current?.close()} {...touch}>
          {open && <Decode text="Close" as="camelCase()" />}
        </button>
        <nav aria-label="Sections">
          {sections.map((s, i) => (
            <a key={s.id} href={`#${s.id}`} onClick={() => menu.current?.close()} {...touch}>
              {open ? <Decode text={s.label} as=".camelCase" delay={i * 0.05} time={0.4} /> : s.label}
            </a>
          ))}
        </nav>
      </dialog>
    </header>
  )
}

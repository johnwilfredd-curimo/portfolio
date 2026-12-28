import { useCallback, useEffect, useState } from 'react'
import { Backdrop } from './components/Backdrop'
import { Contact } from './components/Contact'
import { Experience } from './components/Experience'
import { Hero } from './components/Hero'
import { Nav } from './components/Nav'
import { Process } from './components/Process'
import { Automations, MlProjects } from './components/Projects'
import { Services } from './components/Services'
import { Tools } from './components/Tools'
import { Vault } from './components/Vault'
import { Warm } from './components/Warm'
import { automationItems, mlItems, type Item } from './content'
import { Coded, useCoded } from './lib/code'
import { OpenProject, type From } from './lib/open'

const items = [...automationItems, ...mlItems]
/** the address names the open project, so that it can be sent to someone and the Back button closes it */
const named = () => items.find((i) => `#${i.slug}` === location.hash)
const write = (how: 'pushState' | 'replaceState', state: unknown, address: string) => {
  try {
    history[how](state, '', address)
  } catch {
    // a page opened from a folder may not change its address; everything else still works
  }
}

function App() {
  const coded = useCoded()
  const [open, setOpen] = useState<{ item: Item; from?: From } | null>(() => {
    const item = named()
    return item ? { item } : null
  })

  useEffect(() => {
    const sync = () => {
      const item = named()
      setOpen((now) => (now?.item === item ? now : item ? { item } : null))
    }
    addEventListener('popstate', sync)
    return () => removeEventListener('popstate', sync)
  }, [])

  // A link from outside may name a section (…/#work). The browser looks for it before the page is written, so go there now. Back and Reload keep their place.
  useEffect(() => {
    const [visit] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
    if (visit?.type === 'navigate' && !named()) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
  }, [])

  const show = useCallback((item: Item, from?: From) => {
    write('pushState', { project: true }, `#${item.slug}`)
    setOpen({ item, from })
  }, [])
  const step = useCallback((by: 1 | -1) => {
    setOpen((now) => {
      if (!now) return now
      const group = items.filter((i) => i.group === now.item.group), item = group[(group.indexOf(now.item) + by + group.length) % group.length]
      write('replaceState', history.state, `#${item.slug}`)
      return { ...now, item }
    })
  }, [])
  const close = useCallback(() => {
    if (history.state?.project) history.back()
    else write('replaceState', null, location.pathname + location.search)
    setOpen(null)
  }, [])

  const page = (
    <OpenProject value={show}>
      <a href="#work" className="skip">
        Skip to the projects
      </a>
      <Warm />
      <Backdrop />
      <Nav />
      <main>
        <Hero />
        <Automations />
        <MlProjects />
        <Services />
        <Tools />
        <Process />
        <Experience />
        <Contact />
      </main>
      {open && <Vault item={open.item} from={open.from} onStep={step} onClose={close} />}
    </OpenProject>
  )
  return <Coded value={coded}>{page}</Coded>
}

export default App

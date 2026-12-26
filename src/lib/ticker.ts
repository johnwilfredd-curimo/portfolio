/** One loop for everything that moves, so that the page never does more than one round of work a frame. */
export type Frame = { t: number; dt: number }
type Job = (frame: Frame) => void

const jobs = new Set<Job>()
let request = 0
let last = 0
let t = 0

const motion = matchMedia('(prefers-reduced-motion: reduce)')
/** the visitor asked for less movement */
export const calm = () => motion.matches

/** Where the pointer is on the screen. x is -1 while there is none. */
export const pointer = { x: -1, y: -1, touch: false }
/** How far the page has scrolled and how fast it is going, in screens a second. */
export const scroll = { y: 0, speed: 0 }

const root = document.documentElement
/** The page's width without its scrollbar. For the styles --vw is a hundredth of it, and --bar-room is the room the scrollbar takes. */
let width = 0
function measure() {
  const now = root.getBoundingClientRect().width
  if (cover.on || now === width) return
  width = now
  root.style.setProperty('--vw', `${now / 100}px`)
  root.style.setProperty('--bar-room', `${Math.max(0, innerWidth - now)}px`)
}
new ResizeObserver(measure).observe(root)

/**
 * While a project or the menu covers the page, everything under it stands still, and html[data-cover] keeps it from scrolling.
 * The scrollbar goes away as well, so that the cover reaches the edge of the screen. The page keeps its room free, so nothing under the cover moves.
 */
export const cover = {
  get on() {
    return root.dataset.cover !== undefined
  },
  set on(on: boolean) {
    root.toggleAttribute('data-cover', on)
    if (!on) measure()
  },
}

let ready = false
const later = new Set<() => void>()
/**
 * Runs call as soon as the page is ready to move.
 * Right after loading, the graphics card is still getting ready and pictures come late, so nothing starts to move until three have come in time, or after a second and a half.
 */
export function settled(call: () => void) {
  if (ready) call()
  else later.add(call)
  return () => void later.delete(call)
}
let first = 0, before = 0, good = 0
function settle(now: number) {
  first ||= now
  good = before && now - before < 40 ? good + 1 : 0
  before = now
  if (good < 3 && now - first < 1500) return void requestAnimationFrame(settle)
  ready = true
  for (const call of later) call()
  later.clear()
}
requestAnimationFrame(settle)

function loop(now: number) {
  request = jobs.size ? requestAnimationFrame(loop) : 0
  if (!ready) return void (last = now)
  const dt = Math.min(Math.max((now - last) / 1000, 0.001), 0.1), y = scrollY
  last = now
  t += dt
  scroll.speed += ((y - scroll.y) / innerHeight / dt - scroll.speed) * Math.min(1, dt * 10)
  scroll.y = y
  for (const job of jobs) job({ t, dt })
}

export function tick(job: Job) {
  jobs.add(job)
  if (!request) {
    last = performance.now()
    request = requestAnimationFrame(loop)
  }
  return () => {
    jobs.delete(job)
  }
}

const follow = (e: PointerEvent) => {
  pointer.touch = e.pointerType !== 'mouse'
  pointer.x = e.clientX
  pointer.y = e.clientY
}
const leave = (e: PointerEvent | MouseEvent) => {
  if (!(e instanceof PointerEvent) || e.pointerType !== 'mouse') pointer.x = pointer.y = -1
}
addEventListener('pointermove', follow, { passive: true })
addEventListener('pointerdown', follow, { passive: true })
addEventListener('pointerup', leave, { passive: true })
addEventListener('pointercancel', leave, { passive: true })
document.documentElement.addEventListener('mouseleave', leave)

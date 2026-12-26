/** One watcher serves every text on the page: a watcher each would cost time in every frame. */
const waiting = new Map<Element, () => void>()

const watcher = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue
    const call = waiting.get(target)
    forget(target)
    call?.()
  }
})

function forget(el: Element) {
  waiting.delete(el)
  watcher.unobserve(el)
}

/** Calls once, when el first comes on screen. Returns a way to stop waiting. */
export function onSight(el: Element, call: () => void) {
  waiting.set(el, call)
  watcher.observe(el)
  return () => forget(el)
}

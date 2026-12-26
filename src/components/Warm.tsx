import { useEffect, useState } from 'react'

/**
 * Samples of what is drawn when something is pointed at or first scrolled to, in one corner and far too faint to see.
 * A graphics card gets ready for each kind of drawing when it first meets it, and that can hold everything up for a quarter of a second. This way it happens while the page loads, not under the visitor's pointer.
 */
export function Warm() {
  const [done, setDone] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setDone(true), 6000)
    return () => clearTimeout(timer)
  }, [])
  if (done) return null
  return (
    <div className="warm" aria-hidden="true">
      <span className="warm__line" />
      <span className="torch__lit" />
      <span className="warm__strip">
        <span className="corners" />
      </span>
      {/* a card that is fully lit, one while its glow comes and goes, and one with its name and tag */}
      <span className="card" />
      <span className="card" />
      <span className="card">
        <span className="card__name">0</span>
        <span className="card__tag">
          <svg viewBox="0 0 10 10">
            <path d="M2.4 1.2 8.6 5 2.4 8.8z" />
          </svg>
          0
        </span>
      </span>
      <span className="row__pause" />
    </div>
  )
}

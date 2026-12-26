/** A long thin arrow with half a head. */
export function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 31 9" className="arrow" data-back={back || undefined} aria-hidden="true">
      <path d="M0 8.5h29.6L22.4 1.3" />
    </svg>
  )
}

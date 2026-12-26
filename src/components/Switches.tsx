import { sound, touch, useSound } from '../lib/sound'
import { toggleTheme, useLight } from '../lib/theme'
import { Decode } from './Decode'

export function SoundSwitch() {
  const on = useSound()
  return (
    <button type="button" className="switch sound" onClick={() => sound.toggle()} {...touch}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M1.5 5.7h2.6l3.4-3v10.6l-3.4-3H1.5z" fill="currentColor" stroke="none" />
        {on ? <path d="M10 5.6a3.4 3.4 0 0 1 0 4.8M12.2 3.6a6.2 6.2 0 0 1 0 8.8" /> : <path d="m10.2 6 4 4m0-4-4 4" />}
      </svg>
      <span className="switch__word">
        <Decode text={`Sound: ${on ? 'On' : 'Off'}`} />
      </span>
    </button>
  )
}

export function ModeSwitch() {
  const light = useLight()
  return (
    <button type="button" className="switch mode" onClick={toggleTheme} {...touch}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        {light ? (
          <>
            <circle cx="8" cy="8" r="3.1" />
            <path d="M8 1.2v1.9M8 12.9v1.9M1.2 8h1.9M12.9 8h1.9M3.2 3.2l1.3 1.3M11.5 11.5l1.3 1.3M12.8 3.2l-1.3 1.3M4.5 11.5l-1.3 1.3" />
          </>
        ) : (
          <path d="M13.4 9.9A5.9 5.9 0 0 1 6.1 2.6a5.9 5.9 0 1 0 7.3 7.3z" />
        )}
      </svg>
      <span className="switch__word">
        <Decode text={`Mode: ${light ? 'Light' : 'Dark'}`} />
      </span>
    </button>
  )
}

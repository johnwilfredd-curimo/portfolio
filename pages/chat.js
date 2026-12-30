// The chat on a project page. It sends what a visitor writes to a workflow in n8n, and shows the answer and what the workflow did for it.
{
  const chat = document.querySelector('.chat'), log = chat.querySelector('.chat__log'), asks = log.lastElementChild, form = chat.querySelector('form'), [field, button] = form.elements
  // a name for this visit to the page, so that the workflow knows which bookings are theirs
  const visitor = crypto.randomUUID?.() ?? `v${Math.random()}`.replace('.', '')
  /** what somebody may want to say after a booking */
  const next = { Booked: ['Can I move it to 4 PM?', 'Please cancel it.'], Moved: ['Please cancel it.'] }
  /** the bookings of this chat, by day and time in words */
  const visits = new Map()
  let busy = false

  /** Text goes in as text, never as HTML: an AI wrote it. */
  function make(tag, name, ...inside) {
    const el = document.createElement(tag)
    if (name) el.className = name
    el.append(...inside)
    return el
  }
  function add(...line) {
    const el = make(...line)
    log.append(el)
    return el
  }

  /** A visit that was booked, moved or cancelled, as a leaf of the calendar. */
  function leaf({ did, name, from, when, time }) {
    const old = visits.get(from ?? when), day = new Date(`${time}Z`), part = (options) => day.toLocaleString('en-US', { timeZone: 'UTC', ...options })
    name ??= old?.name
    old?.el.classList.add('is-old')
    const date = make('time', '', make('span', '', part({ weekday: 'short' }), ' '), make('b', '', part({ day: 'numeric' }), ' '), make('span', '', part({ month: 'short' })))
    date.dateTime = time
    const el = add('div', did === 'Cancelled' ? 'leaf is-off' : 'leaf', date, make('p', '', make('strong', '', part({ hour: 'numeric', minute: '2-digit' })), name ? `Visit: ${name}` : 'Visit', make('small', '', `${did} in Google Calendar`)))
    visits.delete(from ?? when)
    if (did !== 'Cancelled') visits.set(when, { name, el })
    return did
  }

  /** What a tool of the workflow answered. The parts in square brackets are for the AI, and so is everything after the first sentence. */
  function show({ tool, result }) {
    const done = result.match(/^(?<did>Booked|Moved|Cancelled)(?: for (?<name>.+?))?(?: from (?<from>.+) to |: )(?<when>.+) \[(?<time>[\dT:-]+)\]/)?.groups
    if (done) return leaf(done)
    const [first] = result.replace(/ \[.*?\]/g, '').split('. ')
    add('p', 'did', make('code', '', tool), ` ${(first.includes(';') ? first.split(':')[0] : first).replace(/\.$/, '')}`)
  }

  function offer(texts) {
    asks.replaceChildren(...texts.map((text) => make('button', '', text)))
    if (texts.length) log.append(asks)
  }

  async function send(text) {
    if (busy || !text) return
    busy = true
    asks.remove()
    log.querySelector('.oops')?.remove()
    let line = add('p', 'me', text)
    const wait = add('p', 'wait', 'Writing')
    const look = () => log.scrollTo({ top: line.offsetTop - 16, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    look()
    try {
      const answer = await fetch(chat.dataset.to, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sendMessage', sessionId: visitor, chatInput: text }),
        signal: AbortSignal.timeout(45000),
      })
      const { output, steps = [] } = answer.ok ? await answer.json() : {}
      if (!output) throw new Error(`The chat answered ${answer.status}`)
      const did = steps.map(show).findLast(Boolean)
      // signs that the font does not have
      add('p', 'it', output.replaceAll('**', '').replace(/[\u00a0\u202f]/g, ' ').replaceAll('\u2011', '-'))
      if (/last message of this demo|limit for today/.test(output)) field.disabled = button.disabled = true
      else offer(next[did] ?? [])
    } catch {
      line.remove()
      line = add('p', 'oops', 'No answer right now. Your message is back in the field. Please try again in a minute.')
      field.value ||= text
    }
    wait.remove()
    busy = false
    look()
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault()
    if (busy) return
    const text = field.value.trim()
    field.value = ''
    void send(text)
  })
  asks.addEventListener('click', (e) => {
    const ask = e.target.closest('button')
    if (!ask) return
    void send(ask.textContent)
    // the button is gone now. On a phone, the field would open the keyboard over the answer
    ;(matchMedia('(pointer: coarse)').matches ? log : field).focus({ preventScroll: true })
  })
  // off until here, for browsers without scripts
  for (const el of chat.querySelectorAll(':disabled')) el.disabled = false
}

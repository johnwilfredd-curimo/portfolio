// The bar of the style lab: every look of the site, to be tried on the site itself. build.mjs puts it into a copy of the site; the published site never has it.
// The site reads nothing but the data-* attributes on <html>, which this bar changes, and --dock, the height that the bar takes from the first screen.
import { line } from '../src/lib/letters.ts'
import { colors, find, fontAt, heights, icons, names, pages, photos, places, texts } from '../src/looks.ts'
import { hex, paint, shades, sky } from '../src/stage/colour.ts'
import { rule } from './pages.js'

const root = document.documentElement
/** the look that the site has now */
const live = { ...root.dataset }
const make = (tag, o = {}, ...inside) => {
  const e = Object.assign(document.createElement(tag), o)
  e.append(...inside)
  return e
}
const kept = (key) => { try { return localStorage.getItem(key) } catch { return null } }
const keep = (key, value) => { try { localStorage.setItem(key, value) } catch { /* a private window may refuse */ } }

/* what is shown beside an option's name */
const strip = (way) => make('span', { className: 'art strip' }, ...shades(find(colors, way)?.[1] ?? way).map((c) => { const i = make('i'); i.style.background = hex(paint(c.light, c.strong, c.angle)); return i }))
const ground = (way) => { const e = make('span', { className: 'art ground' }), { low, high } = sky(find(pages, way)?.[1] ?? way); e.style.background = `linear-gradient(100deg, ${hex(high)} 25%, ${hex(low)} 90%)`; return e }
const parts = { t: ['Words', '<path d="M3 5h12M3 9h9M3 13h11M3 17h7"/>'], c: ['Chip', '<path d="M5 6h10v10H5zM7 3v3m3-3v3m3-3v3M7 16v3m3-3v3m3-3v3"/>'], p: ['Photo', '<circle cx="10" cy="7" r="3.4"/><path d="M3 19c.4-4.600 3-6.500 7-6.500s6.600 1.900 7 6.500"/>'] }
const plan = (way) => make('span', { className: 'art plan', innerHTML: [...way].map((c) => `<svg viewBox="0 0 20 22">${parts[c][1]}</svg>`).join('') })
const sizes = { narrow: 2.1, pixel: 2.2, serif: 1.95, poster: 1.7, stencil: 1.7 }
const said = (way) => make('span', { className: 'art said', textContent: way === 'code' ? 'getInTouch()' : 'Get in Touch' })
const drawings = import.meta.glob('../src/icons/*.svg', { query: '?raw', import: 'default', eager: true }), drawing = (way) => 'data:image/svg+xml,' + encodeURIComponent(drawings[`../src/icons/${way}.svg`])
const icon = (way) => make('img', { className: 'art icon', src: drawing(way), alt: '' })
const face = (way) => {
  const known = find(names, way), [family, weight] = known?.[1] ? [known[1].family, known[1].weight] : way.split(':')
  if (known && !known[1]) {
    const { path, width } = line('JOHN')
    return make('span', { className: 'art face', innerHTML: `<svg viewBox="0 0 ${width} 100"><path fill-rule="evenodd" d="${path}"/></svg>` })
  }
  // a name that is written as code shows how it begins and ends
  const e = make('span', { className: 'art face', textContent: known?.[1].text?.replace(/ ?wilfredd[ _]?curimo/i, '') ?? 'JOHN' })
  e.style.font = `${known?.[1].wide?.at(-1) ?? 'normal'} ${weight} ${sizes[way] ?? 1.5}rem/1 "${family}", sans-serif`
  return e
}

/* the fonts come when the list with them is opened for the first time */
const sheet = (href) => make('link', { rel: 'stylesheet', href })
let fetched = false
const fetchFonts = () => {
  if (fetched) return
  fetched = true
  for (const [, f] of Object.values(names).flatMap(Object.values)) if (f) document.head.append(sheet(fontAt(f)))
}
/** The heaviest weight that a font of Google's library has, or 0 if there is no such font. */
async function heaviest(family) {
  for (const weight of [900, 800, 700, 600, 500, 400]) {
    const link = sheet(fontAt({ family, axes: weight === 400 ? '' : `wght@${weight}` })), there = await new Promise((done) => {
      link.onload = () => done(true)
      link.onerror = () => done(false)
      document.head.append(link)
    })
    if (there) return weight
    link.remove()
  }
  return 0
}

/* Your own: what is added in the lab stays in this browser. The key is what stands on <html>, the value its name. */
const own = { first: {}, page: {}, name: {} }
try {
  const saved = JSON.parse(kept('jc-own') ?? '{}')
  for (const key in own) Object.assign(own[key], saved[key])
} catch { /* what is saved there cannot be read: start with none */ }
const ownPage = document.head.appendChild(make('style'))
const free = (all) => { let n = 1; while (Object.values(all).includes(`My color ${n}`)) n++; return `My color ${n}` }

/* what an option needs besides its word on <html> */
const fetchWords = (way) => {
  const font = find(texts, way)[1]
  if (font && ![...document.querySelectorAll('link')].some((l) => l.href === font)) document.head.append(sheet(font))
}
const tab = document.querySelector('link[rel="icon"][type="image/svg+xml"]')
for (const other of document.querySelectorAll('link[rel="icon"]')) if (other !== tab) other.remove()

const numbered = (all) => Object.fromEntries(all.map((name, i) => [i, [name]]))
const groups = [
  { key: 'first', keep: 'jc-shades', name: 'JC color', art: strip, lists: colors, under: 0, add: addColour },
  { key: 'page', keep: 'jc-page', name: 'Light background', art: ground, lists: pages, under: 0, add: addColour },
  { key: 'place', keep: 'jc-place', name: 'Places', art: plan, lists: { 'From left to right': Object.fromEntries(places.map((way) => [way, [[...way].map((c, i) => (i ? parts[c][0].toLowerCase() : parts[c][0])).join(', ')]])) } },
  { key: 'name', keep: 'jc-name', name: 'Name style', art: face, lists: names, under: 1, add: addFont, open: fetchFonts },
  { key: 'tall', keep: 'jc-tall', name: 'Name height', lists: { 'How tall the letters are': numbered(heights) } },
  { key: 'photo', keep: 'jc-photo', name: 'Photo height', lists: { 'Where the head is': numbered(photos) } },
  { key: 'text', keep: 'jc-text', name: 'Text style', art: said, lists: texts, set: fetchWords },
  { key: 'icon', keep: 'jc-icon', name: 'Tab icon', art: icon, lists: icons, set: (way) => (tab.href = drawing(way)) },
]

const PLUS = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v14M3 10h14"/></svg>', CROSS = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg>'
const arrow = (d) => `<svg viewBox="0 0 12 20" aria-hidden="true"><path d="${d}"/></svg>`

/** A colour from the picker. While it is being looked for, the page follows it. */
function addColour(g) {
  const input = make('input', { type: 'color', value: '#8a5cff' }), box = make('label', { className: 'choices__add', innerHTML: PLUS }, 'Add a color', input)
  let at = ''
  input.oninput = () => {
    const mine = own[g.key], name = at ? mine[at] : free(mine)
    if (at) delete mine[at]
    at = input.value
    mine[at] = name
    g.list()
    g.show(at, true)
  }
  input.onchange = () => (at = '')
  return [box]
}
/** Any font of Google's library, by its name or the address of its page there. */
function addFont(g) {
  const input = make('input', { type: 'text', placeholder: 'Google font name', spellcheck: false, autocomplete: 'off' }), note = make('p', { className: 'choices__note' }), box = make('form', { className: 'choices__add' }, input, make('button', { type: 'submit', textContent: 'Add' }))
  input.setAttribute('aria-label', 'Name of a Google font')
  note.setAttribute('role', 'status')
  box.onsubmit = async (e) => {
    e.preventDefault()
    const typed = decodeURIComponent(input.value.match(/specimen\/([^?#/]+)/)?.[1] ?? input.value), family = typed.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().replace(/\s+/g, ' ')
    if (!family) return
    note.textContent = 'Looking for it…'
    let weight = await heaviest(family), found = family
    // the library is strict about capitals
    if (!weight) weight = await heaviest((found = family.replace(/\p{L}+/gu, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase())))
    note.textContent = weight ? '' : `Not found: ${family}`
    if (!weight) return
    input.value = ''
    own.name[`${found}:${weight}`] = found
    g.list()
    g.show(`${found}:${weight}`, true)
  }
  return [box, note]
}

const box = make('div', { className: 'choices' }), row = make('div', { className: 'choices__row' })
box.setAttribute('role', 'group')
box.setAttribute('aria-label', 'Style lab: options to try')
let shut = () => {}
for (const g of groups) {
  const all = () => ({ ...Object.assign({}, ...Object.values(g.lists)), ...Object.fromEntries(Object.entries(own[g.key] ?? {}).map(([way, name]) => [way, [name]])) })
  const list = make('div', { className: 'choices__list', id: 'choices-' + g.key, hidden: true }), label = make('span', { className: 'choices__label', textContent: g.name }), now = make('span', { className: 'choices__now' }), middle = make('button', { type: 'button', className: 'choices__open' }, label, now)
  middle.setAttribute('aria-expanded', 'false')
  middle.setAttribute('aria-controls', list.id)

  const press = () => { for (const b of list.querySelectorAll('button[data-way]')) b.setAttribute('aria-pressed', String(b.dataset.way === root.dataset[g.key])) }
  g.show = (way, picked) => {
    if (!(way in all())) way = live[g.key]
    if (g.key === 'page') ownPage.textContent = own.page[way] ? rule(way, way) : ''
    root.dataset[g.key] = way
    g.set?.(way)
    now.replaceChildren(...(g.art && g.key !== 'name' && g.key !== 'text' ? [g.art(way)] : []), make('b', { textContent: all()[way][0].replace(/ \(.*/, '') }))
    press()
    keep(g.keep, way)
    if (!picked) return
    // every choice shows its effect: the light look for its background, the page where it is for its words, the opening for all the others
    if (g.key === 'page') { if (root.dataset.theme !== 'light') document.querySelector('.mode')?.click() }
    else if (!g.set && scrollY > innerHeight * 0.3) scrollTo({ top: 0 })
  }
  const option = (way, name) => {
    const b = make('button', { type: 'button', onclick: () => g.show(way, true) }, ...(g.art ? [g.art(way)] : []), make('span', { textContent: name }), ...(way === live[g.key] ? [make('small', { textContent: 'live' })] : []))
    b.dataset.way = way
    return b
  }
  for (const [title, some] of Object.entries(g.lists)) list.append(make('div', {}, make('p', { textContent: title }), ...Object.entries(some).map(([way, [name]]) => option(way, name))))
  if (g.add) {
    const mine = make('section', {}), column = list.children[g.under]
    g.list = () => {
      keep('jc-own', JSON.stringify(own))
      mine.replaceChildren(...Object.entries(own[g.key]).map(([way, name]) => {
        const drop = make('button', { type: 'button', className: 'choices__drop', innerHTML: CROSS, onclick: () => {
          delete own[g.key][way]
          g.list()
          if (root.dataset[g.key] === way) g.show(live[g.key])
        } })
        drop.setAttribute('aria-label', `Remove ${name}`)
        return make('div', { className: 'choices__mine' }, option(way, name), drop)
      }))
      press()
    }
    column.append(make('p', { className: 'choices__own', textContent: 'Your own' }), mine, ...g.add(g))
    g.list()
  }

  const step = (by) => {
    const ways = Object.keys(all()), at = ways.indexOf(root.dataset[g.key])
    g.show(ways[(at + by + ways.length) % ways.length], true)
  }
  const back = make('button', { type: 'button', className: 'choices__step', innerHTML: arrow('M9 3 2 10l7 7'), onclick: () => step(-1) }), next = make('button', { type: 'button', className: 'choices__step', innerHTML: arrow('m3 3 7 7-7 7'), onclick: () => step(1) })
  back.setAttribute('aria-label', `${g.name}: the one before`)
  next.setAttribute('aria-label', `${g.name}: the next one`)
  const group = make('div', { className: 'choices__group' }, back, middle, next, list)
  group.dataset.of = g.key
  middle.onclick = () => {
    const open = list.hidden
    shut()
    if (!open) return
    g.open?.()
    list.hidden = false
    middle.setAttribute('aria-expanded', 'true')
    // above its group, but inside the window
    const m = group.getBoundingClientRect(), wide = list.offsetWidth
    list.style.left = `${Math.max(8, Math.min(innerWidth - wide - 24, m.left + m.width / 2 - wide / 2))}px`
    list.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' })
    shut = (back) => {
      list.hidden = true
      middle.setAttribute('aria-expanded', 'false')
      if (back) middle.focus()
      shut = () => {}
    }
  }
  row.append(group)
  g.show(kept(g.keep) ?? live[g.key])
  g.say = () => `${g.name}: ${all()[root.dataset[g.key]][0]} (${root.dataset[g.key]})`
}

const does = (text, how, more = '') => make('button', { type: 'button', className: `choices__do ${more}`, textContent: text, onclick: how })
const copy = does('Copy my picks', async () => {
  const text = groups.map((g) => g.say()).join('\n')
  try { await navigator.clipboard.writeText(text) } catch {
    const field = make('textarea', { value: text })
    box.append(field)
    field.select()
    document.execCommand('copy')
    field.remove()
  }
  copy.textContent = 'Copied'
  setTimeout(() => (copy.textContent = 'Copy my picks'), 1800)
}, 'choices__copy')
const reset = does('Reset', () => {
  shut()
  for (const g of groups) g.show(live[g.key])
  if (scrollY > innerHeight * 0.3) scrollTo({ top: 0 })
})
reset.title = 'Back to the look that your site has now'
// the first screen gives way to the bar, so that nothing is behind it; on a phone the bar lies on top instead
const dock = () => root.style.setProperty('--dock', box.hasAttribute('data-small') || innerWidth < 700 ? '0px' : box.offsetHeight + 'px')
const hide = does('Hide', () => {
  shut()
  hide.textContent = box.toggleAttribute('data-small') ? 'Options' : 'Hide'
  dock()
}, 'choices__hide')

box.append(row, make('div', { className: 'choices__end' }, copy, reset, hide))
document.body.append(box)
if (innerWidth < 700) hide.click()
dock()
addEventListener('resize', () => { shut(); dock() })
document.fonts?.ready.then(dock)
addEventListener('keydown', (e) => { if (e.key === 'Escape' && box.contains(document.activeElement)) shut(true) })
addEventListener('pointerdown', (e) => { if (!box.contains(e.target)) shut() })

// npm run lab    the style lab: a copy of the site with the bar of options, in ../portfolio-style-lab
// npm run look   the site as it will be published, in ../portfolio-preview
// Both open by themselves, and later with a double-click on index.html, without a server. A page opened from a folder may not load modules, so the scripts are plain ones.
import { execFile } from 'node:child_process'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { colors, find, fontAt, heights, icons, names, pages, photos, places, texts } from '../src/looks.ts'
import { rule } from './pages.js'

const root = fileURLToPath(new URL('../', import.meta.url)), here = (name) => fileURLToPath(new URL(name, import.meta.url)), read = (file) => readFileSync(file, 'utf8')
const plain = process.argv.includes('plain'), out = fileURLToPath(new URL(plain ? '../../portfolio-preview/' : '../../portfolio-style-lab/', import.meta.url))

/** Two files say again what looks.ts and <html> say. They are written from there. */
const write = (file, text) => {
  if (existsSync(root + file) && read(root + file).replaceAll('\r', '') === text) return
  writeFileSync(root + file, text)
  console.log(`${file} is up to date again`)
}
const page = read(root + 'index.html').replaceAll('\r', ''), look = Object.fromEntries([...page.match(/<html [^>]*>/)[0].matchAll(/data-(\w+)="([^"]*)"/g)].map(([, key, way]) => [key, way]))
for (const [key, there] of Object.entries({ first: find(colors, look.first), page: find(pages, look.page), place: places.includes(look.place), name: find(names, look.name), tall: heights[look.tall], photo: photos[look.photo], text: find(texts, look.text), icon: find(icons, look.icon) }))
  if (!there) {
    console.error(`index.html says data-${key}="${look[key]}", but src/looks.ts has nothing with that name.`)
    process.exit(1)
  }
// a page colour has two sides: the moving background reads looks.ts, the style sheet needs plain colours
write('src/styles/pages.css', `/* Written by style-lab/build.mjs from the pages in looks.ts, not by hand. */\n${Object.values(pages).flatMap(Object.entries).map(([name, [, colours]]) => rule(name, colours)).join('')}`)
// The page itself fetches the icon of its tab and its fonts, before any script runs. The icon gets an address of its own for each drawing (Vite adds a part that is made from what is in it), or a browser would keep the one that it knows.
const [, face] = find(names, look.name), [, font] = find(texts, look.text), icon = `/src/icons/${look.icon}`, links = [
  // for browsers that cannot show the drawing, and for the home screen of a phone
  ...(existsSync(root + icon + '.png') ? [`<link rel="icon" type="image/png" sizes="192x192" href="${icon}.png" />`, `<link rel="apple-touch-icon" href="${icon}.png" />`] : []),
  `<link rel="icon" type="image/svg+xml" href="${icon}.svg" />`,
  ...(font ? [`<link href="${font}" rel="stylesheet" />`] : []),
  ...(face ? [`<link id="face-${look.name}" href="${fontAt(face)}" rel="stylesheet" />`] : []),
]
write('index.html', page.replace(/( {4}<!-- from here to the end of the head.*\n)[\s\S]*?(?= {2}<\/head>)/, (_, first) => first + links.map((l) => `    ${l}\n`).join('')))

if (existsSync(out + 'index.html')) rmSync(out, { recursive: true })
await build({ root, base: './', logLevel: 'error', build: { outDir: out, emptyOutDir: true, modulePreload: false, cssCodeSplit: false, rolldownOptions: { output: { format: 'iife', codeSplitting: false, entryFileNames: 'site.js', assetFileNames: '[name][extname]' } } } })
let html = read(out + 'index.html')
  .replace(/<script type="module"[^>]*><\/script>/g, '')
  .replace(/<link rel="stylesheet" crossorigin/g, '<link rel="stylesheet"')
  .replace('</body>', '  <script src="./site.js"></script>\n  </body>')

if (!plain) {
  // the bar runs before the site, so that the page opens with what was chosen last time
  const made = [await build({ root, configFile: false, logLevel: 'error', build: { write: false, lib: { entry: here('bar.js'), formats: ['iife'], name: 'bar' } } })].flat()[0].output[0].code
  html = html.replace('</head>', () => `<style>\n${read(here('bar.css'))}</style>\n  </head>`).replace('  <script src="./site.js">', () => `  <script>\n${made}</script>\n  <script src="./site.js">`)
}
writeFileSync(out + 'index.html', html)
console.log(out + 'index.html')
if (process.argv.includes('--open')) execFile('cmd', ['/c', 'start', '', out + 'index.html'])

import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { automationItems, LINKEDIN_URL, services, UPWORK_URL, words } from '../src/content'
import { find, fontAt, names } from '../src/looks'
import look from '../src/styles/look.css?raw'
import pages from '../src/styles/pages.css?raw'
import chat from './chat.js?raw'
import { Home } from './Home'
import css from './page.css?raw'
import { Project } from './Project'
import { projectPages, type ProjectPage } from './projects'

const SITE = 'https://johnwilfredd-curimo.github.io/portfolio/'
const GITHUB = 'https://github.com/johnwilfredd-curimo'

const attr = (text: string) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
/** React asks for every picture early, with a line before the page. These pages are small enough without. */
const write = (page: ReactNode) => renderToStaticMarkup(page).replace(/^(?:<link rel="preload"[^>]*>)+/, '')
/** facts for search engines, in the words of schema.org */
const facts = (...graph: object[]) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c')}</script>`

const john = {
  '@type': 'Person',
  '@id': `${SITE}#john`,
  name: words.name,
  jobTitle: [words.role, words.also],
  description: words.line,
  url: SITE,
  image: `${SITE}profile.webp`,
  address: { '@type': 'PostalAddress', addressCountry: 'PH' },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Technological Institute of the Philippines' },
  knowsAbout: [...services.map((s) => s.title), 'n8n', 'Make', 'Zapier', 'Python', 'Machine Learning', 'Generative AI'],
  sameAs: [LINKEDIN_URL, UPWORK_URL, GITHUB],
}
const website = { '@type': 'WebSite', '@id': `${SITE}#site`, url: SITE, name: words.name, inLanguage: 'en', author: { '@id': john['@id'] } }

/** What the page of a project takes over from the home page: the look, the icons and the first script. */
function head(index: string) {
  const [html] = index.match(/<html [^>]*>/) ?? [], [theme] = index.match(/<script>[\s\S]*?<\/script>/) ?? [], icons = index.match(/<link rel="(?:apple-touch-)?icon"[^>]*>/g)
  if (!html || !theme || !icons) throw new Error('pages/make.tsx: index.html has no <html …>, no first script or no icon any more.')
  return { html, theme, icons: icons.map((i) => i.replace('href="./', 'href="../')), name: html.match(/data-name="([^"]*)"/)?.[1], tall: Number(html.match(/data-tall="([^"]*)"/)?.[1] ?? 0) }
}

function projectPage(page: ProjectPage, index: string, end: string) {
  const { html, theme, icons, name, tall } = head(index), address = `${SITE}${page.slug}/`, title = `${page.tab} | ${words.name}`
  // the letters of the name on the home page; its own drawing has only those of the name, so then the narrow ones
  const face = find(names, name)?.[1] ?? find(names, 'narrow')![1]!, letters = [...new Set(page.title.toUpperCase() + (page.chat ? '0123456789' : ''))].join('')
  const picture = SITE + automationItems.find((i) => i.name === page.item)!.img.src.replace(/^.*(?=projects\/)/, ''), mark = icons.find((i) => i.includes('svg'))!.match(/href="([^"]*)"/)![1]
  const work = { '@type': 'CreativeWork', '@id': `${address}#work`, url: address, name: page.title, headline: page.tab, description: page.about, image: picture, keywords: page.tools.join(', '), inLanguage: 'en', author: { '@id': john['@id'] }, isPartOf: { '@id': website['@id'] } }
  const trail = { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: words.name, item: SITE }, { '@type': 'ListItem', position: 2, name: page.title, item: address }] }
  return `<!doctype html>
${html}
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${attr(title)}</title>
    <meta name="description" content="${attr(page.about)}" />
    <link rel="canonical" href="${address}" />
    <meta property="og:title" content="${attr(title)}" />
    <meta property="og:description" content="${attr(page.about)}" />
    <meta property="og:type" content="article" />
    <meta property="og:url" content="${address}" />
    <meta property="og:image" content="${SITE}og.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="theme-color" content="#09090b" />
    ${theme}
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500;600&display=swap" rel="stylesheet" />
    <link href="${attr(fontAt({ ...face, text: letters }))}" rel="stylesheet" />
    ${icons.join('\n    ')}
    <style>
:root { --face: '${face.family}'; --weight: ${face.weight}; --wide: ${face.wide?.[tall] ?? 'normal'}; }
${(look + pages + css).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim()}
    </style>
    <script>
      // a phone colours its own bar like the page
      document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue('--night')
    </script>
    ${facts(work, trail, john, website)}
  </head>
  <body>
    ${write(<Project page={page} mark={mark} end={end} />)}${page.chat ? `\n    <script>\n${chat}</script>` : ''}
  </body>
</html>
`
}

/** Everything the plugin writes. index: the home page as Vite has made it. end: "index.html" where the pages are opened from a folder, "" on a server. */
export function make(index: string, end: string) {
  const place = '<div id="root"></div>'
  if (!index.includes(place)) throw new Error('pages/make.tsx: index.html has no empty <div id="root"> any more.')
  const profile = { '@type': 'ProfilePage', '@id': SITE, url: SITE, name: words.name, isPartOf: { '@id': website['@id'] }, mainEntity: { '@id': john['@id'] } }
  const home = index.replace(place, () => `<div id="root">${write(<Home end={end} />)}</div>`).replace('</head>', () => `  ${facts(profile, john, website)}\n  </head>`)
  return {
    'index.html': home,
    ...Object.fromEntries(projectPages.map((p) => [`${p.slug}/index.html`, projectPage(p, index, end)])),
    'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...projectPages.map((p) => `${p.slug}/`)].map((p) => `  <url><loc>${SITE}${p}</loc></url>\n`).join('')}</urlset>\n`,
  }
}

import { automationItems, BOOKING_URL, EMAIL, entries, LINKEDIN_URL, mlItems, services, stats, steps, UPWORK_URL, words, type Item } from '../src/content'
import { toolGroups } from '../src/tools'
import { projectPages } from './projects'

/** without the sign that keeps two parts of a word on one line */
const plain = (text: string) => text.replaceAll('\u2060', '')

function Work({ item, end }: { item: Item; end: string }) {
  const own = projectPages.find((p) => p.item === item.name)
  return (
    <article>
      <h3>{own ? <a href={`./${own.slug}/${end}`}>{item.name}</a> : item.name}</h3>
      {item.group === 'ml' && <p>{item.tag}</p>}
      {item.summary.map((s) => (
        <p key={s}>{s}</p>
      ))}
      {item.run && <p>What one run passes through: {item.run.join(' → ')}</p>}
      {item.tryThis && <p>Try this: {item.tryThis}</p>}
      <p>{item.stack.join(' · ')}</p>
      {item.links.length > 0 && (
        <ul>
          {item.links.map((l) => (
            <li key={l.href}>
              <a href={l.href}>
                {item.name}: {l.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}

/** All the text of the site, for search engines, AI tools and visitors without scripts. With scripts the site takes its place (src/styles/plain.css). */
export function Home({ end }: { end: string }) {
  return (
    <div className="plain">
      <header>
        <h1>{words.name}</h1>
        <p>
          {words.role} & {words.also}
        </p>
        <p>{words.place}</p>
        <p>{words.line}</p>
        <p>{plain(words.hello)}</p>
        <ul>
          {stats.map((s) => (
            <li key={s.label}>
              {s.value} {s.label}
            </li>
          ))}
        </ul>
      </header>
      <section>
        <h2>Automation Projects</h2>
        <p>{words.workNote}</p>
        {automationItems.map((i) => (
          <Work key={i.slug} item={i} end={end} />
        ))}
      </section>
      <section>
        <h2>Machine Learning & Generative AI Projects</h2>
        <p>{words.mlIntro}</p>
        {mlItems.map((i) => (
          <Work key={i.slug} item={i} end={end} />
        ))}
        <p>{words.mlNote}</p>
      </section>
      <section>
        <h2>Services</h2>
        {services.map((s) => (
          <article key={s.title}>
            <h3>{s.title}</h3>
            <p>{s.desc}</p>
          </article>
        ))}
      </section>
      <section>
        <h2>Tools & Technologies</h2>
        {toolGroups.map((g) => (
          <p key={g.label}>
            <strong>{g.label}:</strong> {g.tools.map((t) => t.name).join(', ')}
          </p>
        ))}
      </section>
      <section>
        <h2>My Process</h2>
        <ol>
          {steps.map((s) => (
            <li key={s.num}>
              <strong>{s.title}.</strong> {s.desc}
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h2>Experience & Credentials</h2>
        {entries.map((e) => (
          <article key={e.initials}>
            <h3>{e.name}</h3>
            <p>{e.org}</p>
            {e.initials === 'AH' ? <blockquote>{e.text}</blockquote> : e.text && <p>{e.text}</p>}
            {e.groups?.map((g) => (
              <p key={g.subject}>
                <strong>{g.subject}:</strong> {g.items.map((s) => `${s.name} (${s.by}${s.parts ? `: ${s.parts.join(', ')}` : ''})`).join(', ')}
              </p>
            ))}
          </article>
        ))}
      </section>
      <section>
        <h2>{words.contact}</h2>
        <p>{words.offer}</p>
        <ul>
          {BOOKING_URL && (
            <li>
              <a href={BOOKING_URL}>{words.book}</a>
            </li>
          )}
          <li>
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          </li>
          <li>
            <a href={LINKEDIN_URL}>LinkedIn</a>
          </li>
          <li>
            <a href={UPWORK_URL}>Upwork Profile</a>
          </li>
        </ul>
      </section>
    </div>
  )
}

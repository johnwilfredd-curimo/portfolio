import type { CSSProperties } from 'react'
import { automationItems, tidy, words } from '../src/content'
import { projectPages, type ProjectPage } from './projects'

/** A section title, marked like all the titles of the site. */
function Title({ children }: { children: string }) {
  return (
    <h2>
      <span aria-hidden="true">////// </span>
      {children}
    </h2>
  )
}

/** A chat with the running workflow. The script at the end of the page (chat.js) brings it to life. */
function Chat({ to, hello, asks, hint }: NonNullable<ProjectPage['chat']>) {
  return (
    <section className="chat" data-to={to}>
      <Title>Try it</Title>
      <div className="corners">
        <div className="chat__log" role="log" aria-label="The chat" tabIndex={0}>
          <p className="it">{hello}</p>
          <div className="asks">
            {asks.map((a) => (
              <button key={a} disabled>
                {a}
              </button>
            ))}
          </div>
        </div>
        <form>
          <input aria-label="Your message" placeholder="Write a message" maxLength={300} autoComplete="off" enterKeyHint="send" disabled />
          <button className="corners" disabled>
            Send
          </button>
        </form>
      </div>
      <p className="note">{hint}</p>
      <noscript>
        <p>The chat needs JavaScript.</p>
      </noscript>
    </section>
  )
}

/** The body of a project's own page. It stands one folder below the home page. end: "index.html" where no server adds it. */
export function Project({ page, mark, end }: { page: ProjectPage; mark: string; end: string }) {
  const item = automationItems.find((i) => i.name === page.item)
  if (!item) throw new Error(`pages/projects.ts names "${page.item}", but src/content.ts has no project with that name.`)
  const home = `../${end}`
  const pictures = [{ img: item.img, alt: item.alt, caption: page.caption }, ...(page.more ?? [])].map(({ img, alt, caption }, i) => {
    const src = img.src.replace(/^.*(?=projects\/)/, '../'), first = i === 0 && !page.chat
    return (
      <figure key={src}>
        <a href={src} className="corners" aria-label="The picture in full size">
          <img src={src} width={img.width} height={img.height} alt={alt} loading={first ? undefined : 'lazy'} fetchPriority={first ? 'high' : undefined} />
        </a>
        <figcaption>{caption}</figcaption>
      </figure>
    )
  })
  return (
    <div className="page" style={{ '--hue': page.hue } as CSSProperties}>
      <header>
        <a href={home}>
          <img src={mark} width="30" height="30" alt="" />
          {words.name}
        </a>
        <a href={`${home}#work`} className="corners">
          All projects
        </a>
      </header>
      <main>
        <h1>{page.title}</h1>
        <div className="first">
          <div className="intro">
            <p className="line">{page.line}</p>
            <p className="tools">{tidy(page.tools.join(' · '))}</p>
            <p className="note">{page.note}</p>
          </div>
          {page.chat ? <Chat {...page.chat} /> : pictures}
          <section>
            <Title>{page.heading ?? 'What happens'}</Title>
            <ol>
              {page.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </section>
          {page.chat && pictures}
        </div>
        <div className="more">
          {page.care && (
            <section>
              <Title>{page.care.title}</Title>
              <dl>
                {page.care.rows.map(([what, then]) => (
                  <div key={what}>
                    <dt>{what}</dt>
                    <dd>{then}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          <section>
            <Title>Want something like this?</Title>
            <p>Write to me where you found this link, and tell me how you do it today.</p>
            <nav aria-label="More projects">
              <a href={`${home}#work`} className="corners">
                All projects
              </a>
              {projectPages
                .filter((p) => p !== page)
                .map((p) => (
                  <a key={p.slug} href={`../${p.slug}/${end}`}>
                    {p.title}
                  </a>
                ))}
            </nav>
          </section>
        </div>
      </main>
    </div>
  )
}

import { runnerImport, type Plugin, type ResolvedConfig } from 'vite'

/**
 * Search engines and AI tools often read a page without running its scripts, and without scripts this site is empty.
 * So every build also writes: the text of the site into index.html, a page for each project in projects.ts, a sitemap, and a few facts about John.
 */
export function readable(): Plugin {
  let config: ResolvedConfig
  return {
    name: 'readable-pages',
    apply: 'build',
    enforce: 'post',
    configResolved(resolved) {
      config = resolved
    },
    async generateBundle(_, bundle) {
      const index = bundle['index.html']
      // the bar of the style lab is built with the same files, but it has no page
      if (index?.type !== 'asset') return
      const { root, base } = config
      const { module } = await runnerImport<{ make: (index: string, end: string) => Record<string, string> }>(`${root}/pages/make.tsx`, { root, base, configFile: false, logLevel: 'error' })
      const { 'index.html': home, ...others } = module.make(String(index.source), base.startsWith('.') ? 'index.html' : '')
      index.source = home
      for (const [fileName, source] of Object.entries(others)) this.emitFile({ type: 'asset', fileName, source })
    },
  }
}

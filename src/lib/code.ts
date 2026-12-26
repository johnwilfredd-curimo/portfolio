import { createContext, useSyncExternalStore } from 'react'

/* The words of the page as a program would say them, while data-text="code" stands on <html> (see looks.ts).
   <Decode as="const CONSTANT_CASE = ["> says how: one of the names below stands for the words, the rest is written around them. */

const words = (text: string) => text.replaceAll('&', 'and').replace(/[^\p{L}\p{N} ]/gu, '').trim().split(/\s+/)
const pascal = (text: string) => words(text).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('')
/** Some words stand behind a // on the plain page already. */
const bare = (text: string) => text.replace(/^\/\/ /, '')
const cases: Record<string, (text: string) => string> = {
  // a long one may break after each line below
  CONSTANT_CASE: (t) => words(t).join('_\u200b').toUpperCase(),
  PascalCase: pascal,
  camelCase: (t) => pascal(t).replace(/^./, (c) => c.toLowerCase()),
  "'text'": (t) => `'${bare(t)}'`,
  '"text"': (t) => `"${bare(t)}"`,
}

/** What stands before the words, the words, and what stands after them. */
export function written(as: string, text: string): [before: string, words: string, after: string] {
  const [before, how, after] = as.split(/(CONSTANT_CASE|PascalCase|camelCase|'text'|"text")/)
  return [before, cases[how](text), after]
}

const root = document.documentElement
const watch = (f: () => void) => {
  const eye = new MutationObserver(f)
  eye.observe(root, { attributes: true, attributeFilter: ['data-text'] })
  return () => eye.disconnect()
}
/** Are the words written as code? The page asks once, and tells every part of it through this. */
export const Coded = createContext(false)
export const useCoded = () => useSyncExternalStore(watch, () => root.dataset.text === 'code')

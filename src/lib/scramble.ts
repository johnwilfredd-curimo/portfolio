/* A line may break after these, so they would move words to another line. */
const calmer: Record<string, string> = { '|': '~', '}': '{', '?': '=', '\u007f': '~' }

/** The sign some places further on in the table of characters: words look as if they were in another language. In a font where all signs are equally wide, nothing moves. */
export function shifted(char: string, by: number) {
  if (by <= 0 || !/[a-z0-9]/i.test(char)) return char
  const sign = String.fromCharCode(char.charCodeAt(0) + by)
  return calmer[sign] ?? sign
}

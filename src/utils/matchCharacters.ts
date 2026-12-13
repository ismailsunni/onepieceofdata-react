import type { Character } from '../types/character'

/**
 * Characters whose name contains the query, best match first: exact name,
 * then name starting with it, then a word starting with it, then anywhere.
 */
export function matchCharacters(
  characters: Character[],
  query: string,
  limit = 50
): Character[] {
  const q = query.toLowerCase().trim()
  if (!q) return []
  const score = (name: string) =>
    name === q
      ? 0
      : name.startsWith(q)
        ? 1
        : name.split(/[\s.'-]+/).some((w) => w.startsWith(q))
          ? 2
          : 3
  return characters
    .flatMap((c) => {
      const name = c.name?.toLowerCase()
      return name?.includes(q) ? [{ c, s: score(name) }] : []
    })
    .sort((a, b) => a.s - b.s)
    .slice(0, limit)
    .map(({ c }) => c)
}

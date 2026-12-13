import type { Character } from '../types/character'

/** Only the closest TOP characters get a rank: TOP is the nearest, 1 the TOP-th. */
export const TOP = 100

export interface Target {
  answer: string
  /** Similarity to the answer, −100–100, for every guessable character. */
  sims: Map<string, number>
  /** The TOP nearest characters, nearest first (answer excluded). */
  order: string[]
  rank: Map<string, number>
  /** Similarity of the 1st, 10th and TOP-th nearest. */
  marks: number[]
}

export const isGuessable = (c: Character) =>
  !!c.name && c.is_likely_character !== false && !!c.chapter_list?.length

/**
 * Correlation (phi) of chapter appearances: do two characters appear together
 * more than chance? Characters in nearly every chapter, like the Straw Hats,
 * carry little signal, so they don't crowd every answer's top ranks.
 */
export function buildTarget(characters: Character[], answerId: string): Target {
  const answer = characters.find((c) => c.id === answerId)!
  const chapters = new Set(answer.chapter_list)
  const total = new Set(characters.flatMap((c) => c.chapter_list ?? [])).size
  const a = chapters.size
  const sims = new Map<string, number>()
  for (const c of characters) {
    const list = c.chapter_list ?? []
    if (!list.length) continue
    const shared = list.filter((ch) => chapters.has(ch)).length
    const g = list.length
    const spread = Math.sqrt(a * g * (total - a) * (total - g))
    sims.set(c.id, spread ? (100 * (shared * total - a * g)) / spread : 0)
  }
  const order = [...sims.keys()]
    .filter((id) => id !== answerId)
    .sort((a, b) => sims.get(b)! - sims.get(a)!)
    .slice(0, TOP)
  return {
    answer: answerId,
    sims,
    order,
    rank: new Map(order.map((id, i) => [id, TOP - i])),
    marks: [order[0], order[9], order[TOP - 1]].map((id) => sims.get(id) ?? 0),
  }
}

/** A character halfway between the best guess so far and the answer. */
export function hintFor(t: Target, guessed: string[]): string | null {
  const best = Math.max(0, ...guessed.map((id) => t.rank.get(id) ?? 0))
  let r = Math.ceil((best + TOP) / 2)
  while (r < TOP && guessed.includes(t.order[TOP - r])) r++
  return r < TOP ? t.order[TOP - r] : null
}

/** Guess counts are grouped for the stats distribution. */
const BUCKETS = [5, 10, 15, 20, 30, 50]
export const BUCKET_LABELS = [
  ...BUCKETS.map((n, i) => `${i ? BUCKETS[i - 1] + 1 : 1}–${n}`),
  `${BUCKETS[BUCKETS.length - 1] + 1}+`,
]
export const bucketOf = (guesses: number) =>
  BUCKETS.findIndex((n) => guesses <= n) + 1 || BUCKETS.length + 1

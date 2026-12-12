import type { Character } from '../types/character'
import { rng, seedFrom } from './poneglyphService'

/** One name per length: 4…10 letters, then one of 11+ (pooled under XL). */
export const XL = 11
export const LENS = [4, 5, 6, 7, 8, 9, 10, XL]
export const TIME = 30
const TIERS = ['S', 'A', 'B']

export interface Entry {
  word: string
  characterId: string
  name: string
}

export interface Pool {
  byLen: Map<number, Entry[]>
  valid: Set<string>
}

export interface Round extends Entry {
  tiles: string[]
}

export interface Result {
  ok: boolean
  t?: number // seconds taken
  hint?: boolean
  pass?: boolean
}

/** Name parts (e.g. MONKEY, LUFFY) of well-known characters, grouped by length. */
export function buildPool(characters: Character[]): Pool {
  const seen = new Map<string, Entry & { rank: number }>()
  for (const c of characters) {
    const tier = TIERS.indexOf(c.importance_tier ?? '')
    if (!c.name || tier < 0) continue
    const rank = tier * 1e6 - (c.appearance_count ?? 0)
    for (const part of c.name.normalize('NFD').split(/[^A-Za-z]+/)) {
      const word = part.toUpperCase()
      if (word.length < LENS[0]) continue
      const prev = seen.get(word)
      if (!prev || rank < prev.rank)
        seen.set(word, { word, characterId: c.id, name: c.name, rank })
    }
  }
  const byLen = new Map<number, Entry[]>()
  const sorted = [...seen.values()].sort((a, b) => a.word.localeCompare(b.word))
  for (const { word, characterId, name } of sorted) {
    const n = Math.min(word.length, XL)
    byLen.set(n, [...(byLen.get(n) ?? []), { word, characterId, name }])
  }
  return { byLen, valid: new Set(seen.keys()) }
}

/** Shuffled letters that don't spell `avoid` words (tries a few times). */
export function shuffle(
  letters: string[],
  rand: () => number,
  avoid: (s: string) => boolean
): string[] {
  let a = [...letters]
  for (let n = 0; n < 50; n++) {
    a = [...letters]
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    if (!avoid(a.join(''))) break
  }
  return a
}

/** The rounds for a seed: one name per length that has any names. */
export function pickRounds(pool: Pool, seed: string | number): Round[] {
  const rand = rng(typeof seed === 'string' ? seedFrom(seed) : seed)
  return LENS.flatMap((n) => {
    const list = pool.byLen.get(n)
    if (!list?.length) return []
    const e = list[Math.floor(rand() * list.length)]
    return [
      { ...e, tiles: shuffle([...e.word], rand, (s) => pool.valid.has(s)) },
    ]
  })
}

/** Share square: speed for a found name, round when the hint was used. */
export function resultEmoji(r: Result): string {
  const pair = r.pass
    ? '⬜⚪'
    : !r.ok
      ? '🟥🔴'
      : r.t! < 10
        ? '🟩🟢'
        : r.t! < 20
          ? '🟨🟡'
          : '🟧🟠'
  return [...pair][r.hint ? 1 : 0]
}

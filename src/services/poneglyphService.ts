import type { Character } from '../types/character'

export const SIZE = 7
export const SPARE_SWAPS = 6
const TIERS = ['S', 'A', 'B', 'C', 'D']

export const LEVELS = [
  { id: 'east-blue', label: 'East Blue', tiers: TIERS.slice(0, 3) },
  { id: 'grand-line', label: 'Grand Line', tiers: TIERS.slice(0, 4) },
  { id: 'new-world', label: 'New World', tiers: TIERS },
] as const
export type Level = (typeof LEVELS)[number]['id']
const TARGET_WORDS = 6

export interface PuzzleWord {
  word: string
  cells: number[]
  characterId: string
  name: string
}

export interface Puzzle {
  solution: (string | null)[]
  start: (string | null)[]
  words: PuzzleWord[]
  /** Swaps needed to solve, as found by a greedy solver. */
  par: number
}

export type TileColor = 'green' | 'yellow' | 'gray'

interface Entry {
  word: string
  characterId: string
  name: string
}

/** Name parts (e.g. MONKEY, LUFFY) of characters in the given tiers, 3–7 letters. */
export function buildWordPool(
  characters: Character[],
  tiers: readonly string[] = LEVELS[0].tiers
): Entry[] {
  const pool = new Map<string, Entry & { rank: number }>()
  for (const c of characters) {
    const tier = TIERS.indexOf(c.importance_tier ?? '')
    if (!c.name || !tiers.includes(TIERS[tier])) continue
    const rank = tier * 1e6 - (c.appearance_count ?? 0)
    for (const part of c.name.normalize('NFD').split(/[^A-Za-z]+/)) {
      const word = part.toUpperCase()
      if (word.length < 3 || word.length > SIZE) continue
      const prev = pool.get(word)
      if (!prev || rank < prev.rank)
        pool.set(word, { word, characterId: c.id, name: c.name, rank })
    }
  }
  return [...pool.values()]
    .map(({ word, characterId, name }) => ({ word, characterId, name }))
    .sort((a, b) => a.word.localeCompare(b.word))
}

/** mulberry32: small deterministic PRNG so a seed always gives the same puzzle. */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function seedFrom(text: string): number {
  let h = 0x811c9dc5
  for (const ch of text) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h
}

/** Cells for a word at (r, c) going across or down, or null if it breaks crossword rules. */
function place(
  grid: (string | null)[],
  dirs: number[],
  word: string,
  r: number,
  c: number,
  down: boolean,
  first: boolean
): number[] | null {
  const [dr, dc] = down ? [1, 0] : [0, 1]
  const endR = r + dr * (word.length - 1)
  const endC = c + dc * (word.length - 1)
  if (endR >= SIZE || endC >= SIZE) return null
  const at = (rr: number, cc: number) =>
    rr < 0 || cc < 0 || rr >= SIZE || cc >= SIZE ? null : grid[rr * SIZE + cc]
  if (at(r - dr, c - dc) || at(endR + dr, endC + dc)) return null
  const bit = down ? 2 : 1
  const cells: number[] = []
  let crossings = 0
  for (let i = 0; i < word.length; i++) {
    const rr = r + dr * i
    const cc = c + dc * i
    const idx = rr * SIZE + cc
    if (grid[idx]) {
      if (grid[idx] !== word[i] || dirs[idx] & bit) return null
      crossings++
    } else if (at(rr + dc, cc + dr) || at(rr - dc, cc - dr)) return null
    cells.push(idx)
  }
  if (first ? crossings > 0 : crossings === 0 || crossings === word.length)
    return null
  return cells
}

function buildGrid(pool: Entry[], rand: () => number) {
  const grid: (string | null)[] = Array(SIZE * SIZE).fill(null)
  const dirs: number[] = Array(SIZE * SIZE).fill(0)
  const words: PuzzleWord[] = []
  const add = (e: Entry, cells: number[], down: boolean) => {
    cells.forEach((idx, i) => {
      grid[idx] = e.word[i]
      dirs[idx] |= down ? 2 : 1
    })
    words.push({ ...e, cells })
  }

  const long = pool.filter((e) => e.word.length >= 5)
  const first = long[Math.floor(rand() * long.length)]
  const row = 1 + Math.floor(rand() * (SIZE - 2))
  const col = Math.floor(rand() * (SIZE - first.word.length + 1))
  add(first, place(grid, dirs, first.word, row, col, false, true)!, false)

  for (let tries = 0; tries < 400 && words.length < TARGET_WORDS; tries++) {
    const e = pool[Math.floor(rand() * pool.length)]
    if (words.some((w) => w.word === e.word)) continue
    const options: [number[], boolean][] = []
    for (const down of [false, true])
      for (let r = 0; r < SIZE; r++)
        for (let c = 0; c < SIZE; c++) {
          const cells = place(grid, dirs, e.word, r, c, down, false)
          if (cells) options.push([cells, down])
        }
    if (options.length) {
      const [cells, down] = options[Math.floor(rand() * options.length)]
      add(e, cells, down)
    }
  }
  return { grid, words }
}

/** Swaps a greedy solver needs: fix two tiles per swap where possible, else one. */
export function countSwaps(
  start: (string | null)[],
  solution: (string | null)[]
): number {
  const g = [...start]
  let swaps = 0
  for (;;) {
    const wrong = g.flatMap((l, i) => (l && l !== solution[i] ? [i] : []))
    if (!wrong.length) return swaps
    const i = wrong[0]
    const j =
      wrong.find((k) => g[k] === solution[i] && g[i] === solution[k]) ??
      wrong.find((k) => g[k] === solution[i])!
    ;[g[i], g[j]] = [g[j], g[i]]
    swaps++
  }
}

export function generatePuzzle(pool: Entry[], seed: number): Puzzle {
  const rand = rng(seed)
  let best = buildGrid(pool, rand)
  for (let i = 0; i < 30 && best.words.length < TARGET_WORDS; i++) {
    const next = buildGrid(pool, rand)
    if (next.words.length > best.words.length) best = next
  }
  const solution = best.grid
  const cells = solution.flatMap((l, i) => (l ? [i] : []))

  // Keep about a fifth of the tiles in place, shuffle the rest
  const movable = cells.filter(() => rand() > 0.2)
  let start = solution
  for (let i = 0; i < 20; i++) {
    const letters = movable.map((idx) => solution[idx]!)
    for (let k = letters.length - 1; k > 0; k--) {
      const j = Math.floor(rand() * (k + 1))
      ;[letters[k], letters[j]] = [letters[j], letters[k]]
    }
    start = [...solution]
    movable.forEach((idx, k) => (start[idx] = letters[k]))
    const wrong = cells.filter((idx) => start[idx] !== solution[idx]).length
    if (wrong >= movable.length * 0.8) break
  }
  return {
    solution,
    start,
    words: best.words,
    par: countSwaps(start, solution),
  }
}

/** Green: right place. Yellow: belongs elsewhere in a word through this tile. */
export function tileColors(
  grid: (string | null)[],
  puzzle: Puzzle
): (TileColor | null)[] {
  const colors: (TileColor | null)[] = grid.map((l, i) =>
    !l ? null : l === puzzle.solution[i] ? 'green' : 'gray'
  )
  for (const { cells } of puzzle.words) {
    const open = cells.filter((i) => colors[i] !== 'green')
    const left = open.map((i) => puzzle.solution[i])
    for (const i of open) {
      const k = left.indexOf(grid[i])
      if (k < 0) continue
      left.splice(k, 1)
      colors[i] = 'yellow'
    }
  }
  return colors
}

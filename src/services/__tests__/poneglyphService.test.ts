import { describe, expect, it } from 'vitest'
import type { Character } from '../../types/character'
import {
  LEVELS,
  SIZE,
  buildWordPool,
  countSwaps,
  generatePuzzle,
  tileColors,
} from '../poneglyphService'

const names = [
  'Monkey D. Luffy',
  'Roronoa Zoro',
  'Nami',
  'Usopp',
  'Vinsmoke Sanji',
  'Tony Tony Chopper',
  'Nico Robin',
  'Franky',
  'Brook',
  'Jinbe',
  'Shanks',
  'Buggy',
  'Kaido',
  'Marco',
  'Crocodile',
  'Arlong',
]
const characters = names.map(
  (name, i) =>
    ({
      id: `c${i}`,
      name,
      importance_tier: 'S',
      appearance_count: 100 - i,
    }) as Character
)

describe('poneglyphService', () => {
  const pool = buildWordPool(characters)

  it('builds a pool of name parts within the grid size', () => {
    const words = pool.map((e) => e.word)
    expect(words).toContain('LUFFY')
    expect(words).toContain('MONKEY')
    expect(words).not.toContain('D')
    expect(words).not.toContain('CROCODILE')
  })

  it('adds lower tiers only at harder levels', () => {
    const extra = [
      { id: 'x', name: 'Kuina', importance_tier: 'C' } as Character,
    ]
    const words = (tiers: readonly string[]) =>
      buildWordPool([...characters, ...extra], tiers).map((e) => e.word)
    expect(words(LEVELS[0].tiers)).not.toContain('KUINA')
    expect(words(LEVELS[1].tiers)).toContain('KUINA')
  })

  it('generates the same puzzle for the same seed', () => {
    expect(generatePuzzle(pool, 42)).toEqual(generatePuzzle(pool, 42))
  })

  it('places every word on the grid and scrambles the same letters', () => {
    const p = generatePuzzle(pool, 7)
    expect(p.solution).toHaveLength(SIZE * SIZE)
    for (const w of p.words)
      expect(w.cells.map((i) => p.solution[i]).join('')).toBe(w.word)
    const sorted = (g: (string | null)[]) => g.filter(Boolean).sort()
    expect(sorted(p.start)).toEqual(sorted(p.solution))
    expect(countSwaps(p.start, p.solution)).toBe(p.par)
  })

  it('colours a solved grid all green', () => {
    const p = generatePuzzle(pool, 3)
    expect(
      tileColors(p.solution, p).every((c) => c === null || c === 'green')
    ).toBe(true)
  })

  it('marks a letter yellow when it belongs elsewhere in its word', () => {
    const p = generatePuzzle(pool, 5)
    const [a, ...rest] = p.words[0].cells
    const b = rest.find((i) => p.solution[i] !== p.solution[a])!
    const grid = [...p.solution]
    ;[grid[a], grid[b]] = [grid[b], grid[a]]
    const colors = tileColors(grid, p)
    expect(colors[a]).toBe('yellow')
    expect(colors[b]).toBe('yellow')
  })
})

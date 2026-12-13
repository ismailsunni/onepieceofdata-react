import { describe, expect, it } from 'vitest'
import type { Character } from '../../types/character'
import { matchCharacters } from '../matchCharacters'

const chars = ['Fake Nami', 'Nami', 'Namiu', 'Kanami', 'Usopp'].map(
  (name, i) => ({ id: `c${i}`, name }) as Character
)
const names = (q: string) => matchCharacters(chars, q).map((c) => c.name)

describe('matchCharacters', () => {
  it('puts the exact name first, then prefix, word and substring matches', () => {
    expect(names('nami')).toEqual(['Nami', 'Namiu', 'Fake Nami', 'Kanami'])
  })

  it('ignores case and spaces, and returns nothing for an empty query', () => {
    expect(names('  USOPP ')).toEqual(['Usopp'])
    expect(names(' ')).toEqual([])
  })
})

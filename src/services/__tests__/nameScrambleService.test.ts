import { describe, expect, it } from 'vitest'
import type { Character } from '../../types/character'
import {
  buildPool,
  pickRounds,
  resultEmoji,
  shuffle,
} from '../nameScrambleService'

const characters = [
  ['Monkey D. Luffy', 'S'],
  ['Donquixote Doflamingo', 'A'],
  ['Bartholomew Kuma', 'B'],
  ['Nami', 'C'],
].map(
  ([name, tier], i) =>
    ({ id: `c${i}`, name, importance_tier: tier }) as Character
)

describe('nameScrambleService', () => {
  const pool = buildPool(characters)

  it('pools name parts of tiers S–B by length, 11+ grouped', () => {
    expect(pool.byLen.get(5)?.map((e) => e.word)).toEqual(['LUFFY'])
    expect(pool.byLen.get(11)?.map((e) => e.word)).toEqual(['BARTHOLOMEW'])
    expect(pool.valid.has('NAMI')).toBe(false)
  })

  it('picks the same rounds for the same seed, one per available length', () => {
    const a = pickRounds(pool, 'day')
    expect(pickRounds(pool, 'day')).toEqual(a)
    // NAMI is tier C; DONQUIXOTE and DOFLAMINGO share length 10
    expect(a.map((r) => r.word.length)).toEqual([4, 5, 6, 10, 11])
    for (const r of a) {
      expect([...r.tiles].sort()).toEqual([...r.word].sort())
      expect(r.tiles.join('')).not.toBe(r.word)
    }
  })

  it('shuffles away from words to avoid', () => {
    // First try leaves AB as is (avoided), the second swaps it
    let calls = 0
    const rand = () => (calls++ ? 0 : 0.9)
    expect(shuffle([...'AB'], rand, (s) => s === 'AB').join('')).toBe('BA')
    expect(calls).toBe(2)
  })

  it('scores by speed and marks hints', () => {
    expect(resultEmoji({ ok: true, t: 5 })).toBe('🟩')
    expect(resultEmoji({ ok: true, t: 25, hint: true })).toBe('🟠')
    expect(resultEmoji({ ok: false })).toBe('🟥')
    expect(resultEmoji({ ok: false, pass: true })).toBe('⬜')
  })
})

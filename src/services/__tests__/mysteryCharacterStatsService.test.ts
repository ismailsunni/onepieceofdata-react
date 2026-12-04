import { beforeEach, describe, expect, it } from 'vitest'
import { saveMysteryResult } from '../mysteryCharacterStatsService'

describe('saveMysteryResult', () => {
  beforeEach(() => localStorage.clear())

  it('keeps the lowest score as best by default', () => {
    saveMysteryResult('daily', 3, 'k')
    expect(saveMysteryResult('daily', 2, 'k').isNewBest).toBe(true)
    expect(saveMysteryResult('daily', 5, 'k').stats.bestGuesses).toBe(2)
  })

  it('keeps the highest score as best when higherIsBetter', () => {
    saveMysteryResult('daily', 3, 'k', 7, true)
    expect(saveMysteryResult('daily', 2, 'k', 7, true).isNewBest).toBe(false)
    const { stats, isNewBest } = saveMysteryResult('daily', 6, 'k', 7, true)
    expect(isNewBest).toBe(true)
    expect(stats.bestGuesses).toBe(6)
    expect(stats.distribution).toEqual([0, 1, 1, 0, 0, 1, 0])
  })

  it('counts a loss and resets the streak', () => {
    saveMysteryResult('daily', 4, 'k', 7, true)
    const { stats } = saveMysteryResult('daily', null, 'k', 7, true)
    expect(stats).toMatchObject({ played: 2, wins: 1, currentStreak: 0 })
  })
})

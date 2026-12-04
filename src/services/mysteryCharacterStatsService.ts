import { MAX_GUESSES } from './mysteryCharacterService'

const STORAGE_KEY = 'opod-mystery-character-stats'

export type MysteryMode = 'daily' | 'practice'

export interface MysteryStats {
  played: number
  wins: number
  currentStreak: number
  bestStreak: number
  bestGuesses: number // best winning score (fewest guesses by default); 0 = no win yet
  distribution: number[] // wins by guess count, index 0 = 1 guess
}

const empty = (size = MAX_GUESSES): MysteryStats => ({
  played: 0,
  wins: 0,
  currentStreak: 0,
  bestStreak: 0,
  bestGuesses: 0,
  distribution: Array(size).fill(0),
})

function loadAll(key: string): Partial<Record<MysteryMode, MysteryStats>> {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '{}')
  } catch {
    return {}
  }
}

export function loadMysteryStats(
  mode: MysteryMode,
  key = STORAGE_KEY,
  size = MAX_GUESSES
): MysteryStats {
  return { ...empty(size), ...loadAll(key)[mode] }
}

/**
 * Record a finished game; `guesses` is the winning score (1-based), or null for a loss.
 * `higherIsBetter` flips which score counts as the best (e.g. swaps left).
 */
export function saveMysteryResult(
  mode: MysteryMode,
  guesses: number | null,
  key = STORAGE_KEY,
  size = MAX_GUESSES,
  higherIsBetter = false
): { stats: MysteryStats; isNewBest: boolean } {
  const all = loadAll(key)
  const s = { ...empty(size), ...all[mode] }
  const isNewBest =
    guesses !== null &&
    (s.bestGuesses === 0 ||
      (higherIsBetter ? guesses > s.bestGuesses : guesses < s.bestGuesses))

  s.played += 1
  if (guesses !== null) {
    s.wins += 1
    s.currentStreak += 1
    s.bestStreak = Math.max(s.bestStreak, s.currentStreak)
    s.distribution = s.distribution.map((n, i) =>
      i === guesses - 1 ? n + 1 : n
    )
    if (isNewBest) s.bestGuesses = guesses
  } else {
    s.currentStreak = 0
  }

  all[mode] = s
  try {
    localStorage.setItem(key, JSON.stringify(all))
  } catch {
    // storage unavailable
  }
  return { stats: s, isNewBest }
}

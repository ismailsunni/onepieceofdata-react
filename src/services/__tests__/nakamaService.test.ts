import { describe, expect, it } from 'vitest'
import type { Character } from '../../types/character'
import {
  BUCKET_LABELS,
  TOP,
  bucketOf,
  buildTarget,
  hintFor,
} from '../nakamaService'

const chars = (n: number) =>
  Array.from(
    { length: n },
    (_, i) =>
      ({
        id: `c${i}`,
        name: `C${i}`,
        // c0 is the answer; c1 shares most chapters with it, c(n-1) the fewest
        chapter_list:
          i === 0
            ? [1, 2, 3, 4]
            : [1, 2, 3, 4].slice(0, 4 - (i % 4)).concat(100 + i),
      }) as Character
  )

describe('nakamaService', () => {
  it('ranks characters by shared chapters, nearest highest', () => {
    const t = buildTarget(chars(5), 'c0')
    expect(t.sims.get('c0')).toBeCloseTo(100)
    expect(t.order[0]).toBe('c4')
    expect(t.rank.get('c4')).toBe(TOP)
    expect(t.order).not.toContain('c0')
  })

  it('ranks a co-star above a character who is in every chapter', () => {
    const ch = (from: number, to: number) =>
      Array.from({ length: to - from + 1 }, (_, i) => from + i)
    const t = buildTarget(
      [
        { id: 'answer', name: 'A', chapter_list: ch(1, 10) },
        { id: 'everywhere', name: 'E', chapter_list: ch(1, 100) },
        { id: 'costar', name: 'C', chapter_list: [...ch(1, 8), 50, 60] },
      ] as Character[],
      'answer'
    )
    expect(t.order[0]).toBe('costar')
    expect(t.sims.get('costar')!).toBeGreaterThan(t.sims.get('everywhere')!)
  })

  it('hints halfway between the best guess and the answer', () => {
    const t = buildTarget(chars(TOP + 20), 'c0')
    const hint = hintFor(t, [])
    expect(t.rank.get(hint!)).toBe(TOP / 2)
    expect(hintFor(t, [hint!])).not.toBe(hint)
  })

  it('buckets guess counts for the stats', () => {
    expect(bucketOf(1)).toBe(1)
    expect(bucketOf(10)).toBe(2)
    expect(bucketOf(500)).toBe(BUCKET_LABELS.length)
    expect(BUCKET_LABELS[0]).toBe('1–5')
    expect(BUCKET_LABELS[BUCKET_LABELS.length - 1]).toBe('51+')
  })
})

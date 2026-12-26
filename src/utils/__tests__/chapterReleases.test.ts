import { describe, it, expect } from 'vitest'
import {
  addDays,
  forecastReleases,
  scheduleYears,
  toChapterReleases,
} from '../chapterReleases'

// Weekly chapters from 2026 Issue 1 (Monday 2025-12-01), then `lastJump`
const history = (weeks: number, lastJump: string) =>
  toChapterReleases(
    Array.from({ length: weeks }, (_, i) => ({
      number: 100 + i,
      jump: i === weeks - 1 ? lastJump : `2026 Issue ${i + 1}`,
      date: addDays('2025-12-01', i * 7),
    })),
    [{ arc_id: 'a', title: 'A', start_chapter: 1, end_chapter: 105 }],
    []
  )

describe('forecastReleases', () => {
  it('forecasts five chapters, all on Mondays', () => {
    const { schedule } = forecastReleases(history(20, '2026 Issue 20'))!
    expect(schedule.filter((e) => e.type === 'chapter')).toHaveLength(5)
    for (const e of schedule) expect(new Date(e.date).getUTCDay()).toBe(1)
  })

  it('skips the magazine-less week after a double issue', () => {
    const forecast = forecastReleases(history(20, '2026 Issue 20-21'))!
    expect(forecast.schedule[0]).toMatchObject({
      issue: 22,
      date: addDays(forecast.latest.date, 14),
    })
  })

  it('returns null without enough data', () => {
    expect(forecastReleases([])).toBeNull()
    expect(forecastReleases(history(3, '2026 Issue 3'))).toBeNull()
  })
})

describe('toChapterReleases', () => {
  it('parses the issue and finds the arc', () => {
    const [first] = history(20, '2026 Issue 20')
    expect(first).toMatchObject({ year: 2026, issue: 1, arcId: 'a' })
  })
})

describe('scheduleYears', () => {
  it.each([
    ['2026-10-31', '2026'],
    ['2026-11-01', '2026–2027'],
    ['2026-12-31', '2026–2027'],
    ['2027-01-01', '2027'],
  ])('%s → %s', (date, label) => expect(scheduleYears(date)).toBe(label))
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act } from '@testing-library/react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { ReleaseSummary } from '../ReleaseSummary'
import {
  daysAwayLabel,
  weekStatus,
  type ReleaseForecast,
} from '../../../utils/chapterReleases'

const entry = { issueEnd: null, year: 2027 }
const forecast = {
  latest: { number: 1202, date: '2026-12-21' },
  schedule: [
    {
      ...entry,
      type: 'chapter',
      chapterNum: 1203,
      issue: 5,
      date: '2027-01-04',
    },
    { ...entry, type: 'break', issue: 6, date: '2027-01-11' },
    {
      ...entry,
      type: 'chapter',
      chapterNum: 1204,
      issue: 7,
      date: '2027-01-18',
    },
  ],
} as ReleaseForecast

describe('daysAwayLabel', () => {
  it.each([
    ['2026-12-28', '2026-12-26', '~2d'],
    ['2027-01-05', '2026-12-26', '~10d'],
    ['2026-12-27', '2026-12-26', 'Tomorrow'],
    ['2026-12-26', '2026-12-26', 'Today'],
    ['2026-12-25', '2026-12-26', 'Date passed'],
  ])('%s seen on %s → %s', (date, today, label) =>
    expect(daysAwayLabel(date, today)).toBe(label)
  )
})

describe('weekStatus', () => {
  it.each([
    ['2026-12-27', 'chapter 1202 is out'],
    ['2026-12-28', 'break'],
    ['2027-01-10', 'chapter 1203 expected'],
    ['2027-01-13', 'break'],
    ['2027-06-01', 'no estimate'],
    [null, 'no chapter expected between December 21, 2026 and January 4, 2027'],
  ])('%s → %s', (today, text) =>
    expect(weekStatus(forecast, today)).toContain(text)
  )
})

describe('ReleaseSummary', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }))
  afterEach(() => vi.useRealTimers())

  const app = (
    <MemoryRouter>
      <ReleaseSummary forecast={forecast} />
    </MemoryRouter>
  )

  it('hydrates without mismatch, then follows the visitor date', async () => {
    vi.setSystemTime(new Date(2026, 11, 26, 12))
    const root = document.createElement('div')
    root.innerHTML = renderToString(app)
    expect(root.textContent).toContain('chapter 1203')
    expect(root.textContent).toContain('January 4, 2027')
    expect(root.textContent).not.toContain('This week')

    vi.setSystemTime(new Date(2027, 0, 12, 23, 59))
    const onRecoverableError = vi.fn()
    await act(async () => {
      hydrateRoot(root, app, { onRecoverableError })
    })
    expect(onRecoverableError).not.toHaveBeenCalled()
    expect(root.textContent).toContain('chapter 1204')
    expect(root.textContent).toContain('This week: break')
  })
})

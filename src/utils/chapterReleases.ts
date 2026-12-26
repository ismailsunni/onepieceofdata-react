// Release history and forecast. Free of Supabase and browser imports: also
// used at build time by the SEO model.

/** Chapter release data for calendar view */
export interface ChapterRelease {
  number: number
  jump: string | null
  date: string | null
  year: number | null
  issue: number | null
  issueEnd: number | null // For double issues like "37-38"
  arcId: string | null
  arcTitle: string | null
  sagaId: string | null
  sagaTitle: string | null
}

/**
 * Parse Jump issue number from various formats
 * Examples: "1997 Issue 34", "1997 Issue 37-38" (double issue), "2024 Issue 1"
 */
function parseJumpIssue(
  jump: string | null,
  date: string | null
): { year: number; issue: number; issueEnd: number | null } | null {
  if (!jump) return null

  // Try to parse issue number from jump field
  const jumpStr = jump.trim()

  // Check for format "YYYY Issue NN-NN" (double issue)
  const doubleIssueMatch = jumpStr.match(/^(\d{4})\s+Issue\s+(\d+)-(\d+)/)
  if (doubleIssueMatch) {
    return {
      year: parseInt(doubleIssueMatch[1]),
      issue: parseInt(doubleIssueMatch[2]),
      issueEnd: parseInt(doubleIssueMatch[3]),
    }
  }

  // Check for format "YYYY Issue NN" (single issue)
  const issueMatch = jumpStr.match(/^(\d{4})\s+Issue\s+(\d+)/)
  if (issueMatch) {
    return {
      year: parseInt(issueMatch[1]),
      issue: parseInt(issueMatch[2]),
      issueEnd: null,
    }
  }

  // Fallback: Extract year from date if available
  const year = date ? parseInt(date) || null : null

  // Check if it has year prefix (e.g., "1997-34" or "2024-01")
  const yearIssueMatch = jumpStr.match(/^(\d{4})[-/](\d+)/)
  if (yearIssueMatch) {
    return {
      year: parseInt(yearIssueMatch[1]),
      issue: parseInt(yearIssueMatch[2]),
      issueEnd: null,
    }
  }

  // Check for double issues like "34-35" or "1&2" - take the first number
  const oldDoubleIssueMatch = jumpStr.match(/^(\d+)[-&](\d+)/)
  if (oldDoubleIssueMatch) {
    return year
      ? {
          year,
          issue: parseInt(oldDoubleIssueMatch[1]),
          issueEnd: parseInt(oldDoubleIssueMatch[2]),
        }
      : null
  }

  // Check for simple number like "34"
  const simpleMatch = jumpStr.match(/^(\d+)$/)
  if (simpleMatch) {
    return year
      ? { year, issue: parseInt(simpleMatch[1]), issueEnd: null }
      : null
  }

  return null
}

interface Range {
  title: string
  start_chapter: number | null
  end_chapter: number | null
}

const containing = <T extends Range>(ranges: T[], n: number) =>
  ranges.find(
    (r) =>
      r.start_chapter !== null &&
      r.end_chapter !== null &&
      n >= r.start_chapter &&
      n <= r.end_chapter
  )

export function toChapterReleases(
  chapters: { number: number; jump: string | null; date: string | null }[],
  arcs: (Range & { arc_id: string })[],
  sagas: (Range & { saga_id: string })[]
): ChapterRelease[] {
  return chapters.map(({ number, jump, date }) => {
    const parsed = parseJumpIssue(jump, date)
    const arc = containing(arcs, number)
    const saga = containing(sagas, number)
    return {
      number,
      jump,
      date,
      year: parsed?.year || null,
      issue: parsed?.issue || null,
      issueEnd: parsed?.issueEnd || null,
      arcId: arc?.arc_id || null,
      arcTitle: arc?.title || null,
      sagaId: saga?.saga_id || null,
      sagaTitle: saga?.title || null,
    }
  })
}

// ── Calendar dates ("YYYY-MM-DD", no time zone) ─────────────────────────────

const DAY = 24 * 60 * 60 * 1000

export const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10)

// Jump's nominal day; issues around New Year can come out a few days early
const nearestMonday = (date: string) =>
  addDays(date, ((11 - new Date(date).getUTCDay()) % 7) - 3)

/** Whole calendar days from `from` to `to` (negative when `to` is earlier) */
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY)

export const formatReleaseDate = (
  date: string | Date,
  options: Intl.DateTimeFormatOptions = {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }
) => new Date(date).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' })

export const formatLongDate = (date: string) =>
  formatReleaseDate(date, { year: 'numeric', month: 'long', day: 'numeric' })

/** Year label for page titles: both years once the next one is close */
export function scheduleYears(date: string): string {
  const [year, month] = date.split('-').map(Number)
  return month >= 11 ? `${year}–${year + 1}` : String(year)
}

// ── Forecast ────────────────────────────────────────────────────────────────

export interface ForecastEntry {
  type: 'chapter' | 'break'
  chapterNum?: number
  issue: number
  issueEnd: number | null
  year: number
  date: string // estimated
}

export interface ReleaseForecast {
  latest: ChapterRelease & { date: string }
  schedule: ForecastEntry[]
  sampleSize: number
  avgDays: number
  breakRate: number
}

const FORECAST_CHAPTERS = 5

/**
 * Next chapters and breaks, from the issues that had a chapter in the last
 * three years. Jump is dated one week per issue number, so a double issue is
 * followed by a week without a magazine.
 */
export function forecastReleases(
  releases: ChapterRelease[] | undefined
): ReleaseForecast | null {
  type Dated = ChapterRelease & { date: string; year: number; issue: number }
  const dated = (releases ?? [])
    .filter((r): r is Dated => !!r.date && r.issue != null && r.year != null)
    .sort((a, b) => a.number - b.number)
  const latest = dated[dated.length - 1]
  if (!latest) return null

  const since = addDays(latest.date, -3 * 365)
  const recent = dated.filter((r) => r.date >= since)

  const dayGaps: number[] = []
  const issueGaps: number[] = []
  for (let i = 1; i < recent.length; i++) {
    const prev = recent[i - 1]
    const curr = recent[i]
    dayGaps.push(daysBetween(prev.date, curr.date))
    const gap =
      curr.issue - (prev.issueEnd ?? prev.issue) + (curr.year - prev.year) * 52
    if (gap > 0 && gap < 20) issueGaps.push(gap)
  }
  if (issueGaps.length < 5) return null

  const doubleIssues = new Map<number, number>()
  const chaptersPerIssue = new Map<number, number>()
  for (const r of recent) {
    if (r.issueEnd != null && r.issueEnd > r.issue)
      doubleIssues.set(r.issue, r.issueEnd)
    // Both halves of a double issue count: they shift by one some years
    for (let i = r.issue; i <= (r.issueEnd ?? r.issue); i++)
      chaptersPerIssue.set(i, (chaptersPerIssue.get(i) ?? 0) + 1)
  }
  const yearsInData = new Set(recent.map((r) => r.year)).size

  const schedule: ForecastEntry[] = []
  let { year, issue, issueEnd }: Omit<ForecastEntry, 'type'> = latest
  let date = nearestMonday(latest.date)
  let chapterNum = latest.number
  while (chapterNum < latest.number + FORECAST_CHAPTERS) {
    const last = issueEnd ?? issue
    date = addDays(date, 7 * (last - issue + 1))
    issue = last + 1
    if (issue > 52) {
      issue = 1
      year++
    }
    issueEnd = doubleIssues.get(issue) ?? null
    const entry = { issue, issueEnd, year, date }
    if ((chaptersPerIssue.get(issue) ?? 0) / yearsInData >= 0.5)
      schedule.push({ type: 'chapter', chapterNum: ++chapterNum, ...entry })
    else schedule.push({ type: 'break', ...entry })
  }

  return {
    latest,
    schedule,
    sampleSize: recent.length,
    avgDays: dayGaps.reduce((s, g) => s + g, 0) / dayGaps.length,
    breakRate: issueGaps.filter((g) => g > 1).length / issueGaps.length,
  }
}

/** First forecast chapter that is not in the past */
export const nextChapter = (
  { schedule }: ReleaseForecast,
  today: string | null
) => schedule.find((e) => e.type === 'chapter' && (!today || e.date >= today))

/** Is there a chapter in the week of `today` (default: until the next one)? */
export function weekStatus(
  forecast: ReleaseForecast,
  today: string | null
): string {
  const { latest, schedule } = forecast
  const next = nextChapter(forecast, today)
  if (!today) {
    if (!next) return ''
    const day = addDays(nearestMonday(latest.date), 7)
    return day < next.date
      ? `no chapter expected between ${formatLongDate(latest.date)} and ${formatLongDate(next.date)}.`
      : `no break expected before chapter ${next.chapterNum}.`
  }

  const monday = addDays(today, -((new Date(today).getUTCDay() + 6) % 7))
  const inWeek = (date: string) => date >= monday && date < addDays(monday, 7)
  if (inWeek(nearestMonday(latest.date)))
    return `chapter ${latest.number} is out, no break.`
  const entry = schedule.find((e) => inWeek(e.date))
  if (entry?.type === 'chapter')
    return `chapter ${entry.chapterNum} expected, no break (estimate).`
  if (entry || (next && monday > latest.date))
    return 'break, no new chapter expected (estimate).'
  return 'no estimate available yet.'
}

/** "Days away" label for an estimated date */
export function daysAwayLabel(date: string, today: string): string {
  const days = daysBetween(today, date)
  if (days < 0) return 'Date passed'
  if (days === 0) return 'Today'
  return days === 1 ? 'Tomorrow' : `~${days}d`
}

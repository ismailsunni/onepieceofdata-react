import { Link } from 'react-router'
import { useToday } from '../../hooks/useToday'
import {
  formatLongDate,
  formatReleaseDate,
  nextChapter,
  weekStatus,
  type ReleaseForecast,
} from '../../utils/chapterReleases'

/**
 * Next chapter and break status in plain text. The prerendered version only
 * uses absolute dates, so it stays true between builds.
 */
export function ReleaseSummary({ forecast }: { forecast: ReleaseForecast }) {
  const today = useToday()
  const { latest } = forecast
  const next = nextChapter(forecast, today)
  return (
    <div className="mt-4 text-gray-700 space-y-1">
      <p>
        {next ? (
          <>
            <strong>Next chapter:</strong> One Piece chapter {next.chapterNum}{' '}
            is expected on{' '}
            <strong>
              {formatReleaseDate(next.date, {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </strong>{' '}
            (estimate).
          </>
        ) : (
          'The next chapter date will be estimated after the next data update.'
        )}
      </p>
      <p>
        <strong>{today ? 'This week:' : 'Break status:'}</strong>{' '}
        {weekStatus(forecast, today)}
      </p>
      <p className="text-sm text-gray-600">
        Latest release:{' '}
        <Link
          to={`/chapters/${latest.number}`}
          className="text-blue-600 hover:text-blue-800 hover:underline"
        >
          chapter {latest.number}
        </Link>
        , {formatLongDate(latest.date)}.
      </p>
    </div>
  )
}

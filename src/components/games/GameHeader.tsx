import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faArrowLeft,
  faChartSimple,
  faQuestion,
} from '@fortawesome/free-solid-svg-icons'
import Sheet from './Sheet'
import MysteryStatsPanel from '../mystery/MysteryStatsPanel'
import { loadMysteryStats } from '../../services/mysteryCharacterStatsService'

export interface StatsConfig {
  statsKey?: string
  size?: number
  offset?: number
  unit?: string
  labels?: string[]
  /** Explains what the score means. */
  note: string
}

const iconBtn =
  'shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-full border border-gray-300 text-gray-600 hover:text-blue-600 hover:border-blue-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500'

/** Game title row: back to all games, stats sheet, and a rules sheet that opens on the first visit. */
export default function GameHeader({
  id,
  title,
  help,
  stats,
}: {
  id: string
  title: string
  help: ReactNode
  stats?: StatsConfig
}) {
  const seenKey = `opod-help-seen-${id}`
  // Games are client-only routes, so storage can be read on the first render
  const [open, setOpen] = useState<'help' | 'stats' | null>(() => {
    try {
      return localStorage.getItem(seenKey) ? null : 'help'
    } catch {
      return null
    }
  })
  const close = () => {
    if (open === 'help') {
      try {
        localStorage.setItem(seenKey, '1')
      } catch {
        // storage unavailable
      }
    }
    setOpen(null)
  }

  return (
    <header className="flex items-center gap-2 mb-4">
      <Link to="/games" aria-label="All games" className={iconBtn}>
        <FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" />
      </Link>
      <h1 className="flex-1 min-w-0 truncate text-2xl sm:text-3xl font-bold text-gray-900">
        {title}
      </h1>
      {stats && (
        <button
          type="button"
          onClick={() => setOpen('stats')}
          aria-label="Statistics"
          title="Statistics"
          className={iconBtn}
        >
          <FontAwesomeIcon icon={faChartSimple} aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        onClick={() => setOpen('help')}
        aria-label="How to play"
        title="How to play"
        className={iconBtn}
      >
        <FontAwesomeIcon icon={faQuestion} aria-hidden="true" />
      </button>

      {open === 'help' && (
        <Sheet title="How to play" done="Got it!" onClose={close}>
          {help}
        </Sheet>
      )}
      {open === 'stats' && stats && (
        <Sheet title="Statistics" onClose={close}>
          {(['daily', 'practice'] as const).map((mode) => {
            const s = loadMysteryStats(mode, stats.statsKey, stats.size)
            return (
              <section key={mode} className="pb-2">
                <h3 className="font-semibold text-gray-900 mb-1">
                  {mode === 'daily' ? '📅 Daily' : '🎯 Practice'}
                </h3>
                {s.played ? (
                  <MysteryStatsPanel
                    stats={s}
                    offset={stats.offset}
                    unit={stats.unit}
                    labels={stats.labels}
                  />
                ) : (
                  <p className="text-gray-500">No games yet.</p>
                )}
              </section>
            )
          })}
          <p className="text-xs text-gray-500">
            {stats.note} Saved in this browser only.
          </p>
        </Sheet>
      )}
    </header>
  )
}

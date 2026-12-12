import { useEffect, useState } from 'react'
import { Navigate, Link } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { GAMES } from '../constants/games'
import { todayKey } from '../services/mysteryCharacterService'

type Game = (typeof GAMES)[number]
const CATEGORIES = ['All', ...new Set(GAMES.map((g) => g.category))]

/** Daily games whose puzzle for today is finished in this browser. */
function useDoneToday() {
  const [done, setDone] = useState<Set<string>>(new Set())
  useEffect(() => {
    const date = todayKey()
    const finished = new Set<string>()
    try {
      for (const g of GAMES) {
        if (!g.daily) continue
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i)!
          if (
            k.startsWith(g.daily) &&
            k.endsWith(date) &&
            JSON.parse(localStorage.getItem(k)!)?.recorded
          )
            finished.add(g.path)
        }
      }
    } catch {
      // storage unavailable
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- post-hydration only
    setDone(finished)
  }, [])
  return done
}

function GameCard({
  game,
  large,
  done,
}: {
  game: Game
  large?: boolean
  done: boolean
}) {
  return (
    <Link
      to={game.path}
      className="group flex flex-row sm:flex-col bg-white border border-gray-200 rounded-xl overflow-hidden hover:border-gray-300 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      <div
        className={`relative shrink-0 w-24 sm:w-auto bg-gradient-to-br ${game.tile} ${large ? 'sm:h-32' : 'sm:h-24'} flex items-center justify-center`}
      >
        <FontAwesomeIcon
          icon={game.icon}
          aria-hidden="true"
          className={`text-white drop-shadow-md transition-transform duration-200 group-hover:scale-110 ${large ? 'text-4xl sm:text-5xl' : 'text-3xl sm:text-4xl'}`}
        />
        {(done || game.badge) && (
          <span className="absolute top-2 left-2 sm:left-auto sm:right-3 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-semibold text-gray-900 shadow-sm">
            {done ? '✓ Done today' : game.badge}
          </span>
        )}
      </div>
      <div className="flex flex-col flex-1 min-w-0 p-4 sm:p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
          {game.category}
        </p>
        <h2 className="text-lg font-semibold text-gray-900 mb-1">
          {game.label}
        </h2>
        <p className="text-sm text-gray-600 flex-1 line-clamp-2 sm:line-clamp-none">
          {game.description}
        </p>
        <span className="hidden sm:inline-flex mt-3 items-center gap-1 text-blue-600 font-medium text-sm">
          Play{' '}
          <span className="transition-transform group-hover:translate-x-1">
            →
          </span>
        </span>
      </div>
    </Link>
  )
}

export default function GamesIndexPage() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const done = useDoneToday()

  // If there's only one game, redirect directly to it
  if (GAMES.length === 1) {
    return <Navigate to={GAMES[0].path} replace />
  }

  const q = query.trim().toLowerCase()
  const filtered = GAMES.filter(
    (g) =>
      (category === 'All' || g.category === category) &&
      (!q ||
        `${g.label} ${g.description} ${g.category}`.toLowerCase().includes(q))
  )
  const browsing = !!q || category !== 'All'
  const daily = filtered.filter((g) => g.daily)
  const shown = browsing ? filtered : filtered.filter((g) => !g.daily)
  const grid = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5'

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <h1 className="text-3xl font-bold text-gray-900">Games</h1>
      <p className="mt-1 text-gray-600">
        {GAMES.length} One Piece games, no sign-up.
      </p>

      <div className="mt-5 flex flex-col sm:flex-row gap-3 sm:items-center">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search games…"
          aria-label="Search games"
          className="w-full sm:max-w-xs px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
        />
        <div
          role="group"
          aria-label="Category"
          className="flex gap-2 overflow-x-auto pb-1 -mb-1"
        >
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium border transition-colors ${
                category === c
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 space-y-10">
        {filtered.length === 0 && (
          <p className="text-center text-gray-500 py-16">
            No games match “{query}”.
          </p>
        )}
        {!browsing && daily.length > 0 && (
          <section>
            <h2 className="text-xs font-semibold uppercase tracking-widest text-blue-600 mb-4">
              📅 Daily puzzles · new every day
            </h2>
            <div className={grid}>
              {daily.map((g) => (
                <GameCard key={g.path} game={g} large done={done.has(g.path)} />
              ))}
            </div>
          </section>
        )}
        {shown.length > 0 && (
          <section>
            <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-4">
              {browsing
                ? `${shown.length} game${shown.length === 1 ? '' : 's'}`
                : 'More games'}
            </h2>
            <div className={grid}>
              {shown.map((g) => (
                <GameCard key={g.path} game={g} done={done.has(g.path)} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react'
import { useQuery } from '@tanstack/react-query'
import { fetchCharacters } from '../services/characterService'
import { todayKey } from '../services/mysteryCharacterService'
import {
  loadMysteryStats,
  saveMysteryResult,
  type MysteryMode,
} from '../services/mysteryCharacterStatsService'
import {
  LEVELS,
  SIZE,
  SPARE_SWAPS,
  buildWordPool,
  generatePuzzle,
  seedFrom,
  tileColors,
  type Level,
  type Puzzle,
  type TileColor,
} from '../services/poneglyphService'
import { shareText } from '../utils/shareGame'
import { CACHE } from '../constants/cache'
import MysteryStatsPanel from '../components/mystery/MysteryStatsPanel'
import ErrorState from '../components/common/ErrorState'
import GameHeader from '../components/games/GameHeader'
import NextDaily from '../components/games/NextDaily'

const TILE: Record<TileColor, string> = {
  green: 'bg-green-600 text-white border-green-700',
  yellow: 'bg-amber-400 text-gray-900 border-amber-500',
  gray: 'bg-gray-200 text-gray-900 border-gray-300',
}
const help = (
  <>
    <p>
      The crossword is made of One Piece character names, but its letters are
      scrambled. Tap two tiles to swap them before you run out of swaps.
    </p>
    <ul>
      <li>🟩 right spot</li>
      <li>🟨 belongs elsewhere in a word through that tile</li>
      <li>⬜ belongs in another word</li>
    </ul>
    <p>
      East Blue uses the best-known names; New World adds the deep cuts. Each
      level has its own daily puzzle and stats.
    </p>
    <p className="text-gray-500">
      Inspired by{' '}
      <a
        href="https://crosswordle.com/"
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-600 hover:underline"
      >
        Crosswordle
      </a>
      .
    </p>
  </>
)

const EMOJI: Record<TileColor, string> = {
  green: '🟩',
  yellow: '🟨',
  gray: '⬜',
}

export default function PoneglyphPage() {
  const [mode, setMode] = useState<MysteryMode>('daily')
  const [level, setLevel] = useState<Level>('east-blue')
  const levelInfo = LEVELS.find((l) => l.id === level)!
  const [seed, setSeed] = useState(() => Math.random())
  const characters = useQuery({
    queryKey: ['characters'],
    queryFn: fetchCharacters,
    staleTime: CACHE.DEFAULT_STALE,
  })
  const pool = useMemo(
    () => buildWordPool(characters.data ?? [], levelInfo.tiers),
    [characters.data, levelInfo]
  )
  const date = todayKey()
  const puzzle = useMemo(
    () =>
      pool.length
        ? generatePuzzle(
            pool,
            mode === 'daily'
              ? seedFrom(`opod-poneglyph-${level}-${date}`)
              : Math.floor(seed * 2 ** 32)
          )
        : null,
    [pool, mode, level, date, seed]
  )

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <GameHeader
        id="poneglyph"
        title="Poneglyph"
        help={help}
        stats={{
          statsKey: `opod-poneglyph-stats-left-${level}`,
          size: SPARE_SWAPS + 1,
          offset: -1,
          unit: 'swaps left',
          note: `${levelInfo.label} level. Score = swaps to spare (more is better); running out counts as a loss.`,
        }}
      />

      <div
        role="group"
        aria-label="Mode"
        className="flex bg-gray-100 rounded-xl p-1 mb-6"
      >
        {(['daily', 'practice'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            aria-pressed={mode === m}
            className={`flex-1 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              mode === m
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {m === 'daily' ? `Daily · ${date}` : 'Practice'}
          </button>
        ))}
      </div>

      <div
        role="group"
        aria-label="Difficulty"
        className="flex justify-center gap-2 -mt-3 mb-6"
      >
        {LEVELS.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => setLevel(l.id)}
            aria-pressed={level === l.id}
            title={`Names from tiers ${l.tiers.join(', ')}`}
            className={`px-3 py-1 rounded-full border text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              level === l.id
                ? 'bg-blue-600 border-blue-600 text-white'
                : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>

      {characters.isError ? (
        <ErrorState
          message="Failed to load characters."
          onRetry={() => characters.refetch()}
        />
      ) : !puzzle ? (
        <div className="flex justify-center py-12">
          <span className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : (
        <Game
          key={`${level}-${mode === 'daily' ? date : seed}`}
          puzzle={puzzle}
          mode={mode}
          storageKey={
            mode === 'daily' ? `opod-poneglyph-daily-${level}-${date}` : null
          }
          statsKey={`opod-poneglyph-stats-left-${level}`}
          shareTitle={`${mode === 'daily' ? date : 'Practice'} · ${levelInfo.label}`}
          onPlayAgain={
            mode === 'practice' ? () => setSeed(Math.random()) : null
          }
        />
      )}
    </div>
  )
}

interface GameState {
  puzzle: Puzzle
  grid: (string | null)[]
  swaps: number
  recorded?: boolean
  continued?: boolean
}

function load(key: string | null, puzzle: Puzzle): GameState {
  try {
    // The saved daily keeps its own puzzle, so a data rebuild mid-day can't change it
    if (key) return JSON.parse(localStorage.getItem(key) ?? '')
  } catch {
    // no saved state
  }
  return { puzzle, grid: puzzle.start, swaps: 0 }
}

function Game({
  puzzle: fresh,
  mode,
  storageKey,
  statsKey,
  shareTitle,
  onPlayAgain,
}: {
  puzzle: Puzzle
  mode: MysteryMode
  storageKey: string | null
  statsKey: string
  shareTitle: string
  onPlayAgain: (() => void) | null
}) {
  const [state, setState] = useState(() => load(storageKey, fresh))
  const [selected, setSelected] = useState<number | null>(null)
  const [stats, setStats] = useState(() =>
    loadMysteryStats(mode, statsKey, SPARE_SWAPS + 1)
  )
  const [isNewBest, setIsNewBest] = useState(false)
  const [copied, setCopied] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  const { puzzle, grid, swaps } = state
  const colors = tileColors(grid, puzzle)
  const isSolved = (g: (string | null)[]) =>
    g.every((l, i) => l === puzzle.solution[i])
  const left = puzzle.par + SPARE_SWAPS - swaps
  const solved = isSolved(grid)
  // Running out of swaps is a loss, even if the player keeps going and solves it
  const won = solved && left >= 0
  const over = solved || (left <= 0 && !state.continued)
  // Swaps left (capped at SPARE_SWAPS), stored + 1 so a win with 0 left still counts
  const leftOf = (n: number) =>
    Math.min(SPARE_SWAPS, puzzle.par + SPARE_SWAPS - n) + 1

  useEffect(() => {
    if (!storageKey) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(state))
    } catch {
      // storage unavailable
    }
  }, [storageKey, state])

  const tap = (i: number) => {
    if (over || colors[i] === 'green') return
    if (selected === null) return setSelected(i)
    if (selected === i) return setSelected(null)
    const next = [...grid]
    ;[next[selected], next[i]] = [next[i], next[selected]]
    setSelected(null)
    setDismissed(false)
    const done = isSolved(next)
    let recorded = state.recorded
    if (!recorded && (done || left <= 1)) {
      const r = saveMysteryResult(
        mode,
        done ? leftOf(swaps + 1) : null,
        statsKey,
        SPARE_SWAPS + 1,
        true
      )
      setStats(r.stats)
      setIsNewBest(r.isNewBest)
      recorded = true
    }
    setState({ ...state, grid: next, swaps: swaps + 1, recorded })
  }

  const share = async () => {
    const rows = Array.from({ length: SIZE }, (_, r) =>
      colors
        .slice(r * SIZE, r * SIZE + SIZE)
        .map((c) => (c ? EMOJI[c] : '⬛'))
        .join('')
    )
    const stars = Math.min(SPARE_SWAPS, left)
    const result = won
      ? `${'⭐'.repeat(stars) || '🏴‍☠️'} Solved with ${left} ${left === 1 ? 'swap' : 'swaps'} to spare`
      : solved
        ? `💥 Out of swaps · solved ${-left} over`
        : '💥 Out of swaps'
    const ok = await shareText(
      `🏴‍☠️ One Piece of Data — Poneglyph ${shareTitle}\n${result}\n${rows.join('\n')}\nhttps://onepieceofdata.com/games/poneglyph`
    )
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-center text-sm text-gray-600" aria-live="polite">
        {left >= 0 ? (
          <>
            <span className="font-semibold text-gray-900 tabular-nums">
              {left}
            </span>{' '}
            {left === 1 ? 'swap' : 'swaps'} left
          </>
        ) : (
          <>
            <span className="font-semibold text-red-600 tabular-nums">
              {-left}
            </span>{' '}
            over · counted as failed
          </>
        )}
        {over && (
          <>
            {' '}
            ·{' '}
            <button
              type="button"
              onClick={() => setDismissed(false)}
              className="text-blue-600 hover:underline"
            >
              See result
            </button>
          </>
        )}
      </p>

      <div
        className="grid gap-1 mx-auto"
        style={{ gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))` }}
      >
        {grid.map((letter, i) =>
          letter ? (
            <button
              key={i}
              type="button"
              onClick={() => tap(i)}
              disabled={over || colors[i] === 'green'}
              aria-pressed={selected === i}
              aria-label={`Row ${Math.floor(i / SIZE) + 1}, column ${(i % SIZE) + 1}: ${letter}, ${colors[i]}`}
              className={`w-10 h-10 sm:w-12 sm:h-12 rounded-md border-b-4 text-lg sm:text-xl font-bold transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${TILE[colors[i]!]} ${
                selected === i ? 'ring-4 ring-blue-500 scale-105' : ''
              }`}
            >
              {letter}
            </button>
          ) : (
            <span key={i} className="w-10 h-10 sm:w-12 sm:h-12" />
          )
        )}
      </div>

      <Dialog
        open={over && !dismissed}
        onClose={() => setDismissed(true)}
        className="relative z-[80]"
      >
        <div className="fixed inset-0 bg-black/40" aria-hidden="true" />
        <div className="fixed inset-0 flex items-end sm:items-center justify-center p-4">
          <DialogPanel className="relative w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-2xl p-5 text-center shadow-lg">
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Close"
              className="absolute top-2 right-2 p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              ✕
            </button>
            <DialogTitle className="text-lg font-semibold mb-3">
              {won
                ? `🎉 Solved with ${left} ${left === 1 ? 'swap' : 'swaps'} to spare!`
                : solved
                  ? `🧩 Solved, ${-left} ${left === -1 ? 'swap' : 'swaps'} over. Counted as failed.`
                  : '💥 Out of swaps! The names were…'}
            </DialogTitle>
            {mode === 'daily' && (
              <div className="mb-3">
                <NextDaily />
              </div>
            )}
            <ul className="flex flex-wrap justify-center gap-2 text-sm">
              {puzzle.words.map((w) => (
                <li key={w.word}>
                  <Link
                    to={`/characters/${encodeURIComponent(w.characterId)}`}
                    className="inline-block px-3 py-1 rounded-full border border-gray-300 text-gray-700 hover:text-blue-600 hover:border-blue-300 transition-colors"
                  >
                    <span className="font-semibold">{w.word}</span> · {w.name}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2 mt-4">
              <button
                onClick={share}
                className={`flex-1 py-2.5 border-2 font-semibold rounded-xl transition-colors ${
                  copied
                    ? 'border-green-600 text-green-700 bg-green-50'
                    : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                {copied ? '✓ Copied!' : 'Share'}
              </button>
              {!solved && (
                <button
                  onClick={() => {
                    setState({ ...state, continued: true })
                    setDismissed(true)
                  }}
                  className="flex-1 py-2.5 border-2 border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors"
                >
                  Keep playing
                </button>
              )}
              {onPlayAgain && (
                <button
                  onClick={onPlayAgain}
                  className="flex-1 py-2.5 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors"
                >
                  Play again
                </button>
              )}
            </div>
            <div className="mt-4">
              <MysteryStatsPanel
                stats={stats}
                isNewBest={isNewBest}
                highlight={won ? leftOf(swaps) : undefined}
                offset={-1}
                unit="swaps left"
              />
            </div>
          </DialogPanel>
        </div>
      </Dialog>
    </div>
  )
}

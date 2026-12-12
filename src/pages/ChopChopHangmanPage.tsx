import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { fetchCharacters } from '../services/characterService'
import { fetchArcs } from '../services/arcService'
import { getCharacterImageUrl } from '../services/quizService'
import {
  dailyAnswer,
  isAnswerCandidate,
  todayKey,
} from '../services/mysteryCharacterService'
import {
  loadMysteryStats,
  saveMysteryResult,
  type MysteryMode,
} from '../services/mysteryCharacterStatsService'
import { shareText } from '../utils/shareGame'
import { CACHE } from '../constants/cache'
import type { Character } from '../types/character'
import type { Arc } from '../types/arc'
import ChopChopFigure from '../components/hangman/ChopChopFigure'
import MysteryStatsPanel from '../components/mystery/MysteryStatsPanel'
import ErrorState from '../components/common/ErrorState'
import GameHeader from '../components/games/GameHeader'
import NextDaily from '../components/games/NextDaily'

const STATS_KEY = 'opod-chop-chop-stats'
const PART_COUNT = 7 // body parts in ChopChopFigure
const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']

const help = (
  <>
    <p>
      Guess the One Piece character letter by letter. Every wrong letter chops
      off a body part — lose all {PART_COUNT} and it&apos;s over.
    </p>
    <ul>
      <li>Tap the keys or type on your keyboard.</li>
      <li>
        💡 The hint shows when the character was seen, and costs one body part.
      </li>
    </ul>
    <p>
      Daily: the same character for everyone today. Practice: as many as you
      like.
    </p>
  </>
)
const norm = (ch: string) =>
  ch.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()
const isLetter = (ch: string) => /^[A-Z]$/.test(norm(ch))
const arcAt = (arcs: Arc[], ch: number | null) =>
  arcs.find((a) => ch != null && a.start_chapter <= ch && ch <= a.end_chapter)
    ?.title ?? 'Unknown'

export default function ChopChopHangmanPage() {
  const [mode, setMode] = useState<MysteryMode>('daily')
  const [seed, setSeed] = useState(() => Math.random())
  const characters = useQuery({
    queryKey: ['characters'],
    queryFn: fetchCharacters,
    staleTime: CACHE.DEFAULT_STALE,
  })
  const arcs = useQuery({
    queryKey: ['arcs'],
    queryFn: fetchArcs,
    staleTime: CACHE.DEFAULT_STALE,
  })

  const answers = useMemo(
    () =>
      (characters.data ?? [])
        .filter((c) => c.name && isAnswerCandidate(c))
        .sort((a, b) => a.id.localeCompare(b.id)),
    [characters.data]
  )
  const date = todayKey()
  const answer =
    answers.length && arcs.data
      ? mode === 'daily'
        ? dailyAnswer(answers, date, 'chop-chop')
        : answers[Math.floor(seed * answers.length)]
      : null

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <GameHeader
        id="chop-chop"
        title="Chop-Chop Hangman"
        help={help}
        stats={{
          statsKey: STATS_KEY,
          size: PART_COUNT,
          offset: -1,
          unit: 'misses',
          note: 'Score = wrong letters (fewer is better), the hint counts as one; losing every part counts as a loss.',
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

      {characters.isError ? (
        <ErrorState
          message="Failed to load characters."
          onRetry={() => characters.refetch()}
        />
      ) : !answer ? (
        <div className="flex justify-center py-12">
          <span className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : (
        <Game
          key={mode === 'daily' ? date : `p${seed}`}
          answer={answer}
          arcs={arcs.data!}
          mode={mode}
          storageKey={mode === 'daily' ? `opod-chop-chop-daily-${date}` : null}
          shareTitle={mode === 'daily' ? date : 'Practice'}
          onPlayAgain={
            mode === 'practice' ? () => setSeed(Math.random()) : null
          }
        />
      )}
    </div>
  )
}

interface GameState {
  guessed: string[]
  hint?: boolean
  recorded?: boolean
}

function load(key: string | null): GameState {
  try {
    if (key) return JSON.parse(localStorage.getItem(key) ?? '')
  } catch {
    // no saved state
  }
  return { guessed: [] }
}

function Game({
  answer,
  arcs,
  mode,
  storageKey,
  shareTitle,
  onPlayAgain,
}: {
  answer: Character
  arcs: Arc[]
  mode: MysteryMode
  storageKey: string | null
  shareTitle: string
  onPlayAgain: (() => void) | null
}) {
  const [state, setState] = useState(() => load(storageKey))
  const [stats, setStats] = useState(() =>
    loadMysteryStats(mode, STATS_KEY, PART_COUNT)
  )
  const [isNewBest, setIsNewBest] = useState(false)
  const [copied, setCopied] = useState(false)
  const { guessed } = state

  const name = answer.name!
  const seen = `First seen in ${arcAt(arcs, answer.first_appearance)} · last seen in ${arcAt(arcs, answer.last_appearance)}`
  const letters = new Set([...name].filter(isLetter).map(norm))
  // The hint costs one body part
  const missesOf = (s: GameState) =>
    s.guessed.filter((l) => !letters.has(l)).length + (s.hint ? 1 : 0)
  const wonOf = (s: GameState) =>
    [...letters].every((l) => s.guessed.includes(l))
  const misses = missesOf(state)
  const won = wonOf(state)
  const over = won || misses >= PART_COUNT

  const apply = (next: GameState) => {
    const nextMisses = missesOf(next)
    const nextWon = wonOf(next)
    if (!next.recorded && (nextWon || nextMisses >= PART_COUNT)) {
      // Stored as misses + 1 so a flawless win still counts as a result
      const r = saveMysteryResult(
        mode,
        nextWon ? nextMisses + 1 : null,
        STATS_KEY,
        PART_COUNT
      )
      setStats(r.stats)
      setIsNewBest(r.isNewBest)
      next.recorded = true
    }
    setState(next)
  }
  const guess = (l: string) => {
    if (!over && !guessed.includes(l))
      apply({ ...state, guessed: [...guessed, l] })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (/^[a-z]$/i.test(e.key)) guess(e.key.toUpperCase())
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useEffect(() => {
    if (!storageKey) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(state))
    } catch {
      // storage unavailable
    }
  }, [storageKey, state])

  const share = async () => {
    const trail =
      (state.hint ? '💡' : '') +
      guessed.map((l) => (letters.has(l) ? '🟩' : '🟥')).join('')
    const result = won
      ? `🤡 Solved with ${misses}/${PART_COUNT} parts chopped`
      : '✂️ Chopped to pieces'
    const ok = await shareText(
      `🏴‍☠️ One Piece of Data — Chop-Chop Hangman ${shareTitle}\n${result}\n${trail}\nhttps://onepieceofdata.com/games/chop-chop`
    )
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {!over && (
        <>
          <ChopChopFigure lost={misses} />

          <p
            className="flex flex-wrap justify-center gap-x-4 gap-y-2 font-mono text-2xl font-bold"
            aria-label="Hidden name"
          >
            {name.split(' ').map((word, wi) => (
              <span key={wi} className="flex gap-1">
                {[...word].map((ch, ci) => (
                  <span
                    key={ci}
                    className="w-6 text-center border-b-2 text-gray-900 border-gray-400"
                  >
                    {!isLetter(ch) || guessed.includes(norm(ch))
                      ? ch
                      : '\u00a0'}
                  </span>
                ))}
              </span>
            ))}
          </p>

          <p className="text-center text-sm text-gray-600">
            {PART_COUNT - misses} parts left
            {state.hint ? (
              <span className="block mt-1">{seen}</span>
            ) : (
              misses < PART_COUNT - 1 && (
                <>
                  {' '}
                  ·{' '}
                  <button
                    type="button"
                    onClick={() => apply({ ...state, hint: true })}
                    className="text-blue-600 hover:underline"
                  >
                    Hint (costs 1 part)
                  </button>
                </>
              )
            )}
          </p>
        </>
      )}

      {!over && (
        <div className="flex flex-col items-center gap-1.5">
          {KEY_ROWS.map((row) => (
            <div key={row} className="flex gap-1.5">
              {[...row].map((l) => {
                const used = guessed.includes(l)
                return (
                  <button
                    key={l}
                    type="button"
                    onClick={() => guess(l)}
                    disabled={used}
                    aria-label={`Guess ${l}`}
                    className={`w-8 h-10 sm:w-9 rounded-md text-sm font-semibold transition-colors focus:ring-2 focus:ring-blue-500 focus:outline-none ${
                      !used
                        ? 'bg-gray-200 text-gray-900 hover:bg-gray-300'
                        : letters.has(l)
                          ? 'bg-green-600 text-white'
                          : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    {l}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      )}

      {over && (
        <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
          <p className="text-lg font-semibold mb-3">
            {won
              ? `🎉 Solved with ${misses} ${misses === 1 ? 'miss' : 'misses'}!`
              : '✂️ Chopped to pieces! The answer was…'}
          </p>
          {mode === 'daily' && (
            <div className="mb-3">
              <NextDaily />
            </div>
          )}
          <Link
            to={`/characters/${encodeURIComponent(answer.id)}`}
            className="inline-block group"
          >
            <img
              src={getCharacterImageUrl(answer.id)}
              alt={name}
              className="w-24 h-24 rounded-full object-cover object-top mx-auto mb-2 bg-gray-100"
            />
            <p className="text-xl font-bold text-gray-900 group-hover:text-blue-600">
              {name}
            </p>
          </Link>
          <p className="text-xs text-gray-600 mt-1">{seen}</p>
          <div className="flex gap-2 mt-4">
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
              highlight={won ? misses + 1 : undefined}
              offset={-1}
              unit="misses"
            />
          </div>
        </div>
      )}
    </div>
  )
}

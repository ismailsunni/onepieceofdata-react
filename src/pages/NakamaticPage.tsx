import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { fetchCharacters } from '../services/characterService'
import { getCharacterImageUrl } from '../services/quizService'
import {
  dailyAnswer,
  isAnswerCandidate,
  todayKey,
} from '../services/mysteryCharacterService'
import {
  saveMysteryResult,
  type MysteryMode,
} from '../services/mysteryCharacterStatsService'
import {
  BUCKET_LABELS,
  TOP,
  bucketOf,
  buildTarget,
  hintFor,
  isGuessable,
} from '../services/nakamaService'
import { shareText } from '../utils/shareGame'
import { CACHE } from '../constants/cache'
import type { Character } from '../types/character'
import GameHeader from '../components/games/GameHeader'
import NextDaily from '../components/games/NextDaily'
import CharacterGuessInput from '../components/whoami/CharacterGuessInput'
import ErrorState from '../components/common/ErrorState'
import CharacterAvatar from '../components/common/CharacterAvatar'

const STATS_KEY = 'opod-nakamatic-stats'

const help = (
  <>
    <p>
      Find the secret character. Every guess shows how close it is: how much
      more often that character appears in the same chapters as the secret one
      than chance would predict. Characters who are in almost every chapter,
      like the Straw Hats, tell you little.
    </p>
    <ul>
      <li>
        The {TOP} closest characters get a rank: {TOP}/{TOP} is the nearest.
      </li>
      <li>
        Further away is 😐 lukewarm, or 🥶 cold if they appear together less
        than chance.
      </li>
      <li>Stuck? 💡 Hint reveals a character halfway to the answer.</li>
      <li>
        Tap a name to open their profile (in a new tab while you&apos;re still
        playing).
      </li>
    </ul>
    <p>
      Daily: the same character for everyone today. Practice: as many as you
      like.
    </p>
    <p className="text-gray-500">
      Inspired by{' '}
      <a
        href="https://contexto.me/"
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-600 hover:underline"
      >
        Contexto
      </a>
      .
    </p>
  </>
)

export default function NakamaticPage() {
  const [mode, setMode] = useState<MysteryMode>('daily')
  const [seed, setSeed] = useState(() => Math.random())
  const characters = useQuery({
    queryKey: ['characters'],
    queryFn: fetchCharacters,
    staleTime: CACHE.DEFAULT_STALE,
  })
  const guessable = useMemo(
    () => (characters.data ?? []).filter(isGuessable),
    [characters.data]
  )
  const answers = useMemo(
    () =>
      guessable
        .filter(isAnswerCandidate)
        .map((c) => c.id)
        .sort(),
    [guessable]
  )
  const date = todayKey()
  const answer = answers.length
    ? mode === 'daily'
      ? dailyAnswer(answers, date, 'nakamatic')
      : answers[Math.floor(seed * answers.length)]
    : null

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <GameHeader
        id="nakamatic"
        title="Nakama-tic"
        help={help}
        stats={{
          statsKey: STATS_KEY,
          size: BUCKET_LABELS.length,
          labels: BUCKET_LABELS,
          unit: 'guesses',
          note: 'Score = guesses until found, hints included (fewer is better); giving up counts as a loss.',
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
          characters={guessable}
          answer={answer}
          mode={mode}
          storageKey={mode === 'daily' ? `opod-nakamatic-daily-${date}` : null}
          label={mode === 'daily' ? date : 'Practice'}
          onPlayAgain={
            mode === 'practice' ? () => setSeed(Math.random()) : null
          }
        />
      )}
    </div>
  )
}

interface GameState {
  answer: string
  guesses: string[]
  hints: string[]
  gaveUp: boolean
  recorded?: boolean
}

function load(key: string | null, answer: string): GameState {
  try {
    // The saved daily keeps its answer, so a data rebuild mid-day can't change it
    if (key) return JSON.parse(localStorage.getItem(key) ?? '')
  } catch {
    // no saved state
  }
  return { answer, guesses: [], hints: [], gaveUp: false }
}

const SORTS = {
  sim: ['Closeness', (a: Row, b: Row) => a.sim - b.sim],
  order: ['Guess order', (a: Row, b: Row) => a.n - b.n],
  alpha: ['A–Z', (a: Row, b: Row) => a.name.localeCompare(b.name)],
} as const
type SortKey = keyof typeof SORTS

interface Row {
  n: number
  id: string
  name: string
  sim: number
  rank?: number
  hint: boolean
}

function Game({
  characters,
  answer: freshAnswer,
  mode,
  storageKey,
  label,
  onPlayAgain,
}: {
  characters: Character[]
  answer: string
  mode: MysteryMode
  storageKey: string | null
  label: string
  onPlayAgain: (() => void) | null
}) {
  const [state, setState] = useState(() => load(storageKey, freshAnswer))
  const [sort, setSort] = useState<[SortKey, boolean]>(['sim', true])
  const [copied, setCopied] = useState(false)
  const { answer, guesses, hints } = state
  const byId = useMemo(
    () => new Map(characters.map((c) => [c.id, c])),
    [characters]
  )
  const t = useMemo(() => buildTarget(characters, answer), [characters, answer])
  const name = (id: string) => byId.get(id)?.name ?? id

  const rows: Row[] = guesses.map((id, i) => ({
    n: i + 1,
    id,
    name: name(id),
    sim: t.sims.get(id) ?? 0,
    rank: t.rank.get(id),
    hint: hints.includes(id),
  }))
  const won = guesses.includes(answer)
  const over = won || state.gaveUp
  const latest = rows[rows.length - 1]
  const hint = over ? null : hintFor(t, guesses)
  const left = useMemo(
    () => characters.filter((c) => !guesses.includes(c.id)),
    [characters, guesses]
  )

  useEffect(() => {
    if (!storageKey) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(state))
    } catch {
      // storage unavailable
    }
  }, [storageKey, state])

  const update = (next: GameState) => {
    const ends = next.guesses.includes(answer) || next.gaveUp
    if (ends && !next.recorded)
      saveMysteryResult(
        mode,
        next.gaveUp ? null : bucketOf(next.guesses.length),
        STATS_KEY,
        BUCKET_LABELS.length
      )
    setState({ ...next, recorded: next.recorded || ends })
  }
  const guess = (id: string) => update({ ...state, guesses: [...guesses, id] })

  const share = async () => {
    const firstAt = (pred: (r: Row) => boolean) =>
      rows.findIndex(pred) + 1 || '–'
    const ok = await shareText(
      [
        `🏴‍☠️ One Piece of Data — Nakama-tic ${label}`,
        (won
          ? `Found in ${guesses.length} guesses`
          : `Gave up after ${guesses.length} guesses`) +
          (hints.length
            ? ` (${hints.length} ${hints.length === 1 ? 'hint' : 'hints'})`
            : ''),
        `First guess: ${rows[0]?.sim.toFixed(2) ?? '–'}`,
        `Top ${TOP} at guess #${firstAt((r) => !!r.rank)} · top 10 at #${firstAt((r) => (r.rank ?? 0) > TOP - 10)}`,
        'https://onepieceofdata.com/games/nakamatic',
      ].join('\n')
    )
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const [sortKey, desc] = sort
  const rest = rows
    .filter((r) => r !== latest)
    .sort((a, b) => SORTS[sortKey][1](a, b) * (desc ? -1 : 1))

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">
        The nearest character scores{' '}
        <b className="text-gray-900">{t.marks[0].toFixed(2)}</b>, the 10th{' '}
        <b className="text-gray-900">{t.marks[1].toFixed(2)}</b>, the {TOP}th{' '}
        <b className="text-gray-900">{t.marks[2].toFixed(2)}</b>.
      </p>

      {over ? (
        <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3 text-center">
          <p className="text-lg font-semibold">
            {won ? `🎉 Found in ${guesses.length} guesses!` : 'The answer was…'}
          </p>
          <Link
            to={`/characters/${encodeURIComponent(answer)}`}
            className="inline-block group"
          >
            <img
              src={getCharacterImageUrl(answer)}
              alt={name(answer)}
              className="w-24 h-24 rounded-full object-cover object-top mx-auto mb-2 bg-gray-100"
            />
            <p className="text-xl font-bold text-gray-900 group-hover:text-blue-600">
              {name(answer)}
            </p>
          </Link>
          <p className="text-sm text-gray-600">Nearest:</p>
          <ul className="flex flex-wrap justify-center gap-2 text-sm">
            {t.order.slice(0, 10).map((id) => (
              <li key={id}>
                <Link
                  to={`/characters/${encodeURIComponent(id)}`}
                  className="inline-flex items-center gap-1.5 pl-1 pr-3 py-1 rounded-full border border-gray-300 text-gray-700 hover:text-blue-600 hover:border-blue-300 transition-colors"
                >
                  <CharacterAvatar
                    id={id}
                    name={name(id)}
                    className="w-6 h-6 text-[10px]"
                  />
                  {name(id)}
                </Link>
              </li>
            ))}
          </ul>
          {mode === 'daily' && <NextDaily />}
          <div className="flex gap-2">
            <button
              type="button"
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
                type="button"
                onClick={onPlayAgain}
                className="flex-1 py-2.5 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors"
              >
                New character
              </button>
            )}
          </div>
        </div>
      ) : (
        <CharacterGuessInput
          characters={left}
          onGuess={guess}
          disabled={over}
          dropDown
        />
      )}

      {latest && (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-gray-500">
              <th className="pb-1 pr-2 font-semibold">#</th>
              <th className="pb-1 pr-2 font-semibold">Character</th>
              <th className="pb-1 pr-3 font-semibold text-right">Score</th>
              <th className="pb-1 font-semibold">Closeness</th>
            </tr>
          </thead>
          <tbody>
            <GuessRow r={latest} answer={answer} playing={!over} latest />
            {rest.length > 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="pt-3 pb-1 border-t border-gray-200 text-xs text-gray-500"
                >
                  Sort:
                  {(Object.keys(SORTS) as SortKey[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() =>
                        setSort([k, k === sortKey ? !desc : k === 'sim'])
                      }
                      className={`ml-2 ${k === sortKey ? 'font-semibold text-blue-600' : 'hover:text-gray-900'}`}
                    >
                      {SORTS[k][0]}
                      {k === sortKey && (desc ? ' ↓' : ' ↑')}
                    </button>
                  ))}
                </td>
              </tr>
            )}
            {rest.map((r) => (
              <GuessRow key={r.id} r={r} answer={answer} playing={!over} />
            ))}
          </tbody>
        </table>
      )}

      {!over && (
        <div className="flex justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={() =>
              hint &&
              update({
                ...state,
                guesses: [...guesses, hint],
                hints: [...hints, hint],
              })
            }
            disabled={!hint}
            className="px-4 py-2 border-2 border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-40"
          >
            💡 Hint
          </button>
          {guesses.length > 0 && (
            <button
              type="button"
              onClick={() => update({ ...state, gaveUp: true })}
              className="px-4 py-2 border-2 border-gray-300 text-red-600 font-semibold rounded-xl hover:bg-gray-50 transition-colors"
            >
              Give up
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function GuessRow({
  r,
  answer,
  playing,
  latest = false,
}: {
  r: Row
  answer: string
  playing: boolean
  latest?: boolean
}) {
  return (
    <tr>
      <td className="py-1.5 pr-2 text-gray-500 tabular-nums">{r.n}</td>
      <td
        className={`py-1.5 pr-2 font-semibold ${latest ? 'text-blue-600' : 'text-gray-900'}`}
      >
        {/* A new tab while playing, so a practice game isn't lost */}
        <Link
          to={`/characters/${encodeURIComponent(r.id)}`}
          target={playing ? '_blank' : undefined}
          rel={playing ? 'noopener' : undefined}
          className="inline-flex items-center gap-2 hover:text-blue-600 hover:underline"
        >
          <CharacterAvatar
            id={r.id}
            name={r.name}
            className="w-7 h-7 text-[10px]"
          />
          {r.name}
          {r.hint && <span title="Hint">💡</span>}
        </Link>
      </td>
      <td className="py-1.5 pr-3 text-right tabular-nums text-gray-900">
        {r.sim.toFixed(2)}
      </td>
      <td className="py-1.5 w-2/5">
        {r.id === answer ? (
          <span className="font-semibold text-green-700">🎯 Found!</span>
        ) : r.rank ? (
          <div className="flex items-center gap-2">
            <div className="h-2 flex-1 rounded-full bg-gray-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-500"
                style={{ width: `${(100 * r.rank) / TOP}%` }}
              />
            </div>
            <span className="w-14 text-right tabular-nums text-gray-600">
              {r.rank}/{TOP}
            </span>
          </div>
        ) : (
          <span className="text-gray-500">
            {r.sim > 0 ? '😐 lukewarm' : '🥶 cold'}
          </span>
        )}
      </td>
    </tr>
  )
}

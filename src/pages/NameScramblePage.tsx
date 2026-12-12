import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { fetchCharacters } from '../services/characterService'
import { todayKey } from '../services/mysteryCharacterService'
import {
  saveMysteryResult,
  type MysteryMode,
} from '../services/mysteryCharacterStatsService'
import {
  LENS,
  TIME,
  buildPool,
  pickRounds,
  resultEmoji,
  shuffle,
  type Result,
  type Round,
} from '../services/nameScrambleService'
import { shareText } from '../utils/shareGame'
import { CACHE } from '../constants/cache'
import GameHeader from '../components/games/GameHeader'
import NextDaily from '../components/games/NextDaily'
import ErrorState from '../components/common/ErrorState'

const STATS_KEY = 'opod-name-scramble-stats'
const TOTAL = LENS.length

const help = (
  <>
    <p>
      Unscramble {TOTAL} One Piece names, from 4 letters up to 11+. Use every
      letter. You have {TIME} seconds per name.
    </p>
    <ul>
      <li>⌫ remove a letter · 🧹 clear · 🔀 reshuffle (once)</li>
      <li>💡 shows the first letter, but halves the time left</li>
      <li>⏭ skip the name</li>
      <li>
        On a keyboard: type the letters, Backspace, Esc to clear, Space to
        reshuffle
      </li>
    </ul>
    <p>
      Score: 🟩 under 10s · 🟨 under 20s · 🟧 slower · 🟥 time ran out · ⬜
      skipped. Round (🟢) means the hint was used.
    </p>
    <p className="text-gray-500">
      Inspired by{' '}
      <a
        href="https://pzlgames.com/games/18words/"
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-600 hover:underline"
      >
        18 Words
      </a>
      .
    </p>
  </>
)

export default function NameScramblePage() {
  const [mode, setMode] = useState<MysteryMode>('daily')
  const [seed, setSeed] = useState(() => Math.random())
  const characters = useQuery({
    queryKey: ['characters'],
    queryFn: fetchCharacters,
    staleTime: CACHE.DEFAULT_STALE,
  })
  const pool = useMemo(
    () => (characters.data?.length ? buildPool(characters.data) : null),
    [characters.data]
  )
  const date = todayKey()
  const rounds = useMemo(
    () =>
      pool &&
      pickRounds(
        pool,
        mode === 'daily'
          ? `opod-name-scramble-${date}`
          : Math.floor(seed * 2 ** 32)
      ),
    [pool, mode, date, seed]
  )

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 pb-48 sm:pb-6">
      <GameHeader
        id="name-scramble"
        title="Name Scramble"
        help={help}
        stats={{
          statsKey: STATS_KEY,
          size: TOTAL,
          unit: 'names',
          note: `Score = names found out of ${TOTAL}; finding none counts as a loss.`,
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
      ) : !pool || !rounds ? (
        <div className="flex justify-center py-12">
          <span className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : (
        <Game
          key={mode === 'daily' ? date : `p${seed}`}
          rounds={rounds}
          valid={pool.valid}
          mode={mode}
          storageKey={
            mode === 'daily' ? `opod-name-scramble-daily-${date}` : null
          }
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
  rounds: Round[]
  results: Result[]
  recorded?: boolean
}

function load(key: string | null, rounds: Round[]): GameState {
  try {
    // The saved daily keeps its own rounds, so a data rebuild mid-day can't change it
    if (key) return JSON.parse(localStorage.getItem(key) ?? '')
  } catch {
    // no saved state
  }
  return { rounds, results: [] }
}

const btn =
  'px-5 py-2.5 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors'
const btn2 =
  'px-5 py-2.5 border-2 border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors'

function Game({
  rounds: fresh,
  valid,
  mode,
  storageKey,
  label,
  onPlayAgain,
}: {
  rounds: Round[]
  valid: Set<string>
  mode: MysteryMode
  storageKey: string | null
  label: string
  onPlayAgain: (() => void) | null
}) {
  const [state, setState] = useState(() => load(storageKey, fresh))
  const [playing, setPlaying] = useState(false)
  const [copied, setCopied] = useState(false)
  const { rounds, results } = state
  const cur = results.length
  const done = cur >= rounds.length
  const last = results[cur - 1]
  const found = results.filter((r) => r.ok).length

  useEffect(() => {
    if (!storageKey) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(state))
    } catch {
      // storage unavailable
    }
  }, [storageKey, state])

  const finish = (r: Result) => {
    const next = [...results, r]
    const over = next.length >= rounds.length
    if (over && !state.recorded) {
      const n = next.filter((x) => x.ok).length
      saveMysteryResult(mode, n || null, STATS_KEY, TOTAL, true)
    }
    setState({ ...state, results: next, recorded: state.recorded || over })
    if (!r.ok) setPlaying(false) // pause to show the answer
  }

  const share = async () => {
    const ok = await shareText(
      `🏴‍☠️ One Piece of Data — Name Scramble ${label}\n${found}/${rounds.length}\n${results.map(resultEmoji).join('')}\nhttps://onepieceofdata.com/games/name-scramble`
    )
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <div
        className="flex gap-1"
        aria-label={`${cur} of ${rounds.length} names played`}
      >
        {rounds.map((_, i) => {
          const r = results[i]
          return (
            <span
              key={i}
              className={`w-4 h-4 sm:w-5 sm:h-5 ${r?.hint ? 'rounded-full' : 'rounded'} ${
                r
                  ? r.pass
                    ? 'bg-gray-300'
                    : r.ok
                      ? 'bg-green-600'
                      : 'bg-red-600'
                  : i === cur
                    ? 'border-2 border-blue-600'
                    : 'border border-gray-300'
              }`}
            />
          )
        })}
      </div>

      {done ? (
        <>
          <p className="text-3xl font-bold text-gray-900">
            {found}
            <span className="text-gray-400 text-xl">/{rounds.length}</span>
          </p>
          {mode === 'daily' && <NextDaily />}
          <div className="flex gap-2">
            <button type="button" onClick={share} className={btn2}>
              {copied ? '✓ Copied!' : 'Share'}
            </button>
            {onPlayAgain && (
              <button type="button" onClick={onPlayAgain} className={btn}>
                Play again
              </button>
            )}
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-sm text-gray-700">
            {rounds.map((w, i) => (
              <li key={i}>
                {resultEmoji(results[i])}{' '}
                <Link
                  to={`/characters/${encodeURIComponent(w.characterId)}`}
                  className="hover:text-blue-600"
                >
                  <b className="text-gray-900">{w.word}</b> · {w.name}
                </Link>
                {results[i].ok && ` · ${results[i].t}s`}
              </li>
            ))}
          </ul>
        </>
      ) : playing ? (
        <>
          <Word key={cur} round={rounds[cur]} valid={valid} onDone={finish} />
          {last?.ok && (
            <p
              key={`ok${cur}`}
              className="text-sm text-green-700 animate-slide-up"
            >
              ✓ <b>{rounds[cur - 1].word}</b> · {rounds[cur - 1].name} ·{' '}
              {last.t}s
            </p>
          )}
        </>
      ) : (
        <>
          {last && !last.ok && (
            <p className="text-gray-900 text-center">
              {last.pass ? '⏭ Skipped.' : '⏰ Time is up!'} It was{' '}
              <b>{rounds[cur - 1].word}</b> · {rounds[cur - 1].name}
            </p>
          )}
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className={btn}
            autoFocus
          >
            {cur === 0
              ? 'Start'
              : last && !last.ok
                ? 'Next →'
                : `Continue (${cur + 1}/${rounds.length})`}
          </button>
        </>
      )}
    </div>
  )
}

function Countdown({ secs, onEnd }: { secs: number; onEnd: () => void }) {
  const [left, setLeft] = useState(secs)
  const endRef = useRef(onEnd)
  useEffect(() => {
    endRef.current = onEnd
  })
  useEffect(() => {
    const end = Date.now() + secs * 1000
    const id = setInterval(() => {
      const l = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      setLeft(l)
      if (!l) {
        clearInterval(id)
        endRef.current()
      }
    }, 200)
    return () => clearInterval(id)
  }, [secs])
  return (
    <span
      role="timer"
      className={`inline-flex items-center px-2.5 py-1 rounded-lg font-bold tabular-nums text-sm ${
        left <= 5 ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-900'
      }`}
    >
      ⏱ {left}s
    </span>
  )
}

function Word({
  round,
  valid,
  onDone,
}: {
  round: Round
  valid: Set<string>
  onDone: (r: Result) => void
}) {
  const { word } = round
  const [tiles, setTiles] = useState(round.tiles)
  const [picked, setPicked] = useState<number[]>([])
  const [shuffled, setShuffled] = useState(false)
  const [wrong, setWrong] = useState(false)
  const [start] = useState(Date.now)
  const [secs, setSecs] = useState(TIME) // halved by the hint; Countdown restarts when it changes
  const lock = secs < TIME ? 1 : 0 // the hinted first letter can't be removed
  const done = (r: Result) => onDone(lock ? { ...r, hint: true } : r)

  function add(i: number) {
    if (wrong || picked.includes(i)) return
    const next = [...picked, i]
    setPicked(next)
    if (next.length < word.length) return
    const guess = next.map((j) => tiles[j]).join('')
    if (guess === word || valid.has(guess))
      return done({ ok: true, t: Math.round((Date.now() - start) / 1000) })
    setWrong(true)
    setTimeout(() => setWrong(false), 400)
  }
  const back = () =>
    !wrong && picked.length > lock && setPicked(picked.slice(0, -1))
  const clear = () => !wrong && setPicked(picked.slice(0, lock))
  function reshuffle() {
    if (shuffled) return
    const next = shuffle(tiles, Math.random, (s) => s === tiles.join(''))
    setShuffled(true)
    setTiles(next)
    setPicked(lock ? [next.indexOf(word[0])] : [])
  }
  function hint() {
    if (lock || wrong) return
    setSecs(Math.max(1, Math.ceil((TIME * 1000 - (Date.now() - start)) / 2000)))
    setPicked([tiles.indexOf(word[0])])
  }

  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {})
  useEffect(() => {
    keyRef.current = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Backspace') back()
      else if (e.key === 'Escape') clear()
      else if (e.key === ' ') {
        e.preventDefault()
        reshuffle()
      } else if (/^[a-z]$/i.test(e.key)) {
        const i = tiles.findIndex(
          (l, j) => l === e.key.toUpperCase() && !picked.includes(j)
        )
        if (i >= 0) add(i)
      }
    }
  })
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e)
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  const tool =
    'min-w-12 h-11 px-3 border border-gray-300 rounded-lg font-semibold text-lg text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-40'
  // The answer stays on one line; slots shrink to fit long names on phones.
  const slot = `flex items-center justify-center aspect-square rounded-md sm:rounded-lg font-bold w-[min(3rem,calc((100vw-2rem)/var(--n)-0.25rem))] sm:w-14 ${
    word.length > 8 ? 'text-xl' : 'text-2xl'
  }`
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex items-center gap-2">
        <Countdown secs={secs} onEnd={() => done({ ok: false })} />
        {lock > 0 && (
          <span className="text-sm text-blue-600 font-semibold animate-slide-up">
            💡 Time halved
          </span>
        )}
      </div>
      <div
        style={{ '--n': word.length } as CSSProperties}
        className={`flex justify-center gap-1 sm:gap-1.5 ${wrong ? 'animate-shake' : ''}`}
        aria-live="polite"
        aria-label={`Answer: ${picked.map((j) => tiles[j]).join('')}`}
      >
        {tiles.map((_, k) => {
          const j = picked[k]
          return (
            <button
              key={k}
              type="button"
              onClick={back}
              aria-label="Remove last letter"
              className={`${slot} border-2 ${
                k < lock
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : j != null
                    ? wrong
                      ? 'border-red-600 text-red-600'
                      : 'border-blue-600 text-gray-900'
                    : 'border-gray-300'
              }`}
            >
              {j != null && tiles[j]}
            </button>
          )
        })}
      </div>
      {/* Letters and tools sit at the bottom on phones, within thumb reach. */}
      <div className="fixed inset-x-0 bottom-0 z-10 flex flex-col items-center gap-3 border-t border-gray-200 bg-white/95 backdrop-blur px-2 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:static sm:gap-5 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
        <div className="flex flex-wrap justify-center gap-1.5">
          {tiles.map((l, i) => (
            <button
              key={i}
              type="button"
              onClick={() => add(i)}
              disabled={picked.includes(i)}
              className="flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-lg bg-gray-900 text-white text-2xl font-bold shadow-md active:scale-95 transition disabled:opacity-15 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {l}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={back}
            disabled={picked.length <= lock}
            aria-label="Remove letter"
            title="Remove letter"
            className={tool}
          >
            ⌫
          </button>
          <button
            type="button"
            onClick={clear}
            disabled={picked.length <= lock}
            aria-label="Clear"
            title="Clear"
            className={tool}
          >
            🧹
          </button>
          <button
            type="button"
            onClick={reshuffle}
            disabled={shuffled}
            aria-label="Reshuffle (once)"
            title="Reshuffle (once)"
            className={tool}
          >
            🔀
          </button>
          <button
            type="button"
            onClick={hint}
            disabled={lock > 0}
            aria-label="First letter, halves the time"
            title="First letter, halves the time"
            className={tool}
          >
            💡 −⏱/2
          </button>
          <button
            type="button"
            onClick={() => done({ ok: false, pass: true })}
            aria-label="Skip"
            title="Skip"
            className={tool}
          >
            ⏭
          </button>
        </div>
      </div>
      <p className="hidden sm:block text-xs text-gray-500">
        Type the letters · Backspace removes · Esc clears · Space reshuffles
      </p>
    </div>
  )
}

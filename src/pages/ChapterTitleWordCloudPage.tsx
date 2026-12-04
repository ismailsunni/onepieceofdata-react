import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChartCard } from '../components/common/ChartCard'
import {
  CharacterWordCloud,
  type WordCloudMode,
} from '../components/analytics/CharacterWordCloudSection'
import { countTitleWords } from '../utils/chapterTitleWords'

const fetchChapterTitles = async (): Promise<
  { number: number; title: string | null }[]
> => {
  const res = await fetch('/data/chapters.json')
  if (!res.ok) throw new Error(`Chapters: HTTP ${res.status}`)
  return res.json()
}

const TOP_WORDS = 30

function ChapterTitleWordCloudPage() {
  const [minCount, setMinCount] = useState(3)
  const [mode, setMode] = useState<WordCloudMode>('flat')
  const [selected, setSelected] = useState<string | null>(null)

  const { data: chapters, isLoading } = useQuery({
    queryKey: ['chapter-titles'],
    queryFn: fetchChapterTitles,
    staleTime: 10 * 60 * 1000,
  })

  const words = useMemo(
    () => (chapters ? countTitleWords(chapters) : []),
    [chapters]
  )
  const maxCount = words[0]?.count ?? 0
  const items = useMemo(
    () =>
      words
        .filter((w) => w.count >= minCount)
        .map((w) => ({
          id: w.word.toLowerCase(),
          name: w.word,
          value: w.count,
          isSHP: false,
        })),
    [words, minCount]
  )
  const selectedWord = words.find((w) => w.word === selected)
  const titleOf = (n: number) => chapters?.find((c) => c.number === n)?.title

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <nav className="flex items-center gap-2 text-sm text-gray-500 mb-4">
          <Link
            to="/analytics"
            className="hover:text-gray-900 transition-colors"
          >
            Analytics
          </Link>
          <span aria-hidden="true">›</span>
          <span className="text-gray-900 font-medium">
            Chapter Title Word Cloud
          </span>
        </nav>

        <div className="bg-white border border-gray-200 rounded-xl p-5 mb-6">
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900">
            Chapter Title Word Cloud
          </h1>
          <p className="text-gray-600 text-lg mt-2">
            The words Oda uses most in chapter titles, sized by how many
            chapters use them
          </p>
        </div>

        <ChartCard
          title="Chapter Title Word Cloud"
          description="Each word counts once per chapter title. Common words like “the” and “of” are left out."
          downloadFileName="chapter-title-word-cloud"
          loading={isLoading}
          filters={
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <label className="flex items-center gap-2">
                <span className="text-gray-600">Min chapters</span>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, maxCount)}
                  value={minCount}
                  onChange={(e) =>
                    setMinCount(Math.max(1, parseInt(e.target.value, 10) || 1))
                  }
                  className="w-20 px-2 py-1 border border-gray-300 rounded-md bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 tabular-nums"
                />
              </label>
              <div
                className="inline-flex rounded-lg border border-gray-200 overflow-hidden"
                role="group"
                aria-label="Word cloud view mode"
              >
                {(['flat', 'sphere'] as const).map((v) => (
                  <button
                    key={v}
                    onClick={() => setMode(v)}
                    aria-pressed={mode === v}
                    className={`px-3 py-1.5 transition-colors ${
                      mode === v
                        ? 'bg-blue-600 text-white font-medium'
                        : 'bg-white text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {v === 'flat' ? '2D' : '3D'}
                  </button>
                ))}
              </div>
              <span className="text-gray-500 text-xs">
                Showing{' '}
                <span className="tabular-nums font-medium text-gray-700">
                  {items.length}
                </span>{' '}
                of <span className="tabular-nums">{words.length}</span> words
              </span>
            </div>
          }
        >
          <CharacterWordCloud
            items={items}
            minValue={minCount}
            maxValue={maxCount}
            suffix="ch"
            linkCharacters={false}
            mode={mode}
          />
        </ChartCard>

        <section className="bg-white border border-gray-200 rounded-xl p-5 mt-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">
            Top {TOP_WORDS} words
          </h2>
          <div className="flex flex-wrap gap-2">
            {words.slice(0, TOP_WORDS).map((w) => (
              <button
                key={w.word}
                onClick={() => setSelected(w.word === selected ? null : w.word)}
                aria-pressed={w.word === selected}
                className={`px-3 py-1 rounded-full border text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  w.word === selected
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                {w.word}{' '}
                <span className="tabular-nums opacity-70">{w.count}</span>
              </button>
            ))}
          </div>
          {selectedWord && (
            <ul className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-1 text-sm">
              {selectedWord.chapters.map((n) => (
                <li key={n}>
                  <Link
                    to={`/chapters/${n}`}
                    className="text-gray-700 hover:text-blue-600 transition-colors"
                  >
                    <span className="tabular-nums text-gray-400">#{n}</span>{' '}
                    {titleOf(n)?.replace(/<[^>]*>/g, ' ')}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  )
}

export default ChapterTitleWordCloudPage

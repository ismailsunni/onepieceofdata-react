import { Navigate, Link } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faImage,
  faQuestion,
  faBookOpen,
  faUsers,
  faUserSecret,
  faScissors,
} from '@fortawesome/free-solid-svg-icons'
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'

const GAMES: {
  path: string
  label: string
  description: string
  icon: IconDefinition
}[] = [
  {
    path: '/games/guess-character',
    label: 'Guess the Character',
    description:
      'Identify One Piece characters from their portrait image. 5 questions, timed!',
    icon: faImage,
  },
  {
    path: '/games/who-am-i',
    label: 'Who Am I?',
    description:
      'Guess the character from progressive hints. Fewer hints = more points!',
    icon: faQuestion,
  },
  {
    path: '/games/one-chapter-wonders',
    label: 'One-Chapter Wonders',
    description:
      'A character appears in just one chapter — place where they showed up. Three modes: 4 options, all arcs, or guess the chapter.',
    icon: faBookOpen,
  },
  {
    path: '/games/name-them-all',
    label: 'Name Them All',
    description:
      'Name every character in an arc, a saga, either side of the time skip or the whole story — against the clock. Wrong guesses count!',
    icon: faUsers,
  },
  {
    path: '/games/mystery-character',
    label: 'Mystery Character',
    description:
      'A daily mystery character in 8 guesses. Each guess compares debut arc, saga, chapters, bounty, devil fruit and more.',
    icon: faUserSecret,
  },
  {
    path: '/games/chop-chop',
    label: 'Chop-Chop Hangman',
    description:
      'Guess a daily character name letter by letter. Every wrong letter chops a body part off the clown pirate.',
    icon: faScissors,
  },
]

export default function GamesIndexPage() {
  // If there's only one game, redirect directly to it
  if (GAMES.length === 1) {
    return <Navigate to={GAMES[0].path} replace />
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Games</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {GAMES.map((game) => (
          <Link
            key={game.path}
            to={game.path}
            className="bg-white border border-gray-200 rounded-xl p-6 hover:border-gray-300 hover:shadow-md transition-all duration-200 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <div className="flex items-center gap-4 mb-3">
              <div className="inline-flex items-center justify-center w-10 h-10 bg-blue-100 text-blue-600 rounded-lg group-hover:bg-blue-200 transition-colors">
                <FontAwesomeIcon
                  icon={game.icon}
                  aria-hidden="true"
                  className="w-5 h-5"
                />
              </div>
              <h2 className="text-lg font-semibold text-gray-900">
                {game.label}
              </h2>
            </div>
            <p className="text-sm text-gray-700">{game.description}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}

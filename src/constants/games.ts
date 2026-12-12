import {
  faImage,
  faQuestion,
  faBookOpen,
  faUsers,
  faUserSecret,
  faScissors,
  faTableCells,
  faShuffle,
  faHandshake,
} from '@fortawesome/free-solid-svg-icons'
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'

export const GAMES: {
  path: string
  label: string
  description: string
  icon: IconDefinition
  category: 'Word' | 'Deduction' | 'Quiz'
  /** Gradient of the card's icon tile. */
  tile: string
  badge?: string
  /** localStorage prefix of the daily game's saved state; puts it in the Daily row. */
  daily?: string
}[] = [
  {
    path: '/games/mystery-character',
    label: 'Mystery Character',
    description:
      'A daily mystery character in 8 guesses. Each guess compares debut arc, saga, chapters, bounty, devil fruit and more.',
    icon: faUserSecret,
    category: 'Deduction',
    tile: 'from-sky-400 to-indigo-600',
    daily: 'opod-mystery-daily-',
  },
  {
    path: '/games/nakamatic',
    label: 'Nakama-tic',
    description:
      'Find the secret character by how much they share the story. Every guess ranks how close it is.',
    icon: faHandshake,
    category: 'Deduction',
    tile: 'from-violet-400 to-purple-700',
    badge: 'New',
    daily: 'opod-nakamatic-daily-',
  },
  {
    path: '/games/name-scramble',
    label: 'Name Scramble',
    description:
      'Unscramble 8 character names, from 4 letters to 11+. 30 seconds per name, with a reshuffle and a first-letter hint.',
    icon: faShuffle,
    category: 'Word',
    tile: 'from-amber-400 to-orange-600',
    badge: 'New',
    daily: 'opod-name-scramble-daily-',
  },
  {
    path: '/games/chop-chop',
    label: 'Chop-Chop Hangman',
    description:
      'Guess a daily character name letter by letter. Every wrong letter chops a body part off the clown pirate.',
    icon: faScissors,
    category: 'Word',
    tile: 'from-red-400 to-rose-600',
    daily: 'opod-chop-chop-daily-',
  },
  {
    path: '/games/poneglyph',
    label: 'Poneglyph',
    description:
      'A daily crossword of character names with its letters scrambled. Swap tiles to restore it before you run out of swaps.',
    icon: faTableCells,
    category: 'Word',
    tile: 'from-teal-400 to-emerald-700',
    daily: 'opod-poneglyph-daily-',
  },
  {
    path: '/games/guess-character',
    label: 'Guess the Character',
    description:
      'Identify One Piece characters from their portrait image. 5 questions, timed!',
    icon: faImage,
    category: 'Quiz',
    tile: 'from-cyan-400 to-blue-600',
  },
  {
    path: '/games/who-am-i',
    label: 'Who Am I?',
    description:
      'Guess the character from progressive hints. Fewer hints = more points!',
    icon: faQuestion,
    category: 'Quiz',
    tile: 'from-fuchsia-400 to-pink-600',
  },
  {
    path: '/games/one-chapter-wonders',
    label: 'One-Chapter Wonders',
    description:
      'A character appears in just one chapter — place where they showed up. Three modes: 4 options, all arcs, or guess the chapter.',
    icon: faBookOpen,
    category: 'Quiz',
    tile: 'from-lime-400 to-green-600',
  },
  {
    path: '/games/name-them-all',
    label: 'Name Them All',
    description:
      'Name every character in an arc, a saga, either side of the time skip or the whole story — against the clock. Wrong guesses count!',
    icon: faUsers,
    category: 'Quiz',
    tile: 'from-slate-400 to-slate-600',
  },
]

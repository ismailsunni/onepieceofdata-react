import {
  faImage,
  faQuestion,
  faBookOpen,
  faUsers,
  faUserSecret,
  faScissors,
  faTableCells,
} from '@fortawesome/free-solid-svg-icons'
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'

export const GAMES: {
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
  {
    path: '/games/poneglyph',
    label: 'Poneglyph',
    description:
      'A daily crossword of character names with its letters scrambled. Swap tiles to restore it before you run out of swaps.',
    icon: faTableCells,
  },
]

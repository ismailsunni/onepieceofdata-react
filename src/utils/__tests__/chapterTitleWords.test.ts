import { describe, expect, it } from 'vitest'
import { countTitleWords } from '../chapterTitleWords'

describe('countTitleWords', () => {
  it('counts each word once per chapter, ignoring case, markup and stop words', () => {
    const result = countTitleWords([
      { number: 1, title: 'Romance Dawn —The Dawn of the Adventure—' },
      { number: 2, title: 'The dawn<br />of a <nowiki>New</nowiki> World' },
      { number: 3, title: "Luffy's Adventure" },
      { number: 4, title: null },
    ])
    const byWord = Object.fromEntries(result.map((w) => [w.word, w]))
    expect(byWord.Dawn).toMatchObject({ count: 2, chapters: [1, 2] })
    expect(byWord.Adventure.chapters).toEqual([1, 3])
    expect(byWord.Luffy.count).toBe(1)
    expect(byWord.New.count).toBe(1)
    expect(result.map((w) => w.word.toLowerCase())).not.toContain('the')
    expect(result.map((w) => w.word.toLowerCase())).not.toContain('nowiki')
  })
})

const STOP_WORDS = new Set(
  `a an the and or but of in on at to for from by with into onto over under
  as is are was were be been am it its this that these those there here
  i me my you your he him his she her we our they them their who what
  when where why how not no do does did will can just all so if up out
  vs nowiki br`.split(/\s+/)
)

export interface TitleWord {
  word: string
  count: number
  chapters: number[]
}

/** Count words across chapter titles, case-insensitive, skipping stop words. */
export function countTitleWords(
  chapters: { number: number; title: string | null }[]
): TitleWord[] {
  type Entry = TitleWord & { forms: Map<string, number> }
  const words = new Map<string, Entry>()
  for (const { number, title } of chapters) {
    const text = (title ?? '').replace(/<[^>]*>/g, ' ')
    const seen = new Set<string>()
    for (const raw of text.match(/\p{L}+(?:['’-]\p{L}+)*/gu) ?? []) {
      const form = raw.replace(/['’]s$/i, '')
      const key = form.toLowerCase()
      if (key.length < 2 || STOP_WORDS.has(key) || seen.has(key)) continue
      seen.add(key)
      const entry: Entry = words.get(key) ?? {
        word: form,
        count: 0,
        chapters: [],
        forms: new Map(),
      }
      entry.count++
      entry.chapters.push(number)
      entry.forms.set(form, (entry.forms.get(form) ?? 0) + 1)
      words.set(key, entry)
    }
  }
  return [...words.values()]
    .map(({ forms, ...w }) => ({
      ...w,
      word: [...forms].sort((a, b) => b[1] - a[1])[0][0],
    }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
}

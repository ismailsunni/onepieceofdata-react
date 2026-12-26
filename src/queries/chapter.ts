import { queryOptions } from '@tanstack/react-query'
import { supabase } from '../services/supabase'
import { logger } from '../utils/logger'
import { Arc } from '../types/arc'
import { Character } from '../types/character'
import { Chapter } from '../types/chapter'

// Service function to fetch a single chapter by number
async function fetchChapterByNumber(
  chapterNumber: number
): Promise<Chapter | null> {
  if (!supabase) {
    logger.error('Supabase client is not initialized')
    return null
  }

  const { data, error } = await supabase
    .from('chapter')
    .select('*')
    .eq('number', chapterNumber)
    .maybeSingle()

  if (error) throw error

  return data
}

// Service function to fetch characters that appear in this chapter
async function fetchCharactersByChapter(
  chapterNumber: number
): Promise<Character[]> {
  if (!supabase) {
    logger.error('Supabase client is not initialized')
    return []
  }

  const { data, error } = await supabase
    .from('character')
    .select('*')
    .contains('chapter_list', [chapterNumber])
    .order('first_appearance', { ascending: true })

  if (error) throw error

  return data || []
}

type ArcWithSagaRange = Arc & {
  saga?: { title: string; start_chapter: number; end_chapter: number }
}

// Service function to fetch arc for this chapter
async function fetchArcByChapter(
  chapterNumber: number
): Promise<ArcWithSagaRange | null> {
  if (!supabase) {
    logger.error('Supabase client is not initialized')
    return null
  }

  const { data, error } = await supabase
    .from('arc')
    .select('*, saga:saga_id(title, start_chapter, end_chapter)')
    .lte('start_chapter', chapterNumber)
    .gte('end_chapter', chapterNumber)
    .maybeSingle()

  if (error) throw error

  return data
}

// Shared by ChapterDetailPage and the build-time prefetch
export const chapterQueries = (n: number) => ({
  chapter: queryOptions({
    queryKey: ['chapter', n],
    queryFn: () => fetchChapterByNumber(n),
    staleTime: Infinity,
  }),
  characters: queryOptions({
    queryKey: ['chapter-characters', n],
    queryFn: () => fetchCharactersByChapter(n),
    staleTime: Infinity,
  }),
  arc: queryOptions({
    queryKey: ['chapter-arc', n],
    queryFn: () => fetchArcByChapter(n),
    staleTime: Infinity,
  }),
})

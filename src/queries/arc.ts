import { queryOptions } from '@tanstack/react-query'
import { supabase } from '../services/supabase'
import { logger } from '../utils/logger'
import { Arc } from '../types/arc'
import { Character } from '../types/character'
import { Chapter } from '../types/chapter'

// Service functions
async function fetchArcById(id: string): Promise<Arc | null> {
  if (!supabase) {
    logger.error('Supabase client is not initialized')
    return null
  }

  const { data, error } = await supabase
    .from('arc')
    .select('*, saga:saga_id(title)')
    .eq('arc_id', id)
    .maybeSingle()

  if (error) throw error

  return data
}

async function fetchChaptersByArc(
  startChapter: number,
  endChapter: number
): Promise<Chapter[]> {
  if (!supabase) {
    logger.error('Supabase client is not initialized')
    return []
  }

  const { data, error } = await supabase
    .from('chapter')
    .select('*')
    .gte('number', startChapter)
    .lte('number', endChapter)
    .order('number', { ascending: true })

  if (error) throw error

  return data || []
}

export async function fetchCharactersByArc(
  arcId: string
): Promise<Character[]> {
  if (!supabase) {
    logger.error('Supabase client is not initialized')
    return []
  }

  const { data, error } = await supabase
    .from('character')
    .select('*')
    .contains('arc_list', [arcId])
    .order('first_appearance', { ascending: true })

  if (error) throw error

  return data || []
}

// Shared by ArcDetailPage and the build-time prefetch
export const arcQuery = (id: string) =>
  queryOptions({
    queryKey: ['arc', id],
    queryFn: () => fetchArcById(id),
    staleTime: Infinity,
  })

export const arcChaptersQuery = (arc: Arc | null | undefined) =>
  queryOptions({
    queryKey: ['arc-chapters', arc?.start_chapter, arc?.end_chapter],
    queryFn: () => fetchChaptersByArc(arc!.start_chapter, arc!.end_chapter),
    staleTime: Infinity,
    enabled: !!arc,
  })

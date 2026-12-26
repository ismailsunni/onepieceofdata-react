import { queryOptions } from '@tanstack/react-query'
import { supabase } from '../services/supabase'
import { logger } from '../utils/logger'
import { Character } from '../types/character'
import { Chapter } from '../types/chapter'
import { Volume } from '../types/volume'

// Service functions
async function fetchVolumeByNumber(
  volumeNumber: number
): Promise<Volume | null> {
  if (!supabase) {
    logger.error('Supabase client is not initialized')
    return null
  }

  const { data, error } = await supabase
    .from('volume')
    .select('*')
    .eq('number', volumeNumber)
    .maybeSingle()

  if (error) throw error

  return data
}

async function fetchChaptersByVolume(volumeNumber: number): Promise<Chapter[]> {
  if (!supabase) {
    logger.error('Supabase client is not initialized')
    return []
  }

  const { data, error } = await supabase
    .from('chapter')
    .select('*')
    .eq('volume', volumeNumber)
    .order('number', { ascending: true })

  if (error) throw error

  return data || []
}

export async function fetchCharactersByVolume(
  volumeNumber: number
): Promise<Character[]> {
  if (!supabase) {
    logger.error('Supabase client is not initialized')
    return []
  }

  const { data, error } = await supabase
    .from('character')
    .select('*')
    .contains('volume_list', [volumeNumber])
    .order('first_appearance', { ascending: true })

  if (error) throw error

  return data || []
}

async function fetchCharactersByCoverVolume(
  volumeNumber: number
): Promise<Character[]> {
  if (!supabase) {
    logger.error('Supabase client is not initialized')
    return []
  }

  const { data, error } = await supabase
    .from('character')
    .select('*')
    .contains('cover_volume_list', [volumeNumber])
    .order('name', { ascending: true })

  if (error) throw error

  return data || []
}

// Shared by VolumeDetailPage and the build-time prefetch
export const volumeQueries = (n: number) => ({
  volume: queryOptions({
    queryKey: ['volume', n],
    queryFn: () => fetchVolumeByNumber(n),
    staleTime: Infinity,
  }),
  chapters: queryOptions({
    queryKey: ['volume-chapters', n],
    queryFn: () => fetchChaptersByVolume(n),
    staleTime: Infinity,
  }),
  coverCharacters: queryOptions({
    queryKey: ['volume-cover-characters', n],
    queryFn: () => fetchCharactersByCoverVolume(n),
    staleTime: Infinity,
  }),
})

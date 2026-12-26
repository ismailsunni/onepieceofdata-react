import { supabase } from './supabase'
import { logger } from '../utils/logger'
import { Saga } from '../types/arc'

/**
 * Fetch all sagas ordered by start_chapter.
 *
 * @returns Promise resolving to an array of Saga records, or [] on error.
 */
export async function fetchSagas(): Promise<Saga[]> {
  if (!supabase) {
    logger.error('Supabase client is not initialized')
    return []
  }

  const { data, error } = await supabase
    .from('saga')
    .select('*')
    .order('start_chapter', { ascending: true })

  if (error) throw error

  return data || []
}

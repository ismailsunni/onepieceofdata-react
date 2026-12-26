import { supabase } from './supabase'
import { logger } from '../utils/logger'
import { CharacterOccupation } from '../types/occupation'

export async function fetchOccupationsByCharacter(
  characterId: string
): Promise<CharacterOccupation[]> {
  if (!supabase) {
    logger.error('Supabase client is not initialized')
    return []
  }

  const { data, error } = await supabase
    .from('character_occupation')
    .select('*')
    .eq('character_id', characterId)
    .order('role')

  if (error) throw error

  return data || []
}

export async function fetchAllOccupations(): Promise<CharacterOccupation[]> {
  if (!supabase) {
    logger.error('Supabase client is not initialized')
    return []
  }

  const { data, error } = await supabase
    .from('character_occupation')
    .select('*')
    .order('role')

  if (error) throw error

  return data || []
}

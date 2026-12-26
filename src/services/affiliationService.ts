import { supabase } from './supabase'
import { logger } from '../utils/logger'
import { CharacterAffiliation } from '../types/affiliation'

export async function fetchAffiliationsByCharacter(
  characterId: string
): Promise<CharacterAffiliation[]> {
  if (!supabase) {
    logger.error('Supabase client is not initialized')
    return []
  }

  const { data, error } = await supabase
    .from('character_affiliation')
    .select('*')
    .eq('character_id', characterId)
    .order('group_name')

  if (error) throw error

  return data || []
}

export async function fetchAllAffiliations(): Promise<CharacterAffiliation[]> {
  if (!supabase) {
    logger.error('Supabase client is not initialized')
    return []
  }

  const { data, error } = await supabase
    .from('character_affiliation')
    .select('*')
    .order('group_name')

  if (error) throw error

  return data || []
}

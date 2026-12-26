import { supabase } from './supabase'
import { logger } from '../utils/logger'
import type { CharacterDevilFruit } from '../types/devilFruit'

export async function fetchDevilFruitsByCharacter(
  characterId: string
): Promise<CharacterDevilFruit[]> {
  if (!supabase) {
    logger.error('Supabase client is not initialized')
    return []
  }

  const { data, error } = await supabase
    .from('character_devil_fruit')
    .select('*')
    .eq('character_id', characterId)
    .order('fruit_name')

  if (error) throw error

  return data || []
}

export async function fetchAllDevilFruits(): Promise<CharacterDevilFruit[]> {
  if (!supabase) {
    logger.error('Supabase client is not initialized')
    return []
  }

  const { data, error } = await supabase
    .from('character_devil_fruit')
    .select('*')
    .order('fruit_name')

  if (error) throw error

  return data || []
}

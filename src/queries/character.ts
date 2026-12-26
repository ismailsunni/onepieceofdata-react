import { queryOptions } from '@tanstack/react-query'
import { supabase } from '../services/supabase'
import { fetchAffiliationsByCharacter } from '../services/affiliationService'
import { fetchDevilFruitsByCharacter } from '../services/devilFruitService'
import { fetchOccupationsByCharacter } from '../services/occupationService'
import { fetchCharacterSubgraph } from '../services/storyGraphService'
import { Character } from '../types/character'

async function fetchCharacterById(id: string): Promise<Character | null> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('character')
    .select('*')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data
}

/** Story graph relations below this confidence are hidden */
export const RELATION_MIN_CONFIDENCE = 0.7

// Shared by CharacterDetailPage and the build-time prefetch
export const characterQueries = (id: string) => ({
  character: queryOptions({
    queryKey: ['character', id],
    queryFn: () => fetchCharacterById(id),
    staleTime: Infinity,
  }),
  occupations: queryOptions({
    queryKey: ['character-occupations', id],
    queryFn: () => fetchOccupationsByCharacter(id),
    staleTime: Infinity,
  }),
  affiliations: queryOptions({
    queryKey: ['character-affiliations', id],
    queryFn: () => fetchAffiliationsByCharacter(id),
    staleTime: Infinity,
  }),
  devilFruits: queryOptions({
    queryKey: ['character-devil-fruits', id],
    queryFn: () => fetchDevilFruitsByCharacter(id),
    staleTime: Infinity,
  }),
  relations: queryOptions({
    queryKey: ['character-relations', id],
    queryFn: () => fetchCharacterSubgraph(id, RELATION_MIN_CONFIDENCE),
    staleTime: Infinity,
  }),
})

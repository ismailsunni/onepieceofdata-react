import { queryOptions } from '@tanstack/react-query'
import { fetchAllAffiliations } from '../services/affiliationService'
import { fetchCharacters } from '../services/characterService'
import { fetchAllDevilFruits } from '../services/devilFruitService'
import { fetchAllOccupations } from '../services/occupationService'
import { devilFruitSlug } from '../data/buildData'
import type { CharacterAffiliation } from '../types/affiliation'
import type { Character } from '../types/character'
import type { CharacterDevilFruit } from '../types/devilFruit'
import type { CharacterOccupation } from '../types/occupation'

const withCharacters = <T extends { character_id: string }>(
  rows: T[],
  characters: Character[]
) => {
  const byId = new Map(characters.map((c) => [c.id, c]))
  return rows.map((r) => {
    const c = byId.get(r.character_id)
    return {
      ...r,
      id: r.character_id,
      name: c?.name || r.character_id,
      characterStatus: c?.status || 'Unknown',
      bounty: c?.bounty ?? null,
      appearances: c?.appearance_count ?? null,
    }
  })
}

// Pure selectors, also used by the build-time prefetch
export const affiliationMembers = (
  group: string,
  rows: CharacterAffiliation[],
  characters: Character[]
) =>
  withCharacters(
    rows.filter((r) => r.group_name === group),
    characters
  )

export const occupationHolders = (
  role: string,
  rows: CharacterOccupation[],
  characters: Character[]
) =>
  withCharacters(
    rows.filter((r) => r.role === role),
    characters
  )

export const devilFruitUsers = (
  slug: string,
  rows: CharacterDevilFruit[],
  characters: Character[]
) =>
  withCharacters(
    rows.filter((r) => devilFruitSlug(r.fruit_name) === slug),
    characters
  )

export type AffiliationMember = ReturnType<typeof affiliationMembers>[number]
export type OccupationHolder = ReturnType<typeof occupationHolders>[number]

export const affiliationMembersQuery = (group: string) =>
  queryOptions({
    queryKey: ['affiliation-members', group],
    queryFn: async () =>
      affiliationMembers(
        group,
        ...(await Promise.all([fetchAllAffiliations(), fetchCharacters()]))
      ),
    staleTime: Infinity,
  })

export const occupationHoldersQuery = (role: string) =>
  queryOptions({
    queryKey: ['occupation-holders', role],
    queryFn: async () =>
      occupationHolders(
        role,
        ...(await Promise.all([fetchAllOccupations(), fetchCharacters()]))
      ),
    staleTime: Infinity,
  })

export const devilFruitUsersQuery = (slug: string) =>
  queryOptions({
    queryKey: ['devil-fruit-users', slug],
    queryFn: async () =>
      devilFruitUsers(
        slug,
        ...(await Promise.all([fetchAllDevilFruits(), fetchCharacters()]))
      ),
    staleTime: Infinity,
  })

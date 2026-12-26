import { supabase } from './supabase'
import { fetchCharacters } from './characterService'
import { GraphEdge, GraphNode, StoryGraphData } from '../types/storyGraph'

/**
 * Fetch the full story graph (~1,919 nodes, ~19,320 edges) from the static
 * file generated at build time (scripts/fetch-build-data.ts), so it doesn't
 * count against Supabase egress. Filters run client-side over the cached data.
 */
export async function fetchStoryGraph(): Promise<StoryGraphData> {
  const res = await fetch('/data/story-graph.json')
  if (!res.ok) throw new Error(`Story graph: HTTP ${res.status}`)
  return res.json()
}

export interface CharacterArcMembership {
  /** character.id → list of saga slugs (e.g. "east_blue") */
  sagas: Map<string, Set<string>>
  /** character.id → list of arc slugs (e.g. "romance_dawn") */
  arcs: Map<string, Set<string>>
}

/**
 * Fetch saga and arc slug membership for every character.
 *
 * Used by the Story Graph saga/arc filter to restrict the visible character
 * set to those who appeared in a chosen saga or arc. Cached aggressively.
 */
export async function fetchCharacterArcMembership(): Promise<CharacterArcMembership> {
  const rows = await fetchCharacters()
  const sagas = new Map<string, Set<string>>()
  const arcs = new Map<string, Set<string>>()
  for (const r of rows) {
    if (r.saga_list?.length) sagas.set(r.id, new Set(r.saga_list))
    if (r.arc_list?.length) arcs.set(r.id, new Set(r.arc_list))
  }
  return { sagas, arcs }
}

/**
 * One character's relationships: its edges at or above `minConfidence` and
 * the nodes on the other end (a few KB, versus ~1.5 MB for the full graph).
 */
export async function fetchCharacterSubgraph(
  characterId: string,
  minConfidence: number
): Promise<StoryGraphData> {
  const empty = { nodes: [], edges: [] }
  if (!supabase) return empty
  const nodeCols = 'id, type, canonical_name, source_id'
  const { data: node, error: nodeError } = await supabase
    .from('graph_nodes')
    .select(nodeCols)
    .eq('type', 'character')
    .eq('source_id', characterId)
    .maybeSingle()
  if (nodeError) throw nodeError
  if (!node) return empty
  const { data: edges, error } = await supabase
    .from('graph_edges')
    .select('id, subject_id, relation, object_id, confidence')
    .or(`subject_id.eq.${node.id},object_id.eq.${node.id}`)
    .gte('confidence', minConfidence)
  if (error) throw error
  const ids = [...new Set(edges.flatMap((e) => [e.subject_id, e.object_id]))]
  const { data: nodes, error: nodesError } = await supabase
    .from('graph_nodes')
    .select(nodeCols)
    .in('id', ids)
  if (nodesError) throw nodesError
  return { nodes: nodes as GraphNode[], edges: edges as GraphEdge[] }
}

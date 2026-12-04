// Bulk-fetches the Supabase tables needed at build time (prerender paths,
// loaders, sitemap, OG images) into one JSON file, so the build never issues
// per-page queries. Also writes the full character table and the story graph
// as static files the client loads instead of querying Supabase (saves egress).
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { loadEnv } from 'vite'
import { BUILD_DATA_PATH, type BuildData } from '../src/data/buildData'

const CHARACTERS_PATH = 'public/data/characters.json'
const STORY_GRAPH_PATH = 'public/data/story-graph.json'
const CHAPTERS_PATH = 'public/data/chapters.json'

// Local builds reuse the cache (refresh with `npm run fetch-data`); CI and
// Netlify always fetch fresh data
if (
  process.argv.includes('--if-missing') &&
  !process.env.CI &&
  !process.env.NETLIFY &&
  existsSync(BUILD_DATA_PATH) &&
  existsSync(CHARACTERS_PATH) &&
  existsSync(STORY_GRAPH_PATH) &&
  existsSync(CHAPTERS_PATH)
)
  process.exit(0)

const env = loadEnv('production', process.cwd(), 'VITE_')
const url = env.VITE_SUPABASE_URL
const key = env.VITE_SUPABASE_ANON_KEY
if (!url || !key)
  throw new Error('VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY missing')
const supabase = createClient(url, key)

const PAGE = 1000

async function fetchAll<T>(
  table: string,
  select: string,
  order: string
): Promise<T[]> {
  const rows: T[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from(table)
      .select(select)
      .order(order)
      .range(from, from + PAGE - 1)
    if (error) throw new Error(`${table}: ${error.message}`)
    rows.push(...(data as T[]))
    if (data.length < PAGE) return rows
  }
}

const started = Date.now()
const [
  allCharacters,
  graphNodes,
  graphEdges,
  arcs,
  sagas,
  chapters,
  volumes,
  affiliations,
  occupations,
  devilFruits,
] = await Promise.all([
  fetchAll<BuildData['characters'][number]>('character', '*', 'name'),
  fetchAll(
    'graph_nodes',
    'id,type,canonical_name,aliases,source_table,source_id',
    'id'
  ),
  fetchAll(
    'graph_edges',
    'id,subject_id,relation,object_id,evidence_chapter,evidence_text,confidence',
    'id'
  ),
  fetchAll<BuildData['arcs'][number]>('arc', '*', 'start_chapter'),
  fetchAll<BuildData['sagas'][number]>('saga', '*', 'start_chapter'),
  fetchAll<BuildData['chapters'][number]>('chapter', '*', 'number'),
  fetchAll<BuildData['volumes'][number]>('volume', '*', 'number'),
  fetchAll<BuildData['affiliations'][number]>(
    'character_affiliation',
    '*',
    'group_name'
  ),
  fetchAll<BuildData['occupations'][number]>(
    'character_occupation',
    '*',
    'role'
  ),
  fetchAll<BuildData['devilFruits'][number]>(
    'character_devil_fruit',
    '*',
    'fruit_name'
  ),
])

const data: BuildData = {
  fetchedAt: new Date().toISOString(),
  characters: allCharacters.filter((c) => c.name),
  arcs,
  sagas,
  chapters,
  volumes,
  affiliations,
  occupations,
  devilFruits,
}
mkdirSync(dirname(BUILD_DATA_PATH), { recursive: true })
writeFileSync(BUILD_DATA_PATH, JSON.stringify(data))
mkdirSync(dirname(CHARACTERS_PATH), { recursive: true })
writeFileSync(CHARACTERS_PATH, JSON.stringify(allCharacters))
writeFileSync(
  STORY_GRAPH_PATH,
  JSON.stringify({ nodes: graphNodes, edges: graphEdges })
)
writeFileSync(
  CHAPTERS_PATH,
  JSON.stringify(chapters.map(({ number, title }) => ({ number, title })))
)
console.log(
  `Build data: ${data.characters.length} characters, ${arcs.length} arcs, ${sagas.length} sagas, ` +
    `${chapters.length} chapters, ${volumes.length} volumes, ${affiliations.length} affiliation rows, ` +
    `${occupations.length} occupation rows, ${devilFruits.length} devil fruit rows ` +
    `(${Date.now() - started} ms)`
)

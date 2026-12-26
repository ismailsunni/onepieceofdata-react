// Build time: answers detail-page queries from the bulk snapshot written by
// scripts/fetch-build-data.ts instead of one Supabase request per page.
// Each resolver mirrors the filter, order and shape of the matching
// Supabase query in src/queries/.
import { readFileSync } from 'node:fs'
import { RELATION_MIN_CONFIDENCE } from '../queries/character'
import {
  affiliationMembers,
  devilFruitUsers,
  occupationHolders,
} from '../queries/members'
import { toChapterReleases } from '../utils/chapterReleases'
import type { GraphNode, StoryGraphData } from '../types/storyGraph'
import { BUILD_DATA_PATH, type BuildData } from './buildData'

type Row = Record<string, unknown>

const load = () => {
  const data: BuildData = JSON.parse(readFileSync(BUILD_DATA_PATH, 'utf8'))
  const read = (path: string) =>
    JSON.parse(readFileSync(`public/data/${path}`, 'utf8'))
  return {
    ...(data as unknown as Record<keyof BuildData, Row[]>),
    allCharacters: read('characters.json') as Row[],
    graph: read('story-graph.json') as StoryGraphData,
  }
}
let tables: ReturnType<typeof load> | undefined

// Postgres ascending order: NULLs last
const by =
  (key: string) =>
  (a: Row, b: Row): number => {
    const x = a[key] as string | number | null
    const y = b[key] as string | number | null
    if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1
    return typeof x === 'string'
      ? x.localeCompare(y as string, 'en')
      : x - (y as number)
  }

const has = (key: string, value: unknown) => (r: Row) =>
  (r[key] as unknown[] | null)?.includes(value) ?? false

// .single(): exactly one row, otherwise null
const single = (rows: Row[]) => (rows.length === 1 ? rows[0] : null)

const RESOLVERS: Record<
  string,
  (t: NonNullable<typeof tables>, ...args: never[]) => unknown
> = {
  character: (t, id: string) =>
    single(t.allCharacters.filter((c) => c.id === id)),
  'character-occupations': (t, id: string) =>
    t.occupations.filter((r) => r.character_id === id).sort(by('role')),
  'character-affiliations': (t, id: string) =>
    t.affiliations.filter((r) => r.character_id === id).sort(by('group_name')),
  'character-devil-fruits': (t, id: string) =>
    t.devilFruits.filter((r) => r.character_id === id).sort(by('fruit_name')),
  'character-relations': (t, id: string): StoryGraphData => {
    const pickNode = ({ id, type, canonical_name, source_id }: GraphNode) =>
      ({ id, type, canonical_name, source_id }) as GraphNode
    const node = t.graph.nodes.find(
      (n) => n.type === 'character' && n.source_id === id
    )
    if (!node) return { nodes: [], edges: [] }
    const edges = t.graph.edges
      .filter(
        (e) =>
          (e.subject_id === node.id || e.object_id === node.id) &&
          e.confidence >= RELATION_MIN_CONFIDENCE
      )
      .map(
        ({ id, subject_id, relation, object_id, confidence }) =>
          ({ id, subject_id, relation, object_id, confidence }) as never
      )
    const ids = new Set(edges.flatMap((e: Row) => [e.subject_id, e.object_id]))
    return {
      nodes: t.graph.nodes.filter((n) => ids.has(n.id)).map(pickNode),
      edges,
    }
  },
  chapter: (t, n: number) => single(t.chapters.filter((c) => c.number === n)),
  'chapter-characters': (t, n: number) =>
    t.allCharacters.filter(has('chapter_list', n)).sort(by('first_appearance')),
  'chapter-arc': (t, n: number) => {
    const arc = single(
      t.arcs.filter(
        (a) =>
          (a.start_chapter as number) <= n && (a.end_chapter as number) >= n
      )
    )
    const saga = arc && t.sagas.find((s) => s.saga_id === arc.saga_id)
    return (
      arc && {
        ...arc,
        saga: saga
          ? {
              title: saga.title,
              start_chapter: saga.start_chapter,
              end_chapter: saga.end_chapter,
            }
          : null,
      }
    )
  },
  volume: (t, n: number) => single(t.volumes.filter((v) => v.number === n)),
  'volume-chapters': (t, n: number) =>
    t.chapters.filter((c) => c.volume === n).sort(by('number')),
  'volume-cover-characters': (t, n: number) =>
    t.allCharacters.filter(has('cover_volume_list', n)).sort(by('name')),
  arc: (t, id: string) => {
    const arc = single(t.arcs.filter((a) => a.arc_id === id))
    const saga = arc && t.sagas.find((s) => s.saga_id === arc.saga_id)
    return arc && { ...arc, saga: saga ? { title: saga.title } : null }
  },
  'arc-chapters': (t, start: number, end: number) =>
    t.chapters
      .filter(
        (c) => (c.number as number) >= start && (c.number as number) <= end
      )
      .sort(by('number')),
  saga: (t, id: string) => single(t.sagas.filter((s) => s.saga_id === id)),
  'saga-arcs': (t, id: string) =>
    t.arcs.filter((a) => a.saga_id === id).sort(by('start_chapter')),
  'saga-volumes': (t, start: number, end: number) => {
    const volumes = t.chapters
      .filter(
        (c) =>
          (c.number as number) >= start &&
          (c.number as number) <= end &&
          c.volume != null
      )
      .map((c) => c.volume as number)
    return volumes.length
      ? { startVol: Math.min(...volumes), endVol: Math.max(...volumes) }
      : { startVol: null, endVol: null }
  },
  'chapter-releases': (t) =>
    toChapterReleases(t.chapters as never, t.arcs as never, t.sagas as never),
  'affiliation-members': (t, group: string) =>
    affiliationMembers(
      group,
      t.affiliations as never,
      t.allCharacters as never
    ),
  'occupation-holders': (t, role: string) =>
    occupationHolders(role, t.occupations as never, t.allCharacters as never),
  'devil-fruit-users': (t, slug: string) =>
    devilFruitUsers(slug, t.devilFruits as never, t.allCharacters as never),
}

/** Local answer for a query key, or undefined to fall back to Supabase */
export function resolveLocally(
  queryKey: readonly unknown[]
): (() => unknown) | undefined {
  const [name, ...args] = queryKey
  const resolve = RESOLVERS[name as string]
  if (!resolve) return undefined
  return () => {
    tables ??= load()
    return resolve(tables, ...(args as never[]))
  }
}

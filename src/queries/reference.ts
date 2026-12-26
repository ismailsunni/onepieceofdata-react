import { queryOptions } from '@tanstack/react-query'
import { fetchArcs } from '../services/arcService'
import { fetchSagas } from '../services/sagaService'

// Prerendered pages carry build-time data that only changes with a deploy, so
// queries hydrated from it never go stale.
export const arcsQuery = queryOptions({
  queryKey: ['arcs'],
  queryFn: fetchArcs,
  staleTime: Infinity,
})
export const sagasQuery = queryOptions({
  queryKey: ['sagas'],
  queryFn: fetchSagas,
  staleTime: Infinity,
})

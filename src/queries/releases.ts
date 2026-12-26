import { queryOptions } from '@tanstack/react-query'
import { fetchChapterReleases } from '../services/analytics/chapterAnalytics'

export const chapterReleasesQuery = queryOptions({
  queryKey: ['chapter-releases'],
  queryFn: fetchChapterReleases,
  staleTime: Infinity,
})

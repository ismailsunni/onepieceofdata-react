import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../supabase', () => ({ supabase: null }))
vi.mock('../../utils/logger', () => ({
  logger: { error: vi.fn() },
}))

import { fetchCharacters } from '../characterService'

const mockFetch = (res: Partial<Response> | Error) =>
  vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(() =>
      res instanceof Error
        ? Promise.reject(res)
        : Promise.resolve(res as Response)
    )

describe('fetchCharacters', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('returns characters from the static file', async () => {
    const rows = [{ id: 'luffy', name: 'Luffy' }]
    mockFetch({ ok: true, json: () => Promise.resolve(rows) })

    expect(await fetchCharacters()).toEqual(rows)
    expect(fetch).toHaveBeenCalledWith('/data/characters.json')
  })

  it('returns empty array on HTTP error', async () => {
    mockFetch({ ok: false, status: 404 })
    expect(await fetchCharacters()).toEqual([])
  })

  it('returns empty array when fetch throws', async () => {
    mockFetch(new Error('Network error'))
    expect(await fetchCharacters()).toEqual([])
  })
})

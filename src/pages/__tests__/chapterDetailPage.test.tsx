import { describe, it, expect, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const { result } = vi.hoisted(() => ({
  result: { data: null as unknown, error: null as unknown },
}))
// Every Supabase query resolves to `result`
vi.mock('../../services/supabase', () => {
  const chain: object = new Proxy(
    {},
    {
      get: (_, key) =>
        key === 'then'
          ? (resolve: (r: unknown) => void) => resolve(result)
          : () => chain,
    }
  )
  return { supabase: chain }
})

import ChapterDetailPage from '../ChapterDetailPage'

const newClient = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } })

const renderPage = (client: QueryClient) =>
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/chapters/175']}>
        <Routes>
          <Route path="/chapters/:number" element={<ChapterDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )

describe('ChapterDetailPage', () => {
  it('keeps prerendered content when Supabase fails', async () => {
    result.error = { message: 'blocked' }
    const client = newClient()
    client.setQueryData(['chapter', 175], { number: 175, title: 'Release' })
    renderPage(client)
    await act(() => client.invalidateQueries())
    expect(
      screen.getByRole('heading', { level: 1, name: 'Chapter 175' })
    ).toBeInTheDocument()
    expect(screen.queryByText('Chapter Not Found')).not.toBeInTheDocument()
  })

  it('offers a retry when nothing could be loaded', async () => {
    result.error = { message: 'blocked' }
    renderPage(newClient())
    expect(await screen.findByText('Try again')).toBeInTheDocument()
    expect(screen.queryByText('Chapter Not Found')).not.toBeInTheDocument()
  })

  it('says not found when the chapter does not exist', async () => {
    result.error = null
    renderPage(newClient())
    expect(await screen.findByText('Chapter Not Found')).toBeInTheDocument()
  })
})

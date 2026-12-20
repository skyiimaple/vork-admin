import { VueQueryPlugin, QueryClient } from '@tanstack/vue-query'
import { createApp, effectScope, nextTick } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import { useAnalytics } from './use-analytics'

const scopes: ReturnType<typeof effectScope>[] = []
afterEach(() => {
  scopes.forEach((scope) => scope.stop())
  vi.unstubAllGlobals()
})
function setup() {
  // Deliberately synthetic API fixtures; these are not real visitor statistics.
  vi.stubGlobal('localStorage', { getItem: () => 'test-token' })
  const fetcher = vi.fn(async (url: string) =>
    Response.json({
      success: true,
      data: url.includes('/summary')
        ? {
            metrics: { visitors: 2, visits: 3, pageViews: 4, returningVisitors: 1 },
            sites: [],
            pages: [],
            regions: [],
          }
        : /visitors\/[^?]+\?/.test(url)
          ? {
              visitor: { visitorId: 'anonymous-fixture' },
              events: { list: [], pageIndex: 1, pageSize: 20, total: 41 },
            }
          : { list: [], pageIndex: 1, pageSize: 20, total: 41 },
    }),
  )
  vi.stubGlobal('fetch', fetcher)
  const app = createApp({})
  app.use(VueQueryPlugin, {
    queryClient: new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } }),
  })
  const scope = effectScope()
  scopes.push(scope)
  const state = app.runWithContext(() => scope.run(() => useAnalytics())!)
  return { state, fetcher }
}
it('requests overview and a single server page; site changes reset visitor paging', async () => {
  const { state, fetcher } = setup()
  await vi.waitFor(() =>
    expect(fetcher).toHaveBeenCalledWith(
      expect.stringContaining('/summary?days=7&site=all'),
      expect.anything(),
    ),
  )
  state.visitorPage.value = 2
  await vi.waitFor(() =>
    expect(fetcher).toHaveBeenCalledWith(
      expect.stringContaining('/visitors?site=all&pageIndex=2&pageSize=20'),
      expect.anything(),
    ),
  )
  state.site.value = 'tool'
  state.days.value = 30
  await nextTick()
  expect(state.visitorPage.value).toBe(1)
  await vi.waitFor(() =>
    expect(fetcher).toHaveBeenCalledWith(
      expect.stringContaining('/summary?days=30&site=tool'),
      expect.anything(),
    ),
  )
})
it('loads selected visitor event pages and resets paging when another visitor opens', async () => {
  const { state, fetcher } = setup()
  expect(fetcher.mock.calls.some(([url]) => url.includes('anonymous-fixture'))).toBe(false)
  state.openVisitor('anonymous-fixture')
  await vi.waitFor(() =>
    expect(fetcher).toHaveBeenCalledWith(
      expect.stringContaining('/visitors/anonymous-fixture?pageIndex=1&pageSize=20'),
      expect.anything(),
    ),
  )
  state.eventPage.value = 2
  await vi.waitFor(() =>
    expect(fetcher).toHaveBeenCalledWith(
      expect.stringContaining('/visitors/anonymous-fixture?pageIndex=2'),
      expect.anything(),
    ),
  )
  state.openVisitor('another-fixture')
  expect(state.eventPage.value).toBe(1)
  state.closeVisitor()
  expect(state.visitorId.value).toBe('')
})
it('exposes request failure and allows explicit retry', async () => {
  const { state, fetcher } = setup()
  await vi.waitFor(() => expect(state.summary.isSuccess.value).toBe(true))
  fetcher.mockRejectedValueOnce(new Error('offline'))
  await state.summary.refetch()
  expect(state.summary.isError.value).toBe(true)
  await state.summary.refetch()
  expect(state.summary.isSuccess.value).toBe(true)
})

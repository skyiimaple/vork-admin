import axios from 'axios'
import { VueQueryPlugin, QueryClient } from '@tanstack/vue-query'
import { createApp, effectScope, nextTick } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import { useAnalytics } from './use-analytics'

const scopes: ReturnType<typeof effectScope>[] = []
afterEach(() => {
  scopes.forEach((scope) => scope.stop())
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
function setup() {
  // Deliberately synthetic API fixtures; these are not real visitor statistics.
  vi.stubGlobal('localStorage', { getItem: () => 'test-token' })
  const fetcher = vi.spyOn(axios, 'request').mockImplementation(async (config) => {
    const url = String(config.url ?? '')
    return {
      status: 200,
      data: {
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
      },
    }
  })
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
      expect.objectContaining({ url: expect.stringContaining('/summary?days=7&site=all') }),
    ),
  )
  state.visitorPage.value = 2
  await vi.waitFor(() =>
    expect(fetcher).toHaveBeenCalledWith(
      expect.objectContaining({
        url: expect.stringContaining('/visitors?site=all&pageIndex=2&pageSize=20'),
      }),
    ),
  )
  state.site.value = 'tool'
  state.days.value = 30
  await nextTick()
  expect(state.visitorPage.value).toBe(1)
  await vi.waitFor(() =>
    expect(fetcher).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/summary?days=30&site=tool') }),
    ),
  )
})
it('loads selected visitor event pages and resets paging when another visitor opens', async () => {
  const { state, fetcher } = setup()
  expect(
    fetcher.mock.calls.some(([config]) => String(config.url ?? '').includes('anonymous-fixture')),
  ).toBe(false)
  state.openVisitor('anonymous-fixture')
  await vi.waitFor(() =>
    expect(fetcher).toHaveBeenCalledWith(
      expect.objectContaining({
        url: expect.stringContaining('/visitors/anonymous-fixture?pageIndex=1&pageSize=20'),
      }),
    ),
  )
  state.eventPage.value = 2
  await vi.waitFor(() =>
    expect(fetcher).toHaveBeenCalledWith(
      expect.objectContaining({
        url: expect.stringContaining('/visitors/anonymous-fixture?pageIndex=2'),
      }),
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

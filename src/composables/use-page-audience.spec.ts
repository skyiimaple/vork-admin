import { effectScope, readonly } from 'vue'
import { expect, it, vi } from 'vitest'
import { usePageAudience } from './use-page-audience'
import { api } from '@/api/client'
vi.mock('@/api/client', () => ({ api: vi.fn(), errorMessage: (error: Error) => error.message }))
it('expands and collapses read-only query results without mutating cached rows', async () => {
  const row = (id: string) => ({
    visitorId: id,
    account: null,
    country: 'CN',
    region: null,
    city: null,
    pageViews: 1,
  })
  const initial = readonly({ total: 5, list: [row('a'), row('b'), row('c')] })
  vi.mocked(api).mockResolvedValue({
    list: [row('d'), row('e')],
    total: 5,
    pageIndex: 2,
    pageSize: 3,
  })
  const scope = effectScope()
  const state = scope.run(() => usePageAudience({ site: 'blog', path: '/', days: 7, initial }))!
  await state.more()
  expect(state.rows.value).toHaveLength(5)
  expect(initial.list).toHaveLength(3)
  expect(state.error.value).toBe('')
  state.collapse()
  expect(state.rows.value).toHaveLength(3)
  expect(initial.list).toHaveLength(3)
  scope.stop()
})

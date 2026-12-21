import { afterEach, expect, it, vi } from 'vitest'
import type { Envelope } from './response'
import { api } from './client'

const envelope = (data: unknown, success = true): Envelope<unknown> => ({
  success,
  data,
  message: '无权访问',
  code: 403,
  msgType: 'text',
  timestamp: '2026-10-24',
})
afterEach(() => vi.unstubAllGlobals())
function mockStorage() {
  vi.stubGlobal('localStorage', { getItem: () => 'token', removeItem: vi.fn() })
}
it('unwraps authentication and forwards authorization', async () => {
  mockStorage()
  const fetcher = vi.fn().mockResolvedValue(Response.json(envelope({ id: 1 })))
  vi.stubGlobal('fetch', fetcher)
  expect(await api('/api/v1/auth/me')).toEqual({ id: 1 })
  expect(fetcher.mock.calls[0]?.[1].headers.get('Authorization')).toBe('Bearer token')
})
it('reads every page before exposing the existing full-list view shape', async () => {
  mockStorage()
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json(envelope({ list: [{ id: 1 }], pageIndex: 1, pageSize: 1, total: 2 })),
    )
    .mockResolvedValueOnce(
      Response.json(envelope({ list: [{ id: 2 }], pageIndex: 2, pageSize: 1, total: 2 })),
    )
  vi.stubGlobal('fetch', fetcher)
  expect(await api('/api/v1/admin/users')).toEqual({ users: [{ id: 1 }, { id: 2 }] })
  expect(fetcher.mock.calls[1]?.[0]).toContain('pageIndex=2')
})
it('returns a single admin posts page instead of collecting every article', async () => {
  mockStorage()
  const fetcher = vi.fn().mockResolvedValue(
    Response.json(
      envelope({
        list: [{ id: 1, title: 'slim' }],
        pageIndex: 1,
        pageSize: 20,
        total: 40,
      }),
    ),
  )
  vi.stubGlobal('fetch', fetcher)
  expect(await api('/api/v1/admin/posts')).toEqual({
    list: [{ id: 1, title: 'slim' }],
    pageIndex: 1,
    pageSize: 20,
    total: 40,
  })
  expect(fetcher).toHaveBeenCalledTimes(1)
  expect(fetcher.mock.calls[0]?.[0]).toBe('/api/v1/admin/posts')
})
it('rejects business failures even when HTTP is successful', async () => {
  mockStorage()
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(envelope(null, false))))
  await expect(api('/api/v1/auth/me')).rejects.toThrow('无权访问')
})

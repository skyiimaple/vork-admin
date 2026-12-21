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
it('uploads multipart files without forcing a JSON content type', async () => {
  mockStorage()
  const fetcher = vi.fn().mockResolvedValue(Response.json(envelope({ id: 9, name: 'note.txt' })))
  vi.stubGlobal('fetch', fetcher)
  const { apiForm } = await import('./client')
  const body = new FormData()
  body.append('file', new File(['hello'], 'note.txt', { type: 'text/plain' }))
  expect(await apiForm('/api/v1/admin/files', body)).toEqual({ id: 9, name: 'note.txt' })
  const headers = fetcher.mock.calls[0]?.[1].headers as Headers
  expect(headers.get('Authorization')).toBe('Bearer token')
  expect(headers.get('Content-Type')).toBeNull()
})
it('reads admin file bytes and surfaces JSON error messages', async () => {
  mockStorage()
  const { apiBlob } = await import('./client')
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response('hidden-bytes', {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Content-Disposition': 'inline; filename="note.txt"',
        },
      }),
    ),
  )
  const content = await apiBlob('/api/v1/admin/files/3/content')
  expect(content.contentType).toContain('text/plain')
  expect(await content.blob.text()).toBe('hidden-bytes')
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(Response.json(envelope(null, false), { status: 404 })),
  )
  await expect(apiBlob('/api/v1/admin/files/3/content')).rejects.toThrow('无权访问')
})
it('rejects business failures even when HTTP is successful', async () => {
  mockStorage()
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(envelope(null, false))))
  await expect(api('/api/v1/auth/me')).rejects.toThrow('无权访问')
})

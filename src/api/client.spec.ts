import axios from 'axios'
import { afterEach, expect, it, vi } from 'vitest'
import type { Envelope } from './response'
import { api, apiBlob, apiForm } from './client'

const envelope = (data: unknown, success = true): Envelope<unknown> => ({
  success,
  data,
  message: '无权访问',
  code: 403,
  msgType: 'text',
  timestamp: '2026-10-24',
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function mockStorage() {
  vi.stubGlobal('localStorage', { getItem: () => 'token', removeItem: vi.fn() })
}

it('unwraps authentication and forwards authorization', async () => {
  mockStorage()
  const req = vi.spyOn(axios, 'request').mockResolvedValue({
    status: 200,
    data: envelope({ id: 1 }),
  })
  expect(await api('/api/v1/auth/me')).toEqual({ id: 1 })
  expect((req.mock.calls[0]?.[0].headers as Record<string, string>)?.Authorization).toBe(
    'Bearer token',
  )
})

it('reads every page before exposing the existing full-list view shape', async () => {
  mockStorage()
  const req = vi
    .spyOn(axios, 'request')
    .mockResolvedValueOnce({
      status: 200,
      data: envelope({ list: [{ id: 1 }], pageIndex: 1, pageSize: 1, total: 2 }),
    })
    .mockResolvedValueOnce({
      status: 200,
      data: envelope({ list: [{ id: 2 }], pageIndex: 2, pageSize: 1, total: 2 }),
    })
  expect(await api('/api/v1/admin/users')).toEqual({ users: [{ id: 1 }, { id: 2 }] })
  expect(req.mock.calls[1]?.[0].url).toContain('pageIndex=2')
})

it('returns a single admin posts page instead of collecting every article', async () => {
  mockStorage()
  const req = vi.spyOn(axios, 'request').mockResolvedValue({
    status: 200,
    data: envelope({
      list: [{ id: 1, title: 'slim' }],
      pageIndex: 1,
      pageSize: 20,
      total: 40,
    }),
  })
  expect(await api('/api/v1/admin/posts')).toEqual({
    list: [{ id: 1, title: 'slim' }],
    pageIndex: 1,
    pageSize: 20,
    total: 40,
  })
  expect(req).toHaveBeenCalledTimes(1)
  expect(req.mock.calls[0]?.[0].url).toBe('/api/v1/admin/posts')
})

it('uploads multipart files without forcing a JSON content type', async () => {
  mockStorage()
  const req = vi.spyOn(axios, 'request').mockResolvedValue({
    status: 200,
    data: envelope({ id: 9, name: 'note.txt' }),
  })
  const body = new FormData()
  body.append('file', new File(['hello'], 'note.txt', { type: 'text/plain' }))
  expect(await apiForm('/api/v1/admin/files', body)).toEqual({ id: 9, name: 'note.txt' })
  const headers = req.mock.calls[0]?.[0].headers as Record<string, string>
  expect(headers.Authorization).toBe('Bearer token')
  expect(headers['Content-Type']).toBeUndefined()
})

it('reads admin file bytes and surfaces JSON error messages', async () => {
  mockStorage()
  const req = vi.spyOn(axios, 'request').mockResolvedValueOnce({
    status: 200,
    data: new Blob(['hidden-bytes'], { type: 'text/plain; charset=utf-8' }),
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'content-disposition': 'inline; filename="note.txt"',
    },
  })
  const content = await apiBlob('/api/v1/admin/files/3/content')
  expect(content.contentType).toContain('text/plain')
  expect(await content.blob.text()).toBe('hidden-bytes')

  req.mockResolvedValueOnce({
    status: 404,
    data: new Blob([JSON.stringify(envelope(null, false))], { type: 'application/json' }),
    headers: {},
  })
  await expect(apiBlob('/api/v1/admin/files/3/content')).rejects.toThrow('无权访问')
})

it('rejects business failures even when HTTP is successful', async () => {
  mockStorage()
  vi.spyOn(axios, 'request').mockResolvedValue({
    status: 200,
    data: envelope(null, false),
  })
  await expect(api('/api/v1/auth/me')).rejects.toThrow('无权访问')
})

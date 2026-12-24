import axios from 'axios'
import { afterEach, expect, it, vi } from 'vitest'
import type { Envelope } from './response'
import { listAdminFiles, uploadAdminFile } from './files'

const envelope = (data: unknown): Envelope<unknown> => ({
  success: true,
  data,
  message: '',
  code: 0,
  msgType: 'text',
  timestamp: '2026-12-21',
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('lists admin files with server-side folder, keyword and visibility filters', async () => {
  vi.stubGlobal('localStorage', { getItem: () => 'token', removeItem: vi.fn() })
  const req = vi.spyOn(axios, 'request').mockResolvedValue({
    status: 200,
    data: envelope({
      list: [{ id: 1, name: 'guide.html', visibility: 'HIDDEN', sizeBytes: 12 }],
      pageIndex: 2,
      pageSize: 20,
      total: 21,
    }),
  })
  const page = await listAdminFiles({
    pageIndex: 2,
    pageSize: 20,
    folder: 'learning',
    q: 'guide',
    visibility: 'HIDDEN',
  })
  expect(req.mock.calls[0]?.[0].url).toBe(
    '/api/v1/admin/files?pageIndex=2&pageSize=20&folder=learning&q=guide&visibility=HIDDEN',
  )
  expect(page.total).toBe(21)
  expect(page.list[0]?.visibility).toBe('HIDDEN')
})

it('uploads a file as multipart form data', async () => {
  vi.stubGlobal('localStorage', { getItem: () => 'token', removeItem: vi.fn() })
  const req = vi.spyOn(axios, 'request').mockResolvedValue({
    status: 200,
    data: envelope({ id: 4, name: 'note.md', visibility: 'HIDDEN' }),
  })
  const uploaded = await uploadAdminFile({
    file: new File(['# hi'], 'note.md', { type: 'text/markdown' }),
    folder: 'content',
    visibility: 'HIDDEN',
  })
  const config = req.mock.calls[0]?.[0]
  expect(config?.method).toBe('POST')
  expect(config?.data).toBeInstanceOf(FormData)
  expect((config?.data as FormData).get('folder')).toBe('content')
  expect((config?.data as FormData).get('visibility')).toBe('HIDDEN')
  expect(uploaded.id).toBe(4)
})

import axios from 'axios'
import { afterEach, expect, it, vi } from 'vitest'
import type { Envelope } from './response'
import {
  deleteAdminAsset,
  listAdminAssets,
  listAdminFiles,
  uploadAdminAsset,
  uploadAdminFile,
} from './files'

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

it('uploads public assets through the vork-assets proxy endpoint', async () => {
  vi.stubGlobal('localStorage', { getItem: () => 'token', removeItem: vi.fn() })
  const req = vi.spyOn(axios, 'request').mockResolvedValue({
    status: 200,
    data: envelope({
      id: 'asset-9',
      key: 'blog-profile/2026/12/avatar.png',
      url: 'https://assets.vorkweb.cn/blog-profile/2026/12/avatar.png',
      originalName: 'avatar.png',
      mimeType: 'image/png',
      sizeBytes: 12,
      storage: 'vork-assets',
    }),
  })
  const uploaded = await uploadAdminAsset({
    file: new File(['png'], 'avatar.png', { type: 'image/png' }),
    folder: 'blog-profile',
    key: 'blog-profile/avatar.png',
    visibility: 'private',
    bizType: 'blog_profile',
    bizId: 'avatar',
  })
  const config = req.mock.calls[0]?.[0]
  expect(config?.url).toBe('/api/v1/admin/files/assets')
  expect(config?.method).toBe('POST')
  expect((config?.data as FormData).get('folder')).toBe('blog-profile')
  expect((config?.data as FormData).get('key')).toBe('blog-profile/avatar.png')
  expect((config?.data as FormData).get('visibility')).toBe('private')
  expect((config?.data as FormData).get('bizType')).toBe('blog_profile')
  expect((config?.data as FormData).get('bizId')).toBe('avatar')
  expect(uploaded.url).toBe('https://assets.vorkweb.cn/blog-profile/2026/12/avatar.png')
})

it('lists and deletes assets through the vork-assets proxy endpoints', async () => {
  vi.stubGlobal('localStorage', { getItem: () => 'token', removeItem: vi.fn() })
  const req = vi
    .spyOn(axios, 'request')
    .mockResolvedValueOnce({
      status: 200,
      data: envelope({
        configured: true,
        list: [
          {
            id: 'asset-1',
            key: 'images/a.png',
            visibility: 'public',
            originalName: 'a.png',
            mimeType: 'image/png',
            sizeBytes: 120,
            bizType: 'blog_profile',
            bizId: 'avatar',
            uploadedBy: 'user:1',
            url: 'https://image.vorkweb.cn/images/a.png',
            createdAt: null,
            updatedAt: null,
          },
        ],
        total: 1,
        pageIndex: 1,
        pageSize: 20,
      }),
    })
    .mockResolvedValueOnce({ status: 200, data: envelope(null) })

  const page = await listAdminAssets({
    pageIndex: 1,
    pageSize: 20,
    prefix: 'images/',
    visibility: 'public',
    q: 'a.png',
  })
  expect(req.mock.calls[0]?.[0].url).toBe(
    '/api/v1/admin/files/assets?pageIndex=1&pageSize=20&visibility=public&prefix=images%2F&q=a.png',
  )
  expect(page.configured).toBe(true)
  expect(page.list[0]?.key).toBe('images/a.png')

  await deleteAdminAsset('asset/1')
  expect(req.mock.calls[1]?.[0].url).toBe('/api/v1/admin/files/assets/asset%2F1')
  expect(req.mock.calls[1]?.[0].method).toBe('DELETE')
})

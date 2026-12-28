import { api } from './client'
import type { Page } from './response'
import type {
  BlogBookmarkRecord,
  BlogCommentRecord,
  BlogConfigRecord,
  BlogProfileRecord,
  BlogWorkRecord,
} from './types'
import { toQuery } from '@/utils/blog'

export function listAdminWorks() {
  return api<BlogWorkRecord[]>('/api/v1/admin/blog/works')
}

export function createAdminWork(body: Omit<BlogWorkRecord, 'id' | 'createdAt' | 'updatedAt'>) {
  return api<BlogWorkRecord>('/api/v1/admin/blog/works', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function updateAdminWork(
  id: number,
  body: Omit<BlogWorkRecord, 'id' | 'createdAt' | 'updatedAt'>,
) {
  return api<BlogWorkRecord>(`/api/v1/admin/blog/works/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

export function deleteAdminWork(id: number) {
  return api<null>(`/api/v1/admin/blog/works/${id}`, { method: 'DELETE' })
}

export function listAdminBookmarks(query: {
  pageIndex?: number
  pageSize?: number
  category?: string
  q?: string
}) {
  return api<Page<BlogBookmarkRecord>>(
    `/api/v1/admin/blog/bookmarks${toQuery({
      pageIndex: query.pageIndex ?? 1,
      pageSize: query.pageSize ?? 20,
      category: query.category,
      q: query.q,
    })}`,
  )
}

export function createAdminBookmark(
  body: Omit<BlogBookmarkRecord, 'id' | 'createdAt' | 'updatedAt'>,
) {
  return api<BlogBookmarkRecord>('/api/v1/admin/blog/bookmarks', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function updateAdminBookmark(
  id: number,
  body: Omit<BlogBookmarkRecord, 'id' | 'createdAt' | 'updatedAt'>,
) {
  return api<BlogBookmarkRecord>(`/api/v1/admin/blog/bookmarks/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

export function deleteAdminBookmark(id: number) {
  return api<null>(`/api/v1/admin/blog/bookmarks/${id}`, { method: 'DELETE' })
}

export function getAdminProfile() {
  return api<BlogProfileRecord>('/api/v1/admin/blog/profile')
}

export function updateAdminProfile(body: BlogProfileRecord) {
  return api<BlogProfileRecord>('/api/v1/admin/blog/profile', {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

export function getAdminBlogConfig() {
  return api<BlogConfigRecord>('/api/v1/admin/blog/config')
}

export function updateAdminBlogConfig(body: Partial<BlogConfigRecord>) {
  return api<BlogConfigRecord>('/api/v1/admin/blog/config', {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

export function listAdminComments(query: {
  pageIndex?: number
  pageSize?: number
  status?: 'VISIBLE' | 'PENDING' | 'HIDDEN'
  postId?: number
  q?: string
}) {
  return api<Page<BlogCommentRecord>>(
    `/api/v1/admin/comments${toQuery({
      pageIndex: query.pageIndex ?? 1,
      pageSize: query.pageSize ?? 20,
      status: query.status,
      postId: query.postId,
      q: query.q,
    })}`,
  )
}

export function updateAdminCommentStatus(id: number, status: 'VISIBLE' | 'PENDING' | 'HIDDEN') {
  return api<{ id: number; status: string }>(`/api/v1/admin/comments/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export function replyAdminComment(id: number, content: string) {
  return api<BlogCommentRecord>(`/api/v1/admin/comments/${id}/reply`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  })
}

export function deleteAdminComment(id: number) {
  return api<null>(`/api/v1/admin/comments/${id}`, { method: 'DELETE' })
}

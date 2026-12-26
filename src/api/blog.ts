import { api } from './client'
import { collectPages, type Page } from './response'
import type {
  ArticleAuditLog,
  AuditLogQuery,
  ArchiveYearSummary,
  Category,
  CategoryInput,
  Post,
  PostInput,
  PostListQuery,
  PostMetaPatch,
  PostSummary,
  PublishToken,
  PublishTokenCreated,
  PublishTokenInput,
} from './types'
import { toQuery } from '@/utils/blog'

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : []
}

export function normalizePostSummary(raw: Partial<PostSummary> & { id: number }): PostSummary {
  return {
    id: raw.id,
    slug: raw.slug ?? '',
    title: raw.title ?? '',
    summary: raw.summary ?? '',
    category: raw.category ?? '',
    tags: asStringArray(raw.tags),
    status: raw.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT',
    publishedAt: raw.publishedAt ?? null,
    createdAt: raw.createdAt ?? null,
    updatedAt: raw.updatedAt ?? null,
    authorName: raw.authorName ?? '',
    source: raw.source === 'AI' ? 'AI' : 'MANUAL',
    sourceUrls: asStringArray(raw.sourceUrls),
    contentType:
      raw.contentType === 'WEEKLY_DIGEST' ? 'WEEKLY_DIGEST' : 'DEEP_DIVE',
    featured: Boolean(raw.featured),
    viewCount: Number(raw.viewCount) || 0,
    likeCount: Number(raw.likeCount) || 0,
    commentCount: Number(raw.commentCount) || 0,
  }
}

export function normalizePost(raw: Partial<Post> & { id: number }): Post {
  return {
    ...normalizePostSummary(raw),
    bodyMarkdown: raw.bodyMarkdown ?? '',
  }
}

export async function listAdminPosts(query: PostListQuery = {}): Promise<Page<PostSummary>> {
  const page = await api<Page<Partial<PostSummary> & { id: number }>>(
    `/api/v1/admin/posts${toQuery({
      pageIndex: query.pageIndex ?? 1,
      pageSize: query.pageSize ?? 20,
      status: query.status,
      category: query.category,
      tag: query.tag,
      contentType: query.contentType,
      featured: query.featured,
      q: query.q,
      from: query.from,
      to: query.to,
      source: query.source,
    })}`,
  )
  return {
    ...page,
    list: (page.list ?? []).map((item) => normalizePostSummary(item)),
  }
}

export async function getAdminPost(id: number): Promise<Post> {
  const post = await api<Partial<Post> & { id: number }>(`/api/v1/admin/posts/${id}`)
  return normalizePost(post)
}

export function createAdminPost(body: PostInput) {
  return api<Post>('/api/v1/admin/posts', { method: 'POST', body: JSON.stringify(body) }).then(
    (post) => normalizePost(post),
  )
}

export function updateAdminPost(id: number, body: PostInput) {
  return api<Post>(`/api/v1/admin/posts/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  }).then((post) => normalizePost(post))
}

export function deleteAdminPost(id: number) {
  return api<null>(`/api/v1/admin/posts/${id}`, { method: 'DELETE' })
}

export function patchAdminPostMeta(id: number, body: PostMetaPatch) {
  return api<Post>(`/api/v1/admin/posts/${id}/meta`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  }).then((post) => normalizePost(post))
}

export function listAdminArchiveYears() {
  return api<ArchiveYearSummary[]>('/api/v1/admin/posts/archive-years')
}

export function postToInput(post: Post, status: Post['status'] = post.status): PostInput {
  return {
    slug: post.slug,
    title: post.title,
    summary: post.summary,
    bodyMarkdown: post.bodyMarkdown,
    category: post.category,
    tags: post.tags,
    status,
    publishedAt: status === 'PUBLISHED' ? post.publishedAt : null,
    source: post.source,
    sourceUrls: post.sourceUrls,
    contentType: post.contentType,
    featured: post.featured,
  }
}

export async function listAllAdminCategories(): Promise<Category[]> {
  return collectPages<Category>((pageIndex, pageSize) =>
    api<Page<Category>>(`/api/v1/admin/categories${toQuery({ pageIndex, pageSize })}`),
  )
}

export function listPublicCategories() {
  return api<Category[]>('/api/v1/categories')
}

export async function loadManagedCategories(): Promise<Category[]> {
  try {
    return await listAllAdminCategories()
  } catch {
    return listPublicCategories()
  }
}

export function createCategory(body: CategoryInput) {
  return api<Category>('/api/v1/admin/categories', { method: 'POST', body: JSON.stringify(body) })
}

export function updateCategory(id: number, body: CategoryInput) {
  return api<Category>(`/api/v1/admin/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

export function deleteCategory(id: number) {
  return api<null>(`/api/v1/admin/categories/${id}`, { method: 'DELETE' })
}

export function listPublishTokens() {
  return api<PublishToken[]>('/api/v1/admin/publish-tokens')
}

export function createPublishToken(body: PublishTokenInput) {
  return api<PublishTokenCreated>('/api/v1/admin/publish-tokens', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function revokePublishToken(id: number) {
  return api<PublishToken>(`/api/v1/admin/publish-tokens/${id}/revoke`, { method: 'POST' })
}

export async function listAuditLogs(query: AuditLogQuery = {}): Promise<Page<ArticleAuditLog>> {
  return api<Page<ArticleAuditLog>>(
    `/api/v1/admin/posts/audit-logs${toQuery({
      pageIndex: query.pageIndex ?? 1,
      pageSize: query.pageSize ?? 20,
      postId: query.postId,
    })}`,
  )
}

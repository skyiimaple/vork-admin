import type { ArticleScope, PostContentType, PostSource, PostStatus } from '@/api/types'

export const CONTENT_TYPE_LABELS: Record<PostContentType, string> = {
  DEEP_DIVE: '深度稿',
  AI_BRIEF: 'AI 快讯',
  WEEKLY_DIGEST: '周报',
}

export const SOURCE_LABELS: Record<PostSource, string> = {
  MANUAL: '人工',
  AI: 'AI',
}

export const STATUS_LABELS: Record<PostStatus, string> = {
  DRAFT: '草稿',
  PUBLISHED: '已发布',
}

export const AUDIT_ACTION_LABELS: Record<'CREATE' | 'UPDATE' | 'PUBLISH' | 'DELETE', string> = {
  CREATE: '创建',
  UPDATE: '更新',
  PUBLISH: '发布',
  DELETE: '删除',
}

export const ARTICLE_SCOPE_LABELS: Record<ArticleScope, string> = {
  'article:list': '查看文章',
  'article:write': '编辑文章',
  'article:publish': '发布文章',
}

export function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim())
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function normalizeSourceUrls(values: string[]): string[] {
  const seen = new Set<string>()
  const next: string[] = []
  for (const value of values) {
    const url = value.trim()
    if (!url || seen.has(url)) continue
    seen.add(url)
    next.push(url)
  }
  return next
}

export function invalidSourceUrls(values: string[]): string[] {
  return normalizeSourceUrls(values).filter((url) => !isHttpUrl(url))
}

export function toQuery(query?: Record<string, unknown> | object): string {
  if (!query) return ''
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue
    params.set(key, String(value))
  }
  const encoded = params.toString()
  return encoded ? `?${encoded}` : ''
}

export function contentTypeLabel(value: string | null | undefined): string {
  if (value === 'AI_BRIEF' || value === 'WEEKLY_DIGEST' || value === 'DEEP_DIVE') {
    return CONTENT_TYPE_LABELS[value]
  }
  return CONTENT_TYPE_LABELS.DEEP_DIVE
}

export function sourceLabel(value: string | null | undefined): string {
  return value === 'AI' ? SOURCE_LABELS.AI : SOURCE_LABELS.MANUAL
}

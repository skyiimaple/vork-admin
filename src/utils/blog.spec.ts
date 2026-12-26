import { expect, it } from 'vitest'
import {
  contentTypeLabel,
  invalidSourceUrls,
  isHttpUrl,
  normalizeSourceUrls,
  sourceLabel,
  toQuery,
} from './blog'
import { withFallbackNav } from '../nav'

it('accepts only http and https source urls', () => {
  expect(isHttpUrl('https://example.com/a')).toBe(true)
  expect(isHttpUrl('http://example.com')).toBe(true)
  expect(isHttpUrl('ftp://example.com')).toBe(false)
  expect(isHttpUrl('not-a-url')).toBe(false)
  expect(normalizeSourceUrls([' https://a.example ', '', 'https://a.example'])).toEqual([
    'https://a.example',
  ])
  expect(invalidSourceUrls(['https://ok.example', 'javascript:alert(1)'])).toEqual([
    'javascript:alert(1)',
  ])
})

it('builds query strings and labels for cms filters', () => {
  expect(toQuery({ pageIndex: 1, q: '', featured: false, status: undefined })).toBe(
    '?pageIndex=1&featured=false',
  )
  expect(contentTypeLabel('WEEKLY_DIGEST')).toBe('每周汇总')
  expect(contentTypeLabel('AI_BRIEF')).toBe('深度文章')
  expect(sourceLabel('AI')).toBe('AI')
  expect(sourceLabel('MANUAL')).toBe('人工')
})

it('adds missing cms routes when api menus omit them', () => {
  const merged = withFallbackNav([
    {
      id: 4,
      title: '内容',
      route: null,
      type: 'DIRECTORY',
      icon: null,
      permissionCode: null,
      sortOrder: 2,
      children: [
        {
          id: 5,
          title: '文章',
          route: '/articles',
          type: 'MENU',
          icon: 'file-text',
          permissionCode: 'article:list',
          sortOrder: 1,
          children: [],
        },
      ],
    },
  ])
  const routes = merged.flatMap((group) => group.children.map((item) => item.route))
  expect(routes).toContain('/categories')
  expect(routes).toContain('/publish-tokens')
  expect(routes).toContain('/article-audit-logs')
  expect(routes).toContain('/blog-comments')
  expect(routes).toContain('/blog-works')
  expect(routes).toContain('/blog-bookmarks')
  expect(routes).toContain('/blog-archives')
  expect(routes).toContain('/blog-profile')
  expect(routes).toContain('/files')
})

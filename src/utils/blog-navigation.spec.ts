import { describe, expect, it } from 'vitest'
import {
  DEFAULT_BLOG_HEADER_LINKS,
  DEFAULT_BLOG_NAV_ITEMS,
  isSafeSiteOrHttpUrl,
  moveItem,
  validateBlogNavigation,
} from './blog-navigation'

describe('blog-navigation utils', () => {
  it('reorders items within bounds without mutating the source array', () => {
    const source = ['a', 'b', 'c']
    expect(moveItem(source, 0, -1)).toEqual(['a', 'b', 'c'])
    expect(moveItem(source, 2, 1)).toEqual(['a', 'b', 'c'])
    expect(moveItem(source, 0, 1)).toEqual(['b', 'a', 'c'])
    expect(moveItem(source, 2, -1)).toEqual(['a', 'c', 'b'])
    expect(source).toEqual(['a', 'b', 'c'])
  })

  it('validates safe site-relative and http/https URLs', () => {
    expect(isSafeSiteOrHttpUrl('/')).toBe(true)
    expect(isSafeSiteOrHttpUrl('/posts')).toBe(true)
    expect(isSafeSiteOrHttpUrl('https://tools.vorkweb.cn/')).toBe(true)
    expect(isSafeSiteOrHttpUrl('http://localhost:5174/about')).toBe(true)
    expect(isSafeSiteOrHttpUrl('')).toBe(false)
    expect(isSafeSiteOrHttpUrl('//evil.example/')).toBe(false)
    expect(isSafeSiteOrHttpUrl('javascript:alert(1)')).toBe(false)
  })

  it('validates nav items and header links before saving', () => {
    expect(validateBlogNavigation(DEFAULT_BLOG_NAV_ITEMS, DEFAULT_BLOG_HEADER_LINKS)).toBeNull()
    expect(
      validateBlogNavigation([{ label: '  ', path: '/', external: false, visible: true }], []),
    ).toBe('主导航第 1 项的显示名称不能为空')
    expect(
      validateBlogNavigation(
        [{ label: '错误链接', path: 'javascript:alert(1)', external: true, visible: true }],
        [],
      ),
    ).toContain('主导航「错误链接」')
    expect(
      validateBlogNavigation(
        [],
        [
          {
            label: '坏图标',
            url: 'https://example.com',
            iconType: 'icon',
            icon: 'Bad Icon',
            visible: true,
            external: true,
          },
        ],
      ),
    ).toContain('图标名称')
  })
})

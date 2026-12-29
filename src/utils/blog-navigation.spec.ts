import { describe, expect, it } from 'vitest'
import {
  DEFAULT_BLOG_HEADER_LINKS,
  DEFAULT_BLOG_NAV_ITEMS,
  findNavDuplicate,
  isSafeSiteOrHttpUrl,
  moveItem,
  normalizeLinkTarget,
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

    expect(normalizeLinkTarget('/')).toBe('/')
    expect(normalizeLinkTarget(' /Posts/ ')).toBe('/posts')
    expect(findNavDuplicate(DEFAULT_BLOG_NAV_ITEMS, { label: '文章', path: '/notes' })).toBe(
      '已存在同名导航「文章」',
    )
    expect(findNavDuplicate(DEFAULT_BLOG_NAV_ITEMS, { label: '新菜单', path: '/posts/' })).toBe(
      '已存在相同路径「/posts/」',
    )
    expect(
      findNavDuplicate(DEFAULT_BLOG_NAV_ITEMS, { label: '开源书签', path: '/collection' }),
    ).toBeNull()

    expect(
      validateBlogNavigation(
        [
          { label: '文章', path: '/posts', external: false, visible: true },
          { label: '文章', path: '/notes', external: false, visible: true },
        ],
        [],
      ),
    ).toBe('主导航不能包含重复名称「文章」')
    expect(
      validateBlogNavigation(
        [
          { label: '文章', path: '/posts', external: false, visible: true },
          { label: '技术', path: '/posts/', external: false, visible: true },
        ],
        [],
      ),
    ).toBe('主导航不能包含重复路径「/posts/」')
    expect(
      validateBlogNavigation(
        [],
        [
          {
            label: 'GitHub',
            url: 'https://github.com/a',
            iconType: 'icon',
            icon: 'github',
            visible: true,
            external: true,
          },
          {
            label: 'Repo',
            url: 'https://github.com/a/',
            iconType: 'icon',
            icon: 'code-xml',
            visible: true,
            external: true,
          },
        ],
      ),
    ).toBe('右侧外链不能包含重复链接「https://github.com/a/」')
  })
})

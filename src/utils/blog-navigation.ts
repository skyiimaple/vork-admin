import type { BlogHeaderLink, BlogNavItem } from '@/api/types'

export const DEFAULT_BLOG_NAV_ITEMS: BlogNavItem[] = [
  { label: '首页', path: '/', external: false, visible: true },
  { label: '文章', path: '/posts', external: false, visible: true },
  { label: '作品', path: '/works', external: false, visible: true },
  { label: '关于', path: '/about', external: false, visible: true },
]

export const DEFAULT_BLOG_HEADER_LINKS: BlogHeaderLink[] = [
  {
    label: 'vork-ui 组件库',
    url: 'https://ui.vorkweb.cn/',
    iconType: 'motion',
    icon: 'brand-vork',
    visible: true,
    external: true,
  },
  {
    label: "Maple's 工具箱",
    url: 'https://tools.vorkweb.cn/',
    iconType: 'icon',
    icon: 'toolbox',
    visible: true,
    external: true,
  },
  {
    label: 'MotionSVG Studio',
    url: 'https://svg.vorkweb.cn/',
    iconType: 'icon',
    icon: 'sparkles',
    visible: true,
    external: true,
  },
  {
    label: 'Maple 的 GitHub',
    url: 'https://github.com/skyiimaple',
    iconType: 'icon',
    icon: 'github',
    visible: true,
    external: true,
  },
]

export const NAV_PATH_PRESETS: Array<{ label: string; path: string }> = [
  { label: '首页', path: '/' },
  { label: '文章', path: '/posts' },
  { label: '作品', path: '/works' },
  { label: '开源书签', path: '/collection' },
  { label: '归档', path: '/archives' },
  { label: '关于', path: '/about' },
]

export function moveItem<T>(list: T[], index: number, delta: -1 | 1): T[] {
  const nextIndex = index + delta
  if (index < 0 || index >= list.length || nextIndex < 0 || nextIndex >= list.length) {
    return [...list]
  }
  const copy = [...list]
  const [moved] = copy.splice(index, 1)
  copy.splice(nextIndex, 0, moved!)
  return copy
}

export function isSafeSiteOrHttpUrl(value: string): boolean {
  const trimmed = value.trim()
  if (!trimmed) return false
  return (trimmed.startsWith('/') && !trimmed.startsWith('//')) || /^https?:\/\//i.test(trimmed)
}

export function normalizeLinkTarget(value: string): string {
  const trimmed = value.trim()
  if (trimmed === '/') return '/'
  return trimmed.replace(/\/+$/, '').toLowerCase()
}

export function findNavDuplicate(
  navItems: BlogNavItem[],
  candidate: { label: string; path: string },
): string | null {
  const labelKey = candidate.label.trim().toLowerCase()
  const pathKey = normalizeLinkTarget(candidate.path)
  for (const item of navItems) {
    if (labelKey && item.label.trim().toLowerCase() === labelKey) {
      return `已存在同名导航「${candidate.label.trim()}」`
    }
    if (pathKey && normalizeLinkTarget(item.path) === pathKey) {
      return `已存在相同路径「${candidate.path.trim()}」`
    }
  }
  return null
}

export function validateBlogNavigation(
  navItems: BlogNavItem[],
  headerLinks: BlogHeaderLink[],
): string | null {
  if (navItems.length > 12) return '顶部主导航最多支持 12 项'
  if (headerLinks.length > 12) return '顶部右侧图标外链最多支持 12 项'

  const seenNavLabels = new Set<string>()
  const seenNavPaths = new Set<string>()
  for (const [idx, item] of navItems.entries()) {
    const label = item.label.trim()
    const path = item.path.trim()
    if (!label) return `主导航第 ${idx + 1} 项的显示名称不能为空`
    if (!isSafeSiteOrHttpUrl(path)) {
      return `主导航「${label}」的链接必须为站内路径（以 / 开头）或 http/https URL`
    }
    const labelKey = label.toLowerCase()
    if (seenNavLabels.has(labelKey)) return `主导航不能包含重复名称「${label}」`
    seenNavLabels.add(labelKey)

    const pathKey = normalizeLinkTarget(path)
    if (seenNavPaths.has(pathKey)) return `主导航不能包含重复路径「${path}」`
    seenNavPaths.add(pathKey)
  }

  const seenLinkLabels = new Set<string>()
  const seenLinkUrls = new Set<string>()
  for (const [idx, link] of headerLinks.entries()) {
    const label = link.label.trim()
    const url = link.url.trim()
    if (!label) return `右侧图标第 ${idx + 1} 项的名称不能为空`
    if (!isSafeSiteOrHttpUrl(url)) {
      return `右侧图标「${label}」的链接必须为站内路径（以 / 开头）或 http/https URL`
    }
    const icon = link.icon.trim()
    if (!icon || !/^[a-z0-9-]+$/.test(icon)) {
      return `右侧图标「${label}」的图标名称仅支持小写字母、数字和短横线`
    }
    const labelKey = label.toLowerCase()
    if (seenLinkLabels.has(labelKey)) return `右侧外链不能包含重复名称「${label}」`
    seenLinkLabels.add(labelKey)

    const urlKey = normalizeLinkTarget(url)
    if (seenLinkUrls.has(urlKey)) return `右侧外链不能包含重复链接「${url}」`
    seenLinkUrls.add(urlKey)
  }
  return null
}

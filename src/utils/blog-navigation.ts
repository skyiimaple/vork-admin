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

export const HEADER_ICON_PRESETS: Array<{
  label: string
  icon: string
  iconType: 'icon' | 'motion'
}> = [
  { label: 'brand-vork', icon: 'brand-vork', iconType: 'motion' },
  { label: 'brand-vork-space', icon: 'brand-vork-space', iconType: 'motion' },
  { label: 'toolbox', icon: 'toolbox', iconType: 'icon' },
  { label: 'sparkles', icon: 'sparkles', iconType: 'icon' },
  { label: 'github', icon: 'github', iconType: 'icon' },
  { label: 'globe', icon: 'globe', iconType: 'icon' },
  { label: 'rocket', icon: 'rocket', iconType: 'icon' },
  { label: 'book-open', icon: 'book-open', iconType: 'icon' },
  { label: 'code-xml', icon: 'code-xml', iconType: 'icon' },
  { label: 'send', icon: 'send', iconType: 'icon' },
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

export function validateBlogNavigation(
  navItems: BlogNavItem[],
  headerLinks: BlogHeaderLink[],
): string | null {
  for (const [idx, item] of navItems.entries()) {
    if (!item.label.trim()) return `主导航第 ${idx + 1} 项的显示名称不能为空`
    if (!isSafeSiteOrHttpUrl(item.path)) {
      return `主导航「${item.label.trim()}」的链接必须为站内路径（以 / 开头）或 http/https URL`
    }
  }
  for (const [idx, link] of headerLinks.entries()) {
    if (!link.label.trim()) return `右侧图标第 ${idx + 1} 项的名称不能为空`
    if (!isSafeSiteOrHttpUrl(link.url)) {
      return `右侧图标「${link.label.trim()}」的链接必须为站内路径（以 / 开头）或 http/https URL`
    }
    const icon = link.icon.trim()
    if (!icon || !/^[a-z0-9-]+$/.test(icon)) {
      return `右侧图标「${link.label.trim()}」的图标名称仅支持小写字母、数字和短横线`
    }
  }
  return null
}

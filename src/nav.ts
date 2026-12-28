import type { MenuNode } from '@/api/types'

export const navIcons: Record<string, string> = {
  'layout-dashboard': 'layout-dashboard',
  'chart-no-axes-combined': 'chart-no-axes-combined',
  'message-square': 'message-square',
  'file-text': 'file-text',
  sparkles: 'sparkles',
  'brain-circuit': 'brain-circuit',
  users: 'users',
  shield: 'shield',
  menu: 'menu',
  lock: 'lock',
  'circle-user': 'circle-user',
  folder: 'folder',
  key: 'key',
  'clipboard-list': 'clipboard-list',
  smartphone: 'smartphone',
  files: 'folder',
  'message-square-dot': 'message-square-dot',
  package: 'package',
  bookmark: 'bookmark',
  history: 'history',
  'link-2': 'link-2',
}

export function resolveNavIcon(icon: string | null | undefined): string {
  if (!icon) return 'circle'
  return navIcons[icon] ?? icon
}

export const fallbackNav: MenuNode[] = [
  {
    id: 1,
    title: '概览',
    route: null,
    type: 'DIRECTORY',
    icon: null,
    permissionCode: null,
    sortOrder: 1,
    children: [
      {
        id: 2,
        title: '看板',
        route: '/dashboard',
        type: 'MENU',
        icon: 'layout-dashboard',
        permissionCode: 'dashboard:view',
        sortOrder: 1,
        children: [],
      },
      {
        id: 12,
        title: '访问统计',
        route: '/analytics',
        type: 'MENU',
        icon: 'chart-no-axes-combined',
        permissionCode: 'analytics:read',
        sortOrder: 3,
        children: [],
      },
      {
        id: 3,
        title: 'Chats',
        route: '/chats',
        type: 'MENU',
        icon: 'message-square',
        permissionCode: 'chat:view',
        sortOrder: 2,
        children: [],
      },
    ],
  },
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
        id: 13,
        title: 'SVG 动图库',
        route: '/media-svgs',
        type: 'MENU',
        icon: 'sparkles',
        permissionCode: 'media:manage',
        sortOrder: 1,
        children: [],
      },
      {
        id: 16,
        title: '发布令牌',
        route: '/publish-tokens',
        type: 'MENU',
        icon: 'key',
        permissionCode: 'article:token',
        sortOrder: 2,
        children: [],
      },
      {
        id: 20,
        title: '小程序配置',
        route: '/miniapp-config',
        type: 'MENU',
        icon: 'smartphone',
        permissionCode: 'miniapp:manage',
        sortOrder: 3,
        children: [],
      },
    ],
  },
  {
    id: 18,
    title: '博客管理',
    route: null,
    type: 'DIRECTORY',
    icon: null,
    permissionCode: null,
    sortOrder: 3,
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
      {
        id: 15,
        title: '文章分类',
        route: '/categories',
        type: 'MENU',
        icon: 'folder',
        permissionCode: 'article:write',
        sortOrder: 2,
        children: [],
      },
      {
        id: 21,
        title: '评论管理',
        route: '/blog-comments',
        type: 'MENU',
        icon: 'message-square-dot',
        permissionCode: 'article:list',
        sortOrder: 3,
        children: [],
      },
      {
        id: 22,
        title: '作品管理',
        route: '/blog-works',
        type: 'MENU',
        icon: 'package',
        permissionCode: 'article:write',
        sortOrder: 4,
        children: [],
      },
      {
        id: 23,
        title: '开源书签',
        route: '/blog-bookmarks',
        type: 'MENU',
        icon: 'bookmark',
        permissionCode: 'article:write',
        sortOrder: 5,
        children: [],
      },
      {
        id: 24,
        title: '时间归档',
        route: '/blog-archives',
        type: 'MENU',
        icon: 'history',
        permissionCode: 'article:list',
        sortOrder: 6,
        children: [],
      },
      {
        id: 25,
        title: '关于与名片',
        route: '/blog-profile',
        type: 'MENU',
        icon: 'circle-user',
        permissionCode: 'article:write',
        sortOrder: 7,
        children: [],
      },
      {
        id: 26,
        title: '导航与外链',
        route: '/blog-navigation',
        type: 'MENU',
        icon: 'link-2',
        permissionCode: 'article:write',
        sortOrder: 8,
        children: [],
      },
      {
        id: 19,
        title: '文件库',
        route: '/files',
        type: 'MENU',
        icon: 'folder',
        permissionCode: 'file:list',
        sortOrder: 9,
        children: [],
      },
      {
        id: 17,
        title: '文章审计',
        route: '/article-audit-logs',
        type: 'MENU',
        icon: 'clipboard-list',
        permissionCode: 'article:list',
        sortOrder: 10,
        children: [],
      },
    ],
  },
  {
    id: 6,
    title: '系统',
    route: null,
    type: 'DIRECTORY',
    icon: null,
    permissionCode: null,
    sortOrder: 4,
    children: [
      {
        id: 7,
        title: '用户',
        route: '/users',
        type: 'MENU',
        icon: 'users',
        permissionCode: 'user:list',
        sortOrder: 1,
        children: [],
      },
      {
        id: 8,
        title: '角色',
        route: '/roles',
        type: 'MENU',
        icon: 'shield',
        permissionCode: 'role:manage',
        sortOrder: 2,
        children: [],
      },
      {
        id: 9,
        title: '菜单',
        route: '/menus',
        type: 'MENU',
        icon: 'menu',
        permissionCode: 'menu:manage',
        sortOrder: 3,
        children: [],
      },
      {
        id: 10,
        title: '权限',
        route: '/permissions',
        type: 'MENU',
        icon: 'lock',
        permissionCode: 'permission:manage',
        sortOrder: 4,
        children: [],
      },
      {
        id: 11,
        title: '账户',
        route: '/account',
        type: 'MENU',
        icon: 'circle-user',
        permissionCode: null,
        sortOrder: 5,
        children: [],
      },
      {
        id: 14,
        title: 'AI 平台中心',
        route: '/ai-gateway',
        type: 'MENU',
        icon: 'brain-circuit',
        permissionCode: 'ai:manage',
        sortOrder: 6,
        children: [],
      },
    ],
  },
]

function collectRoutes(nodes: MenuNode[], routes = new Set<string>()): Set<string> {
  for (const node of nodes) {
    if (node.route) routes.add(node.route)
    collectRoutes(node.children, routes)
  }
  return routes
}

export function withFallbackNav(menus: MenuNode[] | undefined | null): MenuNode[] {
  if (!menus?.length) return fallbackNav
  const existing = collectRoutes(menus)
  const missing = fallbackNav.flatMap((group) =>
    group.children.filter((item) => item.route && !existing.has(item.route)),
  )
  if (!missing.length) return menus
  const next = menus.map((group) => ({ ...group, children: [...group.children] }))
  for (const item of missing) {
    const fallbackGroup = fallbackNav.find((group) =>
      group.children.some((child) => child.route === item.route),
    )
    const target =
      next.find((group) => group.title === fallbackGroup?.title) ??
      next.find((group) => group.type === 'DIRECTORY')
    if (target) target.children.push({ ...item, children: [] })
    else if (fallbackGroup) next.push({ ...fallbackGroup, children: [{ ...item, children: [] }] })
  }
  return next
}

export function filterNav(nodes: MenuNode[], can: (code: string) => boolean): MenuNode[] {
  const next: MenuNode[] = []
  for (const node of nodes) {
    const children = filterNav(node.children, can)
    const allowed = !node.permissionCode || can(node.permissionCode)
    if (node.type === 'DIRECTORY') {
      if (children.length) next.push({ ...node, children })
      continue
    }
    if (allowed) next.push({ ...node, children })
  }
  return next
}

export function initials(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return 'U'
  return trimmed.slice(0, 2).toUpperCase()
}

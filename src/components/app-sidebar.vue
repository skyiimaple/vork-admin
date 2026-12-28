<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { VIcon, VSidebar } from 'vork-ui'
import { api } from '@/api/client'
import type { MenuNode } from '@/api/types'
import { filterNav, resolveNavIcon, withFallbackNav } from '@/nav'
import { useAuthStore } from '@/stores/auth-store'

defineProps<{ collapsed?: boolean }>()
const emit = defineEmits<{ navigate: [] }>()

const route = useRoute()
const auth = useAuthStore()

const menus = useQuery({
  queryKey: ['auth-menus'],
  queryFn: () => api<{ menus: MenuNode[] }>('/api/v1/auth/menus'),
})

type SidebarItem = {
  id: string | number
  title: string
  route: string | null
  icon: string | null
}
type SidebarGroup = { id: string; title: string; children: SidebarItem[] }

const groups = computed<SidebarGroup[]>(() => {
  const source = filterNav(withFallbackNav(menus.data.value?.menus), auth.can)
  const items = source.flatMap((group) =>
    group.children.map((item) => ({ ...item, sourceGroup: group.title })),
  )
  const workspaceRoutes = new Set(['/dashboard', '/analytics', '/chats'])
  const businessRoutes = new Set(['/publish-tokens', '/media-svgs', '/miniapp-config', '/users'])
  const blogRoutes = new Set([
    '/articles',
    '/categories',
    '/blog-comments',
    '/blog-works',
    '/blog-bookmarks',
    '/blog-archives',
    '/blog-profile',
    '/blog-navigation',
    '/files',
    '/article-audit-logs',
  ])
  const systemRoutes = new Set(['/roles', '/menus', '/permissions', '/account', '/ai-gateway'])
  const used = new Set<string | number>()
  const select = (routes: Set<string>) =>
    items
      .filter((item) => item.route && routes.has(item.route))
      .map((item) => {
        used.add(item.id)
        return {
          id: item.id,
          title: item.title,
          route: item.route,
          icon: item.icon,
        }
      })
  const workspace = select(workspaceRoutes)
  const business = select(businessRoutes)
  const blog = select(blogRoutes)
  const system = select(systemRoutes)
  const unknown = items.filter((item) => !used.has(item.id))
  const next: SidebarGroup[] = [
    { id: 'workspace', title: '工作空间', children: workspace },
    { id: 'business', title: '业务管理', children: business },
    { id: 'blog', title: '博客管理', children: blog },
    { id: 'system', title: '系统设置', children: system },
  ]
  for (const item of unknown) {
    const group = next.find((candidate) => candidate.title === item.sourceGroup)
    if (group) group.children.push({ ...item, route: item.route || null })
    else {
      const unknownGroup = next.find((candidate) => candidate.id === 'other')
      if (unknownGroup) unknownGroup.children.push({ ...item, route: item.route || null })
      else
        next.push({
          id: 'other',
          title: item.sourceGroup,
          children: [{ ...item, route: item.route || null }],
        })
    }
  }
  return next.filter((group) => group.children.length > 0)
})

function active(path: string | null) {
  if (!path) return false
  return route.path === path || route.path.startsWith(`${path}/`)
}
</script>

<template>
  <v-sidebar :collapsed="collapsed">
    <template #brand="{ collapsed: isBrandCollapsed }">
      <router-link
        to="/dashboard"
        class="rail-brand min-w-0 flex-1"
        aria-label="Vork Console 看板"
        :title="isBrandCollapsed ? 'Vork Console' : undefined"
        @click="emit('navigate')"
      >
        <span class="brand-mark">V</span>
        <span v-if="!isBrandCollapsed" class="min-w-0">
          <span class="block truncate text-sm font-semibold tracking-tight">Vork Console</span>
        </span>
      </router-link>
    </template>

    <template #default="{ collapsed: isNavCollapsed }">
      <div v-for="group in groups" :key="group.id" class="mb-1">
        <div v-if="!isNavCollapsed" class="rail-group">{{ group.title }}</div>
        <router-link
          v-for="item in group.children"
          :key="item.id"
          :to="item.route || '/account'"
          class="rail-link"
          :class="{ 'is-active': active(item.route), 'rail-link--collapsed': isNavCollapsed }"
          :aria-current="active(item.route) ? 'page' : undefined"
          :title="isNavCollapsed ? item.title : undefined"
          @click="emit('navigate')"
        >
          <v-icon :name="resolveNavIcon(item.icon)" :size="16" class="shrink-0 opacity-80" />
          <span v-if="!isNavCollapsed" class="truncate">{{ item.title }}</span>
        </router-link>
      </div>
    </template>
  </v-sidebar>
</template>

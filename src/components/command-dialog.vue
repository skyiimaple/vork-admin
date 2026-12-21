<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { VCommandPalette, type VCommandItem } from 'vork-ui'
import { api } from '@/api/client'
import type { MenuNode } from '@/api/types'
import { filterNav, resolveNavIcon, withFallbackNav } from '@/nav'
import { useAuthStore } from '@/stores/auth-store'
import { useUiStore } from '@/stores/ui-store'

const auth = useAuthStore()
const ui = useUiStore()
const router = useRouter()

const menus = useQuery({
  queryKey: ['auth-menus'],
  queryFn: () => api<{ menus: MenuNode[] }>('/api/v1/auth/menus'),
})

const items = computed<VCommandItem[]>(() => {
  const flat: VCommandItem[] = []
  for (const group of filterNav(withFallbackNav(menus.data.value?.menus), auth.can)) {
    for (const item of group.children) {
      if (item.route) {
        flat.push({
          id: item.route,
          label: item.title,
          group: group.title,
          description: item.route,
          icon: resolveNavIcon(item.icon),
          keywords: [group.title, item.title, item.route],
        })
      }
    }
  }
  return flat
})

function handleSelect(item: VCommandItem) {
  ui.setCommandOpen(false)
  void router.push(item.id)
}
</script>

<template>
  <v-command-palette
    :open="ui.commandOpen"
    :items="items"
    placeholder="搜索页面名称或路由…"
    empty-text="没有匹配的页面"
    @update:open="ui.setCommandOpen"
    @select="handleSelect"
  />
</template>

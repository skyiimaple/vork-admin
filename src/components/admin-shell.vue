<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { VAppShell, VButton, VDropdown, VIcon, VIconButton } from 'vork-ui'
import AppHeader from '@/components/app-header.vue'
import AppSidebar from '@/components/app-sidebar.vue'
import CommandDialog from '@/components/command-dialog.vue'
import { useUiStore } from '@/stores/ui-store'
import { adminScrollPane, bindScrollPane, resetAdminScroll } from '@/utils/scroll-pane'

const route = useRoute()
const router = useRouter()
const ui = useUiStore()
const mobileOpen = ref(false)
type AdminPageTab = { path: string; title: string }
const tabs = ref<AdminPageTab[]>([{ path: '/dashboard', title: '看板' }])
const tabMenuOpen = ref(false)
const activePath = computed(() => route.fullPath)
const tabMenuItems = [
  { key: 'others', label: '关闭其他页签', icon: 'panel-top-close' },
  { key: 'right', label: '关闭右侧页签', icon: 'arrow-right-to-line' },
  { key: 'all', label: '关闭全部页签', icon: 'x' },
]

watch(
  () => [route.fullPath, route.meta.title] as const,
  ([path, title]) => {
    if (route.meta.title === '登录' || route.meta.title === '注册管理员') return
    const existing = tabs.value.find((tab) => tab.path === path)
    if (existing) existing.title = String(title || '页面')
    else tabs.value.push({ path, title: String(title || '页面') })
  },
  { immediate: true },
)

function closeTab(path: string) {
  const index = tabs.value.findIndex((tab) => tab.path === path)
  tabs.value = tabs.value.filter((tab) => tab.path !== path)
  if (!tabs.value.length) tabs.value = [{ path: '/dashboard', title: '看板' }]
  if (activePath.value === path) {
    const next = tabs.value[Math.min(index - 1, tabs.value.length - 1)] || tabs.value[0]
    void router.push(next.path)
  }
}

function handleTabAction(key: string) {
  const activeIndex = tabs.value.findIndex((tab) => tab.path === activePath.value)
  if (key === 'others') {
    tabs.value = tabs.value.filter((tab, index) => tab.path === activePath.value || index === 0)
  } else if (key === 'right') {
    tabs.value = tabs.value.slice(0, activeIndex + 1)
  } else if (key === 'all') {
    tabs.value = [{ path: '/dashboard', title: '看板' }]
    void router.push('/dashboard')
  }
  tabMenuOpen.value = false
}

watch(
  () => route.path,
  () => {
    mobileOpen.value = false
  },
)

let stopPaneScroll: (() => void) | undefined

onMounted(() => {
  stopPaneScroll = bindScrollPane(() => adminScrollPane())
})

onUnmounted(() => stopPaneScroll?.())

watch(
  () => route.fullPath,
  async () => {
    await nextTick()
    resetAdminScroll()
    document
      .querySelector('.admin-page-tab.is-active')
      ?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
  },
)
</script>

<template>
  <div class="admin-shell-root">
    <v-app-shell
      :collapsed="ui.collapsed"
      :mobile-open="mobileOpen"
      collapse-mode="rail"
      storage-key="vork-admin:sidebar"
      @update:collapsed="ui.setCollapsed"
      @update:mobile-open="mobileOpen = $event"
    >
      <template #sidebar="{ closeMobile, collapsed }">
        <app-sidebar :collapsed="collapsed" @navigate="closeMobile?.()" />
      </template>

      <template #topbar="{ openMobile }">
        <app-header @open-mobile="openMobile()" />
      </template>

      <div class="admin-workspace">
        <div class="admin-tabbar" role="tablist" aria-label="已打开页面">
          <div
            v-for="tab in tabs"
            :key="tab.path"
            class="admin-page-tab"
            :class="{ 'is-active': activePath === tab.path }"
            role="presentation"
          >
            <v-button
              type="button"
              variant="ghost"
              size="sm"
              class="admin-page-tab__label"
              role="tab"
              :aria-selected="activePath === tab.path"
              @click="void router.push(tab.path)"
            >
              <v-icon v-if="tab.path === '/dashboard'" name="layout-dashboard" :size="13" />
              <span>{{ tab.path === '/dashboard' ? '工作台' : tab.title }}</span>
            </v-button>
            <v-icon-button
              v-if="tab.path !== '/dashboard'"
              icon="x"
              :label="`关闭${tab.title}`"
              size="sm"
              variant="ghost"
              class="admin-page-tab__close"
              @click.stop="closeTab(tab.path)"
            />
          </div>
          <div class="admin-tabbar__actions">
            <v-icon-button icon="rotate-cw" label="刷新页面" @click="router.go(0)" />
            <v-dropdown
              v-model:open="tabMenuOpen"
              align="end"
              :items="tabMenuItems"
              @select="handleTabAction"
            >
              <template #trigger>
                <v-icon-button icon="ellipsis" label="页签操作" />
              </template>
            </v-dropdown>
          </div>
        </div>
        <div :class="route.meta.bleed ? 'admin-page admin-page--bleed' : 'admin-page'">
          <router-view />
        </div>
      </div>
    </v-app-shell>
    <command-dialog />
  </div>
</template>

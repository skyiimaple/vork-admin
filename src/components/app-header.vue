<script setup lang="ts">
import { useRouter } from 'vue-router'
import {
  VDropdown,
  type VDropdownItem,
  VButton,
  VIcon,
  VIconButton,
  VInput,
  VThemeToggle,
  VTopbar,
  useToast,
} from 'vork-ui'
import { initials } from '@/nav'
import { useAuthStore } from '@/stores/auth-store'
import { useUiStore } from '@/stores/ui-store'

const emit = defineEmits<{ 'open-mobile': [] }>()

const router = useRouter()
const auth = useAuthStore()
const ui = useUiStore()
const toast = useToast()

const accountItems: VDropdownItem[] = [
  { key: 'account', label: '账户与安全', icon: 'circle-user' },
  { key: 'sep-1', separator: true },
  { key: 'logout', label: '退出登录', icon: 'log-out', danger: true },
]

function handleAccountSelect(key: string) {
  if (key === 'account') {
    void router.push('/account')
  } else if (key === 'logout') {
    auth.logout()
    void router.push('/login')
  }
}
</script>

<template>
  <v-topbar>
    <template #left>
      <v-icon-button
        icon="menu"
        label="打开导航菜单"
        class="vk-shell__mobile-trigger"
        @click="emit('open-mobile')"
      />
    </template>

    <template #right>
      <v-input
        class="admin-top-search"
        placeholder="搜索菜单、页面或操作"
        prefix-icon="search"
        readonly
        aria-label="搜索菜单、页面或操作"
        @focus="ui.setCommandOpen(true)"
      />
      <v-theme-toggle size="sm" />

      <v-icon-button icon="bell" label="通知" size="sm" @click="toast.info('暂无新通知')" />

      <router-link to="/account" class="header-settings" title="设置" aria-label="设置">
        <v-icon name="settings" :size="16" />
      </router-link>

      <v-dropdown align="end" :items="accountItems" @select="handleAccountSelect">
        <template #trigger>
          <v-button class="header-account" variant="ghost" size="sm" aria-label="账户菜单">
            <span class="header-avatar">{{ initials(auth.user?.username || '') }}</span>
            <span class="header-account__name">{{
              auth.user?.displayName || auth.user?.username
            }}</span>
          </v-button>
        </template>
      </v-dropdown>
    </template>
  </v-topbar>
</template>

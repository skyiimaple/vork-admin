<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, ref, watch } from 'vue'
import { VBadge, VButton, VCard, VIcon, VInput, VMotionSvg, VSwitch, useToast } from 'vork-ui'
import { getAdminBlogConfig, updateAdminBlogConfig } from '@/api/blog-cms'
import { errorMessage } from '@/api/client'
import type { BlogHeaderLink, BlogNavItem } from '@/api/types'
import FormSelect from '@/components/form-select.vue'
import {
  DEFAULT_BLOG_HEADER_LINKS,
  DEFAULT_BLOG_NAV_ITEMS,
  HEADER_ICON_PRESETS,
  NAV_PATH_PRESETS,
  moveItem,
  validateBlogNavigation,
} from '@/utils/blog-navigation'

const toast = useToast()
const queryClient = useQueryClient()
const error = ref('')

const navItems = ref<BlogNavItem[]>(DEFAULT_BLOG_NAV_ITEMS.map((item) => ({ ...item })))
const headerLinks = ref<BlogHeaderLink[]>(DEFAULT_BLOG_HEADER_LINKS.map((item) => ({ ...item })))

const iconTypeOptions = [
  { label: '静态图标 (VIcon)', value: 'icon' },
  { label: '动效图标 (VMotionSvg)', value: 'motion' },
]

const configQuery = useQuery({
  queryKey: ['blog-config'],
  queryFn: getAdminBlogConfig,
})

watch(
  () => configQuery.data.value,
  (data) => {
    if (!data) return
    navItems.value = (Array.isArray(data.navItems) ? data.navItems : DEFAULT_BLOG_NAV_ITEMS).map(
      (item) => ({ ...item }),
    )
    headerLinks.value = (
      Array.isArray(data.headerLinks) ? data.headerLinks : DEFAULT_BLOG_HEADER_LINKS
    ).map((item) => ({ ...item }))
  },
  { immediate: true },
)

const previewNavItems = computed(() =>
  navItems.value.filter((item) => item.visible && item.label.trim() && item.path.trim()),
)

const previewHeaderLinks = computed(() =>
  headerLinks.value.filter((item) => item.visible && item.url.trim() && item.icon.trim()),
)

function addNavItem(preset?: { label: string; path: string }) {
  navItems.value.push({
    label: preset?.label ?? '',
    path: preset?.path ?? '/',
    external: false,
    visible: true,
  })
}

function moveNavItem(index: number, delta: -1 | 1) {
  navItems.value = moveItem(navItems.value, index, delta)
}

function removeNavItem(index: number) {
  navItems.value.splice(index, 1)
}

function addHeaderLink() {
  headerLinks.value.push({
    label: '',
    url: 'https://',
    iconType: 'icon',
    icon: 'globe',
    visible: true,
    external: true,
  })
}

function moveHeaderLink(index: number, delta: -1 | 1) {
  headerLinks.value = moveItem(headerLinks.value, index, delta)
}

function removeHeaderLink(index: number) {
  headerLinks.value.splice(index, 1)
}

function applyIconPreset(
  link: BlogHeaderLink,
  preset: { icon: string; iconType: 'icon' | 'motion' },
) {
  link.iconType = preset.iconType
  link.icon = preset.icon
}

function resetDefaults() {
  navItems.value = DEFAULT_BLOG_NAV_ITEMS.map((item) => ({ ...item }))
  headerLinks.value = DEFAULT_BLOG_HEADER_LINKS.map((item) => ({ ...item }))
  error.value = ''
  toast.info('已恢复默认草稿，点击「保存配置」后生效')
}

const saveConfig = useMutation({
  mutationFn: async () => {
    const normalizedNav = navItems.value.map((item) => ({
      ...item,
      label: item.label.trim(),
      path: item.path.trim(),
    }))
    const normalizedLinks = headerLinks.value.map((item) => ({
      ...item,
      label: item.label.trim(),
      url: item.url.trim(),
      icon: item.icon.trim(),
    }))
    const validationError = validateBlogNavigation(normalizedNav, normalizedLinks)
    if (validationError) throw new Error(validationError)
    const current = configQuery.data.value
    return updateAdminBlogConfig({
      ...(current ?? {}),
      navItems: normalizedNav,
      headerLinks: normalizedLinks,
    })
  },
  onSuccess: async () => {
    error.value = ''
    await queryClient.invalidateQueries({ queryKey: ['blog-config'] })
    toast.success('顶部导航与右侧外链已保存')
  },
  onError: (reason) => {
    const msg = errorMessage(reason)
    error.value = msg
    toast.error(msg)
  },
})
</script>

<template>
  <div class="mx-auto max-w-5xl space-y-5 pb-12">
    <header class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold tracking-tight">导航与外链</h1>
        <p class="text-muted-foreground mt-1 text-sm">
          管理博客顶部主导航菜单和右侧图标快捷入口，支持增删、排序、显隐切换与实时预览。
        </p>
      </div>
      <div class="flex items-center gap-2">
        <v-button variant="outline" size="sm" @click="resetDefaults">恢复默认</v-button>
        <v-button
          variant="primary"
          size="sm"
          icon="save"
          :loading="saveConfig.isPending.value"
          :disabled="configQuery.isPending.value"
          @click="saveConfig.mutate()"
        >
          保存配置
        </v-button>
      </div>
    </header>

    <p v-if="error || configQuery.isError.value" class="text-destructive text-sm" role="alert">
      {{ error || errorMessage(configQuery.error.value) }}
    </p>

    <v-card class="space-y-3 p-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-sm font-semibold">顶部栏实时预览</h2>
        <span class="text-muted-foreground text-xs">
          显示 {{ previewNavItems.length }} 个导航 · {{ previewHeaderLinks.length }} 个图标入口
        </span>
      </div>
      <div
        class="bg-muted/40 flex flex-wrap items-center justify-between gap-4 rounded-xl border px-4 py-3"
      >
        <div class="flex items-center gap-2">
          <span
            class="bg-primary text-primary-foreground inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold"
          >
            M
          </span>
          <span class="text-sm font-semibold">Maple's Blog</span>
        </div>

        <nav class="flex flex-wrap items-center gap-4 text-sm" aria-label="导航预览">
          <span
            v-for="(item, idx) in previewNavItems"
            :key="`${item.path}-${idx}`"
            class="relative inline-flex items-center gap-1 py-1"
            :class="idx === 0 ? 'text-foreground font-semibold' : 'text-muted-foreground'"
          >
            {{ item.label }}
            <v-icon v-if="item.external" name="external-link" :size="12" class="opacity-60" />
            <span
              v-if="idx === 0"
              class="bg-primary absolute right-1/2 -bottom-0.5 h-0.5 w-4 translate-x-1/2 rounded-full"
            />
          </span>
          <span v-if="!previewNavItems.length" class="text-muted-foreground text-xs">
            暂无可见导航项
          </span>
        </nav>

        <div class="flex items-center gap-1.5">
          <span
            v-for="(link, idx) in previewHeaderLinks"
            :key="`${link.url}-${idx}`"
            class="text-muted-foreground bg-background inline-flex h-8 w-8 items-center justify-center rounded-md border"
            :title="link.label"
          >
            <v-motion-svg
              v-if="link.iconType === 'motion'"
              :name="link.icon"
              :width="18"
              :height="18"
            />
            <v-icon v-else :name="link.icon" :size="16" />
          </span>
          <span v-if="!previewHeaderLinks.length" class="text-muted-foreground text-xs">
            暂无可见图标
          </span>
        </div>
      </div>
    </v-card>

    <v-card class="space-y-4 p-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-base font-semibold">顶部主导航</h2>
          <p class="text-muted-foreground mt-0.5 text-xs">
            同时驱动桌面端顶部导航与移动端抽屉菜单，最多 12 项。
          </p>
        </div>
        <v-button variant="outline" size="sm" @click="addNavItem()">+ 添加导航项</v-button>
      </div>

      <div class="flex flex-wrap items-center gap-1.5 text-xs">
        <span class="text-muted-foreground">快捷添加站内页面：</span>
        <button
          v-for="preset in NAV_PATH_PRESETS"
          :key="preset.path"
          type="button"
          class="bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground rounded-md border px-2 py-0.5 transition-colors"
          @click="addNavItem(preset)"
        >
          {{ preset.label }} ({{ preset.path }})
        </button>
      </div>

      <div class="space-y-2.5">
        <div
          v-for="(item, idx) in navItems"
          :key="idx"
          class="grid gap-3 rounded-lg border p-3 md:grid-cols-[140px_minmax(0,1fr)_auto_auto_auto]"
          :class="{ 'opacity-60': !item.visible }"
        >
          <label class="flex flex-col gap-1 text-xs font-medium">
            显示名称
            <v-input v-model="item.label" placeholder="如：文章" />
          </label>
          <label class="flex flex-col gap-1 text-xs font-medium">
            路径 / URL
            <v-input v-model="item.path" placeholder="/posts 或 https://..." />
          </label>
          <div class="flex items-end gap-3 pb-1">
            <label class="flex items-center gap-1.5 text-xs">
              <v-switch v-model="item.external" />
              <span>外链</span>
            </label>
            <label class="flex items-center gap-1.5 text-xs">
              <v-switch v-model="item.visible" />
              <span>显示</span>
            </label>
          </div>
          <div class="flex items-end gap-1 pb-0.5">
            <v-button
              variant="ghost"
              size="sm"
              icon="arrow-up"
              :disabled="idx === 0"
              aria-label="上移"
              @click="moveNavItem(idx, -1)"
            />
            <v-button
              variant="ghost"
              size="sm"
              icon="arrow-down"
              :disabled="idx === navItems.length - 1"
              aria-label="下移"
              @click="moveNavItem(idx, 1)"
            />
          </div>
          <div class="flex items-end pb-0.5">
            <v-button variant="ghost" size="sm" @click="removeNavItem(idx)">删除</v-button>
          </div>
        </div>
        <p v-if="!navItems.length" class="text-muted-foreground text-xs">
          暂无导航项，点击右上角「+ 添加导航项」添加。
        </p>
      </div>
    </v-card>

    <v-card class="space-y-4 p-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-base font-semibold">顶部右侧图标外链</h2>
          <p class="text-muted-foreground mt-0.5 text-xs">
            对应顶部主题切换按钮右侧的图标按钮，支持 vork-ui 静态图标和动效 SVG 图标，最多 12 项。
          </p>
        </div>
        <v-button variant="outline" size="sm" @click="addHeaderLink">+ 添加图标链接</v-button>
      </div>

      <div class="space-y-3">
        <div
          v-for="(link, idx) in headerLinks"
          :key="idx"
          class="space-y-3 rounded-lg border p-3.5"
          :class="{ 'opacity-60': !link.visible }"
        >
          <div class="flex flex-wrap items-center gap-3">
            <div
              class="bg-background flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
              :title="link.icon"
            >
              <v-motion-svg
                v-if="link.iconType === 'motion'"
                :name="link.icon"
                :width="20"
                :height="20"
              />
              <v-icon v-else :name="link.icon" :size="18" />
            </div>
            <div class="grid min-w-0 flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label class="flex flex-col gap-1 text-xs font-medium">
                名称 / 悬停提示
                <v-input v-model="link.label" placeholder="如：GitHub" />
              </label>
              <label class="flex flex-col gap-1 text-xs font-medium">
                链接地址
                <v-input v-model="link.url" placeholder="https://..." />
              </label>
              <div class="flex flex-col gap-1 text-xs font-medium">
                <span>图标类型</span>
                <form-select
                  :model-value="link.iconType"
                  :options="iconTypeOptions"
                  @update:model-value="link.iconType = $event === 'motion' ? 'motion' : 'icon'"
                />
              </div>
              <label class="flex flex-col gap-1 text-xs font-medium">
                图标名称
                <v-input v-model="link.icon" placeholder="github / brand-vork" />
              </label>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex flex-wrap items-center gap-1.5 text-xs">
              <span class="text-muted-foreground">常用图标：</span>
              <button
                v-for="preset in HEADER_ICON_PRESETS"
                :key="`${preset.iconType}-${preset.icon}`"
                type="button"
                class="bg-muted/40 hover:bg-muted inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 transition-colors"
                :class="
                  link.icon === preset.icon && link.iconType === preset.iconType
                    ? 'border-primary text-foreground'
                    : 'text-muted-foreground'
                "
                @click="applyIconPreset(link, preset)"
              >
                <v-motion-svg
                  v-if="preset.iconType === 'motion'"
                  :name="preset.icon"
                  :width="13"
                  :height="13"
                />
                <v-icon v-else :name="preset.icon" :size="12" />
                <span>{{ preset.label }}</span>
                <v-badge v-if="preset.iconType === 'motion'" variant="info">动效</v-badge>
              </button>
            </div>

            <div class="flex items-center gap-3">
              <label class="flex items-center gap-1.5 text-xs">
                <v-switch v-model="link.external" />
                <span>新窗口</span>
              </label>
              <label class="flex items-center gap-1.5 text-xs">
                <v-switch v-model="link.visible" />
                <span>显示</span>
              </label>
              <div class="flex items-center gap-1">
                <v-button
                  variant="ghost"
                  size="sm"
                  icon="arrow-up"
                  :disabled="idx === 0"
                  aria-label="上移"
                  @click="moveHeaderLink(idx, -1)"
                />
                <v-button
                  variant="ghost"
                  size="sm"
                  icon="arrow-down"
                  :disabled="idx === headerLinks.length - 1"
                  aria-label="下移"
                  @click="moveHeaderLink(idx, 1)"
                />
                <v-button variant="ghost" size="sm" @click="removeHeaderLink(idx)">删除</v-button>
              </div>
            </div>
          </div>
        </div>
        <p v-if="!headerLinks.length" class="text-muted-foreground text-xs">
          暂无图标外链，点击右上角「+ 添加图标链接」添加。
        </p>
      </div>
    </v-card>
  </div>
</template>

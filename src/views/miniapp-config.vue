<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, ref, watch } from 'vue'
import {
  VBadge,
  VButton,
  VCard,
  VCheckbox,
  VConfirmDialog,
  VEmptyState,
  VFilterPills,
  VIcon,
  VInput,
  VSegmented,
  VSwitch,
  useToast,
} from 'vork-ui'
import { errorMessage } from '@/api/client'
import {
  type MiniappHomeConfig,
  type MiniappPetKind,
  type MiniappSkinConfig,
  type MiniappSkinId,
  getMiniappConfig,
  listMiniapps,
  resetMiniappConfig,
  updateMiniappConfig,
} from '@/api/miniapp'
import FormSelect from '@/components/form-select.vue'
import {
  PET_META,
  SKIN_META,
  ZODIAC_OPTIONS,
  buildDefaultScheduleForMode,
  cloneMiniappConfig,
  enforceLockedSkinPets,
  findScheduleOverlaps,
  getLockedPetForSkin,
  getPetLabel,
  getPetPreviewLabel,
  getShanghaiToday,
  getSkinLabel,
  getSkinMeta,
  getZodiacForYear,
  moveCardInList,
  resolveInitialActiveSkinId,
  resolvePreviewSkin,
  toggleCardInList,
  validateMiniappDraft,
} from '@/utils/miniapp'
import { formatShanghai } from '@/utils/time'

type ScheduleMode = 'none' | 'annual' | 'range'

const toast = useToast()
const queryClient = useQueryClient()

const resetDialogOpen = ref(false)
const selectedAppKey = ref('pick-one')
const activeSkinId = ref<MiniappSkinId>('default')
const initializedAppKey = ref('')
const resetPending = ref(false)
const previewDate = ref(getShanghaiToday())
const draft = ref<MiniappHomeConfig | null>(null)
const savedSnapshot = ref('')

const appsQuery = useQuery({
  queryKey: ['miniapp', 'list'],
  queryFn: listMiniapps,
})

const apps = computed(() => appsQuery.data.value ?? [])

watch(
  apps,
  (list) => {
    if (list.length && !list.some((item) => item.appKey === selectedAppKey.value)) {
      selectedAppKey.value = list[0]!.appKey
    }
  },
  { immediate: true },
)

const detailQuery = useQuery({
  queryKey: computed(() => ['miniapp', 'detail', selectedAppKey.value]),
  queryFn: () => getMiniappConfig(selectedAppKey.value),
  enabled: computed(() => Boolean(selectedAppKey.value)),
})

const detail = computed(() => detailQuery.data.value ?? null)

watch(
  detail,
  (value) => {
    if (!value) return
    const cloned = enforceLockedSkinPets(cloneMiniappConfig(value.config), value.catalog)
    draft.value = cloned
    savedSnapshot.value = JSON.stringify(cloned)
    if (value.appKey !== initializedAppKey.value) {
      initializedAppKey.value = value.appKey
      activeSkinId.value = resolveInitialActiveSkinId(cloned, value.activeSkinToday)
    } else if (!cloned.skins.some((s) => s.id === activeSkinId.value)) {
      activeSkinId.value = resolveInitialActiveSkinId(cloned, value.activeSkinToday)
    }
  },
  { immediate: true },
)

const appFilterOptions = computed(() =>
  apps.value.map((item) => ({
    label: item.name,
    value: item.appKey,
  })),
)

const isDirty = computed(() => {
  if (!draft.value) return false
  return JSON.stringify(draft.value) !== savedSnapshot.value
})

const publicEndpoint = computed(() => `/api/v1/miniapp/${selectedAppKey.value}/config`)

const skinOptions = computed(() => {
  const fromCatalog = detail.value?.catalog.skins ?? []
  if (fromCatalog.length) {
    return fromCatalog.map((s) => ({
      label: s.label,
      value: s.id as MiniappSkinId,
    }))
  }
  return (Object.entries(SKIN_META) as [MiniappSkinId, (typeof SKIN_META)[MiniappSkinId]][]).map(
    ([value, meta]) => ({ label: meta.label, value }),
  )
})

const forceSkinOptions = computed(() => [
  { label: '不强制（按时间表生效）', value: '' as '' | MiniappSkinId },
  ...skinOptions.value.map((opt) => ({
    label: `强制使用：${opt.label}`,
    value: opt.value as '' | MiniappSkinId,
  })),
])

const petOptions = computed(() => {
  const fromCatalog = detail.value?.catalog.pets ?? []
  if (fromCatalog.length) {
    return fromCatalog.map((p) => ({
      label: p.label,
      value: p.id as MiniappPetKind,
    }))
  }
  return (Object.entries(PET_META) as [MiniappPetKind, (typeof PET_META)[MiniappPetKind]][]).map(
    ([value, meta]) => ({ label: meta.label, value }),
  )
})

const scheduleModeOptions: { label: string; value: ScheduleMode }[] = [
  { label: '不参与定时', value: 'none' },
  { label: '每年循环 (MM-DD)', value: 'annual' },
  { label: '固定区间 (YYYY-MM-DD)', value: 'range' },
]

const zodiacPresetOptions = [
  { label: '不覆盖（按当前公历年份）', value: 0 },
  ...ZODIAC_OPTIONS.map((z) => ({
    label: `${z.label}（示例 ${z.sampleYear} 年）`,
    value: z.sampleYear,
  })),
]

const skinTabOptions = computed(() =>
  (draft.value?.skins ?? []).map((skin) => ({
    label: skinLabel(skin.id),
    value: skin.id,
    icon: getSkinMeta(skin.id).icon,
  })),
)

const activeSkin = computed<MiniappSkinConfig | null>(() => {
  if (!draft.value) return null
  return draft.value.skins.find((s) => s.id === activeSkinId.value) ?? draft.value.skins[0] ?? null
})

const activeSkinLockedPet = computed<MiniappPetKind | null>(() => {
  if (!activeSkin.value) return null
  return getLockedPetForSkin(activeSkin.value.id, detail.value?.catalog)
})

const activeSkinLockedPetLabel = computed(() => {
  if (!activeSkinLockedPet.value) return ''
  return getPetLabel(activeSkinLockedPet.value, detail.value?.catalog)
})

const activeSkinDefaultEgg = computed(
  () =>
    detail.value?.defaultConfig.skins.find((s) => s.id === activeSkin.value?.id)?.easterEgg ?? null,
)

const scheduleOverlaps = computed(() =>
  draft.value ? findScheduleOverlaps(draft.value.skins, detail.value?.catalog) : [],
)

const preview = computed(() => {
  if (!draft.value) return null
  return resolvePreviewSkin(draft.value, previewDate.value || getShanghaiToday())
})

const previewPetText = computed(() => {
  const skin = preview.value?.skin
  if (!skin) return '—'
  if (skin.pet !== 'zodiac') return getPetPreviewLabel(skin.pet, detail.value?.catalog)
  const year = skin.petYearOverride ?? Number((previewDate.value || getShanghaiToday()).slice(0, 4))
  const zodiac = getZodiacForYear(year)
  return `${zodiac.label}（${year} 公历${skin.petYearOverride ? ' · 已覆盖' : ''}）`
})

const catalogCards = computed(() => detail.value?.catalog.cards ?? [])

const cardSelectOptions = computed(() => {
  if (!catalogCards.value.length) {
    return [{ label: '红配绿树 (redgreen)', value: 'redgreen' }]
  }
  return catalogCards.value.map((card) => ({
    label: `${card.label} (${card.id})`,
    value: card.id,
  }))
})

const enabledCatalogCards = computed(() => {
  const skin = activeSkin.value
  if (!skin) return []
  return skin.cards.map((id) => ({
    id,
    meta: catalogCards.value.find((c) => c.id === id) ?? {
      id,
      label: id,
      description: '自定义卡片 ID',
    },
  }))
})

const disabledCatalogCards = computed(() => {
  const skin = activeSkin.value
  if (!skin) return []
  return catalogCards.value.filter((c) => !skin.cards.includes(c.id))
})

function skinLabel(id: MiniappSkinId) {
  return getSkinLabel(id, detail.value?.catalog)
}

function cardLabel(id: string) {
  return detail.value?.catalog.cards.find((c) => c.id === id)?.label ?? id
}

function reasonLabel(reason: 'forced' | 'schedule' | 'default') {
  if (reason === 'forced') return '强制覆盖'
  if (reason === 'schedule') return '命中时间窗'
  return '默认回退'
}

function hasSkin(id: MiniappSkinId) {
  return Boolean(draft.value?.skins.some((s) => s.id === id))
}

/** 顶部「默认皮肤」变更时，下方详细配置同步切到该皮肤 */
function updateDefaultSkin(next: MiniappSkinId) {
  if (!draft.value) return
  draft.value.defaultSkin = next
  if (hasSkin(next)) activeSkinId.value = next
}

/** 顶部「强制覆盖皮肤」变更时，下方切到强制皮肤；取消强制则切回当前模拟生效的皮肤 */
function updateForceSkin(next: '' | MiniappSkinId) {
  if (!draft.value) return
  draft.value.forceSkin = next === '' ? null : next
  if (next !== '') {
    if (hasSkin(next)) activeSkinId.value = next
    return
  }
  activeSkinId.value = resolvePreviewSkin(draft.value, previewDate.value || getShanghaiToday()).id
}

function updateScheduleMode(mode: ScheduleMode) {
  const skin = activeSkin.value
  if (!skin) return
  skin.schedule = buildDefaultScheduleForMode(skin.id, mode, skin.schedule)
}

function updateActiveSkinPet(next: MiniappPetKind) {
  const skin = activeSkin.value
  if (!skin || activeSkinLockedPet.value) return
  skin.pet = next
  if (next !== 'zodiac') {
    skin.petYearOverride = null
  }
}

function updatePetYearOverride(raw: string | number | null | undefined) {
  const skin = activeSkin.value
  if (!skin) return
  const str = String(raw ?? '').trim()
  if (!str || str === '0') {
    skin.petYearOverride = null
    return
  }
  const num = Number(str)
  if (Number.isFinite(num)) {
    skin.petYearOverride = Math.trunc(num)
  }
}

function toggleCard(cardId: string) {
  const skin = activeSkin.value
  if (!skin) return
  skin.cards = toggleCardInList(skin.cards, cardId)
}

function moveCard(cardId: string, direction: -1 | 1) {
  const skin = activeSkin.value
  if (!skin) return
  skin.cards = moveCardInList(skin.cards, cardId, direction)
}

function toggleEasterEgg(enabled: boolean) {
  const skin = activeSkin.value
  if (!skin) return
  if (!enabled) {
    skin.easterEgg = null
    return
  }
  const fallbackEgg =
    detail.value?.defaultConfig.skins.find((s) => s.id === skin.id)?.easterEgg ??
    detail.value?.defaultConfig.skins.find((s) => s.easterEgg)?.easterEgg
  skin.easterEgg = fallbackEgg
    ? { ...fallbackEgg }
    : {
        id: `${skin.id}-egg`,
        unlockCard: 'redgreen',
        triggerTaps: 3,
        windowMs: 2200,
        hintText: '连续点击有彩蛋哦',
        tapText: '圣诞节快乐呀！',
        unlockText: '彩蛋解锁！新卡片已出现 🎄🔥',
        unlockedTapText: '彩蛋卡片已经亮出来啦，快点进去嗨！🎄',
      }
}

async function copyEndpoint() {
  try {
    await navigator.clipboard.writeText(publicEndpoint.value)
    toast.success('接口路径已复制')
  } catch {
    toast.error('复制失败，请手动复制')
  }
}

const saveMutation = useMutation({
  mutationFn: async () => {
    if (!draft.value) throw new Error('配置尚未加载')
    const validationError = validateMiniappDraft(draft.value, detail.value?.catalog)
    if (validationError) throw new Error(validationError)
    return updateMiniappConfig(selectedAppKey.value, draft.value)
  },
  onSuccess: (updated) => {
    const cloned = enforceLockedSkinPets(cloneMiniappConfig(updated.config), updated.catalog)
    draft.value = cloned
    savedSnapshot.value = JSON.stringify(cloned)
    queryClient.setQueryData(['miniapp', 'detail', selectedAppKey.value], updated)
    toast.success('小程序配置已保存并生效')
    void queryClient.invalidateQueries({ queryKey: ['miniapp', 'list'] })
  },
  onError: (reason) => {
    toast.error(errorMessage(reason))
  },
})

function handleReset() {
  resetDialogOpen.value = true
}

async function confirmReset() {
  resetDialogOpen.value = false
  resetPending.value = true
  try {
    const updated = await resetMiniappConfig(selectedAppKey.value)
    const cloned = enforceLockedSkinPets(cloneMiniappConfig(updated.config), updated.catalog)
    draft.value = cloned
    savedSnapshot.value = JSON.stringify(cloned)
    activeSkinId.value = resolveInitialActiveSkinId(cloned, updated.activeSkinToday)
    queryClient.setQueryData(['miniapp', 'detail', selectedAppKey.value], updated)
    toast.success('已恢复为默认配置')
    void queryClient.invalidateQueries({ queryKey: ['miniapp', 'list'] })
  } catch (reason) {
    toast.error(errorMessage(reason))
  } finally {
    resetPending.value = false
  }
}
</script>

<template>
  <div class="min-w-0 space-y-5">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold tracking-tight">小程序配置</h1>
        <p class="text-muted-foreground mt-1 text-sm">
          统一管理各小程序的默认皮肤、限时活动时间窗、主页上架卡片、右下角宠物与彩蛋规则。
        </p>
      </div>
      <div class="flex items-center gap-2">
        <v-badge v-if="isDirty" tone="warning" dot>有未保存修改</v-badge>
        <v-button
          variant="outline"
          size="sm"
          :loading="resetPending"
          :disabled="!detail || saveMutation.isPending.value || resetPending"
          @click="handleReset"
        >
          恢复默认
        </v-button>
        <v-button
          variant="primary"
          size="sm"
          icon="save"
          :loading="saveMutation.isPending.value"
          :disabled="!draft || saveMutation.isPending.value || resetPending"
          @click="saveMutation.mutate()"
        >
          {{ saveMutation.isPending.value ? '保存中…' : '保存配置' }}
        </v-button>
      </div>
    </div>

    <div v-if="apps.length > 1" class="flex flex-wrap items-center gap-2">
      <v-filter-pills
        :model-value="selectedAppKey"
        :options="appFilterOptions"
        @update:model-value="selectedAppKey = String($event)"
      />
    </div>

    <v-empty-state
      v-if="detailQuery.isError.value"
      icon="alert-triangle"
      title="加载小程序配置失败"
      :description="errorMessage(detailQuery.error.value)"
    >
      <template #action>
        <v-button variant="outline" size="sm" @click="detailQuery.refetch()">重试</v-button>
      </template>
    </v-empty-state>

    <template v-else-if="detail && draft">
      <v-card>
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-semibold">{{ detail.name }}</span>
              <v-badge variant="neutral">{{ detail.appKey }}</v-badge>
              <v-badge v-if="preview" :variant="getSkinMeta(preview.id).badgeVariant" dot>
                当前模拟生效：{{ skinLabel(preview.id) }}
              </v-badge>
            </div>
            <p v-if="detail.description" class="text-muted-foreground mt-1 text-xs">
              {{ detail.description }}
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2 text-xs">
            <code class="bg-muted rounded-md px-2 py-1 font-mono">GET {{ publicEndpoint }}</code>
            <v-button variant="ghost" size="sm" icon="copy" @click="copyEndpoint">复制</v-button>
            <span v-if="detail.updatedAt" class="text-muted-foreground">
              更新于 {{ formatShanghai(detail.updatedAt) }}
            </span>
          </div>
        </div>
      </v-card>

      <v-card>
        <div class="space-y-4">
          <div>
            <h2 class="text-base font-semibold">全局皮肤策略 & 日期模拟</h2>
            <p class="text-muted-foreground text-xs">
              优先级：强制覆盖皮肤 &gt; 命中定时规则的皮肤 &gt; 默认皮肤（按上海时间 Asia/Shanghai
              判断）。
            </p>
          </div>

          <div class="grid gap-4 md:grid-cols-3">
            <div class="space-y-1.5">
              <label class="text-xs font-medium">默认皮肤</label>
              <form-select
                :model-value="draft.defaultSkin"
                :options="skinOptions"
                @update:model-value="updateDefaultSkin"
              />
            </div>

            <div class="space-y-1.5">
              <label class="text-xs font-medium">强制覆盖皮肤</label>
              <form-select
                :model-value="draft.forceSkin ?? ''"
                :options="forceSkinOptions"
                @update:model-value="updateForceSkin"
              />
            </div>

            <div class="space-y-1.5">
              <label class="text-xs font-medium">模拟查看日期</label>
              <v-input v-model="previewDate" type="date" />
            </div>
          </div>

          <div
            v-if="preview"
            class="bg-muted/50 grid gap-3 rounded-lg border p-3 text-xs sm:grid-cols-2 lg:grid-cols-4"
          >
            <div>
              <p class="text-muted-foreground">生效皮肤</p>
              <p class="mt-1 font-medium">
                {{ skinLabel(preview.id) }}
                <v-badge class="ml-1" variant="neutral">{{ reasonLabel(preview.reason) }}</v-badge>
              </p>
            </div>
            <div>
              <p class="text-muted-foreground">右下角宠物</p>
              <p class="mt-1 font-medium">{{ previewPetText }}</p>
            </div>
            <div>
              <p class="text-muted-foreground">展示卡片（按顺序）</p>
              <p class="mt-1 font-medium">
                {{
                  preview.skin?.cards.length
                    ? preview.skin.cards.map(cardLabel).join(' / ')
                    : '无卡片'
                }}
              </p>
            </div>
            <div>
              <p class="text-muted-foreground">彩蛋解锁</p>
              <p class="mt-1 font-medium">
                {{
                  preview.skin?.easterEgg
                    ? `连点 ${preview.skin.easterEgg.triggerTaps} 次解锁「${cardLabel(preview.skin.easterEgg.unlockCard)}」`
                    : '未启用'
                }}
              </p>
            </div>
          </div>

          <div
            v-if="scheduleOverlaps.length"
            role="alert"
            class="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-800 dark:text-amber-200"
          >
            <v-icon name="alert-triangle" :size="15" class="mt-0.5 shrink-0" />
            <div class="space-y-1">
              <p v-for="warning in scheduleOverlaps" :key="warning">{{ warning }}</p>
            </div>
          </div>
        </div>
      </v-card>

      <section class="space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="text-base font-semibold">分皮肤详细配置</h2>
              <v-badge v-if="activeSkinId === draft.defaultSkin" tone="accent" dot>
                当前默认皮肤
              </v-badge>
              <v-badge v-if="draft.forceSkin && activeSkinId === draft.forceSkin" tone="info" dot>
                当前强制生效
              </v-badge>
            </div>
            <p class="text-muted-foreground text-xs">
              分别调整每套皮肤的生效时间、右下角宠物、上架卡片顺序与彩蛋文案。
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <v-button
              v-if="activeSkinId !== draft.defaultSkin"
              variant="outline"
              size="sm"
              @click="updateDefaultSkin(activeSkinId)"
            >
              设为默认皮肤
            </v-button>
            <v-segmented
              :model-value="activeSkinId"
              :options="skinTabOptions"
              @update:model-value="activeSkinId = String($event) as MiniappSkinId"
            />
          </div>
        </div>

        <div v-if="activeSkin" class="grid gap-4 lg:grid-cols-2">
          <v-card>
            <div class="space-y-4">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-sm font-semibold">生效时间窗</h3>
                <v-badge :variant="activeSkin.schedule ? 'info' : 'neutral'">
                  {{
                    activeSkin.schedule
                      ? activeSkin.schedule.mode === 'annual'
                        ? '每年循环'
                        : '固定区间'
                      : '仅默认/强制'
                  }}
                </v-badge>
              </div>

              <div class="space-y-1.5">
                <label class="text-xs font-medium">定时模式</label>
                <form-select
                  :model-value="activeSkin.schedule ? activeSkin.schedule.mode : 'none'"
                  :options="scheduleModeOptions"
                  @update:model-value="updateScheduleMode"
                />
              </div>

              <div v-if="activeSkin.schedule" class="grid gap-3 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <label class="text-xs font-medium">
                    开始日期 ({{ activeSkin.schedule.mode === 'annual' ? 'MM-DD' : 'YYYY-MM-DD' }})
                  </label>
                  <v-input
                    v-model="activeSkin.schedule.start"
                    :placeholder="activeSkin.schedule.mode === 'annual' ? '12-12' : '2026-12-12'"
                  />
                </div>
                <div class="space-y-1.5">
                  <label class="text-xs font-medium">
                    结束日期 ({{ activeSkin.schedule.mode === 'annual' ? 'MM-DD' : 'YYYY-MM-DD' }})
                  </label>
                  <v-input
                    v-model="activeSkin.schedule.end"
                    :placeholder="activeSkin.schedule.mode === 'annual' ? '12-27' : '2026-12-27'"
                  />
                </div>
              </div>

              <p class="text-muted-foreground text-xs">
                每年循环支持跨年区间（例如 <code>12-20</code> 至
                <code>01-05</code>）；固定区间按闭区间判断。
              </p>
            </div>
          </v-card>

          <v-card>
            <div class="space-y-4">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-sm font-semibold">右下角宠物形象</h3>
                <v-badge v-if="activeSkinLockedPet" variant="info">限定皮肤已锁定</v-badge>
              </div>

              <div class="space-y-1.5">
                <label class="text-xs font-medium">宠物类型</label>
                <form-select
                  :model-value="activeSkin.pet"
                  :options="petOptions"
                  :disabled="Boolean(activeSkinLockedPet)"
                  @update:model-value="updateActiveSkinPet"
                />
              </div>

              <div v-if="activeSkin.pet === 'zodiac'" class="grid gap-3 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <label class="text-xs font-medium">测试生肖快捷覆盖</label>
                  <form-select
                    :model-value="activeSkin.petYearOverride ?? 0"
                    :options="zodiacPresetOptions"
                    @update:model-value="updatePetYearOverride"
                  />
                </div>
                <div class="space-y-1.5">
                  <label class="text-xs font-medium">覆盖年份（留空不覆盖）</label>
                  <v-input
                    :model-value="
                      activeSkin.petYearOverride ? String(activeSkin.petYearOverride) : ''
                    "
                    type="number"
                    placeholder="如 2024 显示龙"
                    @update:model-value="updatePetYearOverride"
                  />
                </div>
              </div>
              <p v-if="activeSkinLockedPet" class="text-muted-foreground text-xs">
                当前为限定皮肤，右下角宠物已锁定为「{{ activeSkinLockedPetLabel }}」，不可切换。
              </p>
              <p v-else class="text-muted-foreground text-xs">
                生肖按公历年份自动切换（1 月 1 日更新，2026
                年为马）。设置覆盖年份便于预览任意生肖效果。
              </p>
            </div>
          </v-card>

          <v-card>
            <div class="space-y-4">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-sm font-semibold">主页上架卡片与排序</h3>
                <span class="text-muted-foreground text-xs"
                  >已上架 {{ activeSkin.cards.length }} 张</span
                >
              </div>

              <div v-if="enabledCatalogCards.length" class="space-y-2">
                <div
                  v-for="(item, index) in enabledCatalogCards"
                  :key="item.id"
                  class="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
                >
                  <div class="flex min-w-0 items-center gap-2.5">
                    <v-checkbox :model-value="true" @update:model-value="toggleCard(item.id)" />
                    <div class="min-w-0">
                      <div class="flex flex-wrap items-center gap-1.5">
                        <span class="text-sm font-medium">{{ item.meta.label }}</span>
                        <code class="text-muted-foreground font-mono text-xs">{{ item.id }}</code>
                        <v-badge
                          v-if="activeSkin.easterEgg?.unlockCard === item.id"
                          variant="warning"
                        >
                          彩蛋卡片
                        </v-badge>
                      </div>
                      <p class="text-muted-foreground truncate text-xs">
                        {{ item.meta.description }}
                      </p>
                    </div>
                  </div>
                  <div class="flex shrink-0 items-center gap-1">
                    <v-button
                      variant="ghost"
                      size="sm"
                      icon="arrow-up"
                      :disabled="index === 0"
                      @click="moveCard(item.id, -1)"
                    />
                    <v-button
                      variant="ghost"
                      size="sm"
                      icon="arrow-down"
                      :disabled="index === enabledCatalogCards.length - 1"
                      @click="moveCard(item.id, 1)"
                    />
                  </div>
                </div>
              </div>
              <p v-else class="text-muted-foreground text-xs">当前皮肤尚未勾选任何常驻卡片。</p>

              <div v-if="disabledCatalogCards.length" class="space-y-2 pt-2">
                <p class="text-muted-foreground text-xs font-medium">未上架卡片（勾选可加入）</p>
                <div
                  v-for="item in disabledCatalogCards"
                  :key="item.id"
                  class="bg-muted/30 flex items-center justify-between gap-2 rounded-lg border border-dashed px-3 py-2"
                >
                  <div class="flex min-w-0 items-center gap-2.5">
                    <v-checkbox :model-value="false" @update:model-value="toggleCard(item.id)" />
                    <div class="min-w-0">
                      <div class="flex flex-wrap items-center gap-1.5">
                        <span class="text-sm font-medium">{{ item.label }}</span>
                        <code class="text-muted-foreground font-mono text-xs">{{ item.id }}</code>
                        <v-badge
                          v-if="activeSkin.easterEgg?.unlockCard === item.id"
                          variant="warning"
                        >
                          彩蛋解锁后出现
                        </v-badge>
                      </div>
                      <p class="text-muted-foreground truncate text-xs">{{ item.description }}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </v-card>

          <v-card>
            <div class="space-y-4">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <h3 class="text-sm font-semibold">彩蛋配置</h3>
                  <p class="text-muted-foreground text-xs">触发方式固定：连续点击右下角宠物。</p>
                </div>
                <v-switch
                  :model-value="Boolean(activeSkin.easterEgg)"
                  @update:model-value="toggleEasterEgg"
                />
              </div>

              <div v-if="activeSkin.easterEgg" class="space-y-3">
                <div class="grid gap-3 sm:grid-cols-2">
                  <div class="space-y-1.5">
                    <label class="text-xs font-medium">彩蛋 ID</label>
                    <v-input
                      v-model="activeSkin.easterEgg.id"
                      :placeholder="activeSkinDefaultEgg?.id ?? 'redgreen-winter'"
                    />
                  </div>
                  <div class="space-y-1.5">
                    <label class="text-xs font-medium">解锁卡片</label>
                    <form-select
                      :model-value="activeSkin.easterEgg.unlockCard"
                      :options="cardSelectOptions"
                      @update:model-value="activeSkin.easterEgg.unlockCard = $event"
                    />
                  </div>
                  <div class="space-y-1.5">
                    <label class="text-xs font-medium">连续点击次数（1–20）</label>
                    <v-input
                      :model-value="String(activeSkin.easterEgg.triggerTaps)"
                      type="number"
                      @update:model-value="activeSkin.easterEgg.triggerTaps = Number($event)"
                    />
                  </div>
                  <div class="space-y-1.5">
                    <label class="text-xs font-medium">有效间隔 ms（600–10000）</label>
                    <v-input
                      :model-value="String(activeSkin.easterEgg.windowMs)"
                      type="number"
                      @update:model-value="activeSkin.easterEgg.windowMs = Number($event)"
                    />
                  </div>
                </div>

                <div class="space-y-1.5">
                  <label class="text-xs font-medium">进入引导气泡（留空不自动弹出）</label>
                  <v-input
                    v-model="activeSkin.easterEgg.hintText"
                    :placeholder="activeSkinDefaultEgg?.hintText ?? '连续点击有彩蛋哦'"
                  />
                </div>
                <div class="space-y-1.5">
                  <label class="text-xs font-medium">单次点击回应文案</label>
                  <v-input
                    v-model="activeSkin.easterEgg.tapText"
                    :placeholder="activeSkinDefaultEgg?.tapText ?? '圣诞节快乐呀！'"
                  />
                </div>
                <div class="space-y-1.5">
                  <label class="text-xs font-medium">解锁瞬间文案</label>
                  <v-input
                    v-model="activeSkin.easterEgg.unlockText"
                    :placeholder="activeSkinDefaultEgg?.unlockText ?? '彩蛋解锁！新卡片已出现 🎄🔥'"
                  />
                </div>
                <div class="space-y-1.5">
                  <label class="text-xs font-medium">解锁后再点文案</label>
                  <v-input
                    v-model="activeSkin.easterEgg.unlockedTapText"
                    :placeholder="
                      activeSkinDefaultEgg?.unlockedTapText ??
                      '彩蛋卡片已经亮出来啦，快点进去嗨！🎄'
                    "
                  />
                </div>
              </div>
              <div
                v-else
                class="bg-muted/30 flex items-center gap-2 rounded-lg border border-dashed px-3 py-4 text-xs"
              >
                <v-icon name="sparkles" :size="16" class="text-muted-foreground shrink-0" />
                <span class="text-muted-foreground"
                  >当前皮肤未开启宠物彩蛋，打开右上角开关即可配置。</span
                >
              </div>
            </div>
          </v-card>
        </div>
      </section>
    </template>

    <v-confirm-dialog
      :open="resetDialogOpen"
      :bind-global="false"
      title="恢复默认配置"
      description="确认将该小程序恢复为系统默认配置？当前未保存及已保存的自定义修改将被覆盖。"
      confirm-text="恢复默认"
      cancel-text="取消"
      danger
      @confirm="confirmReset"
      @cancel="resetDialogOpen = false"
      @update:open="(next) => !next && (resetDialogOpen = false)"
    />
  </div>
</template>

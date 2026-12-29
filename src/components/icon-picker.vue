<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { VBadge, VIcon, VMotionSvg } from 'vork-ui'
import {
  MOTION_ICON_NAMES,
  STATIC_ICON_NAMES,
  filterIconCatalog,
  type IconCatalogEntry,
  type IconKind,
} from '@/utils/icon-catalog'

const props = withDefaults(
  defineProps<{
    modelValue: string
    iconType?: IconKind
    mode?: 'icon' | 'motion' | 'both'
    clearable?: boolean
    disabled?: boolean
    placeholder?: string
  }>(),
  {
    iconType: 'icon',
    mode: 'icon',
    clearable: false,
    disabled: false,
    placeholder: '选择图标',
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:iconType': [value: IconKind]
}>()

const triggerRef = ref<HTMLButtonElement | null>(null)
const panelRef = ref<HTMLDivElement | null>(null)
const searchRef = ref<HTMLInputElement | null>(null)

const open = ref(false)
const search = ref('')
const activeKind = ref<'all' | IconKind>(props.mode === 'both' ? 'all' : props.mode)
const panelStyle = ref<Record<string, string>>({})

const effectiveKind = computed<'all' | IconKind>(() =>
  props.mode === 'both' ? activeKind.value : props.mode,
)

const filteredIcons = computed(() =>
  filterIconCatalog({
    kind: effectiveKind.value,
    query: search.value,
  }),
)

const filterTabs = computed<Array<{ label: string; value: 'all' | IconKind; count: number }>>(
  () => [
    {
      label: '全部',
      value: 'all',
      count: STATIC_ICON_NAMES.length + MOTION_ICON_NAMES.length,
    },
    { label: '静态', value: 'icon', count: STATIC_ICON_NAMES.length },
    { label: '动效', value: 'motion', count: MOTION_ICON_NAMES.length },
  ],
)

function updatePosition() {
  const trigger = triggerRef.value
  if (!trigger || typeof window === 'undefined') return
  const rect = trigger.getBoundingClientRect()
  const panelWidth = Math.min(360, window.innerWidth - 24)
  const left = Math.max(12, Math.min(rect.left, window.innerWidth - panelWidth - 12))
  const estimatedHeight = 360
  const spaceBelow = window.innerHeight - rect.bottom - 12
  const placeAbove = spaceBelow < estimatedHeight && rect.top > estimatedHeight

  panelStyle.value = {
    width: `${panelWidth}px`,
    left: `${left}px`,
    ...(placeAbove
      ? { bottom: `${window.innerHeight - rect.top + 6}px` }
      : { top: `${rect.bottom + 6}px` }),
  }
}

async function openPanel() {
  if (props.disabled) return
  search.value = ''
  activeKind.value = props.mode === 'both' ? 'all' : props.mode
  updatePosition()
  open.value = true
  await nextTick()
  updatePosition()
  searchRef.value?.focus()
}

function closePanel() {
  open.value = false
}

function togglePanel() {
  if (open.value) closePanel()
  else void openPanel()
}

function selectIcon(entry: IconCatalogEntry) {
  emit('update:modelValue', entry.name)
  if (props.mode === 'both' || entry.kind !== props.iconType) {
    emit('update:iconType', entry.kind)
  }
  closePanel()
}

function clearSelection() {
  emit('update:modelValue', '')
  if (props.mode === 'both') emit('update:iconType', 'icon')
}

function isSelected(entry: IconCatalogEntry): boolean {
  if (!props.modelValue) return false
  if (props.mode === 'both') {
    return entry.name === props.modelValue && entry.kind === props.iconType
  }
  return entry.name === props.modelValue
}

function handlePointerDown(event: PointerEvent) {
  if (!open.value) return
  const target = event.target as Node | null
  if (!target) return
  if (triggerRef.value?.contains(target) || panelRef.value?.contains(target)) return
  closePanel()
}

function handleKeydown(event: KeyboardEvent) {
  if (open.value && event.key === 'Escape') {
    event.stopPropagation()
    closePanel()
  }
}

function handleViewportChange() {
  if (open.value) updatePosition()
}

onMounted(() => {
  if (typeof document !== 'undefined') {
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeydown)
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', handleViewportChange)
    window.addEventListener('scroll', handleViewportChange, true)
  }
})

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    document.removeEventListener('pointerdown', handlePointerDown)
    document.removeEventListener('keydown', handleKeydown)
  }
  if (typeof window !== 'undefined') {
    window.removeEventListener('resize', handleViewportChange)
    window.removeEventListener('scroll', handleViewportChange, true)
  }
})
</script>

<template>
  <div class="relative w-full min-w-0">
    <button
      ref="triggerRef"
      type="button"
      role="combobox"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :disabled="disabled"
      class="bg-background hover:border-foreground/30 flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-lg border px-2.5 text-left text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-50"
      :class="open ? 'border-primary ring-primary/20 ring-2' : ''"
      @click="togglePanel"
    >
      <span class="flex min-w-0 flex-1 items-center gap-2">
        <template v-if="modelValue">
          <v-motion-svg
            v-if="iconType === 'motion'"
            :name="modelValue"
            :width="16"
            :height="16"
            class="shrink-0"
          />
          <v-icon v-else :name="modelValue" :size="15" class="shrink-0" />
          <span class="truncate font-mono">{{ modelValue }}</span>
          <v-badge v-if="mode === 'both' && iconType === 'motion'" variant="info" class="shrink-0">
            动效
          </v-badge>
        </template>
        <span v-else class="text-muted-foreground truncate">{{ placeholder }}</span>
      </span>

      <span class="flex shrink-0 items-center gap-1">
        <span
          v-if="clearable && modelValue && !disabled"
          role="button"
          tabindex="0"
          aria-label="清除图标"
          class="text-muted-foreground hover:text-foreground inline-flex h-5 w-5 items-center justify-center rounded"
          @click.stop="clearSelection"
          @keydown.enter.stop.prevent="clearSelection"
          @keydown.space.stop.prevent="clearSelection"
        >
          <v-icon name="x" :size="12" />
        </span>
        <v-icon
          name="chevron-down"
          :size="14"
          class="text-muted-foreground transition-transform"
          :class="open ? 'rotate-180' : ''"
        />
      </span>
    </button>

    <teleport to="body">
      <div
        v-if="open"
        ref="panelRef"
        class="bg-popover text-popover-foreground fixed z-[1200] space-y-2.5 rounded-xl border p-3 shadow-xl"
        :style="panelStyle"
      >
        <div class="relative">
          <v-icon
            name="search"
            :size="14"
            class="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2"
          />
          <input
            ref="searchRef"
            v-model="search"
            type="text"
            placeholder="搜索 SVG 图标名..."
            class="bg-background focus:border-primary h-8 w-full rounded-md border pr-2.5 pl-8 text-xs outline-none"
          />
        </div>

        <div v-if="mode === 'both'" class="flex items-center gap-1 text-xs">
          <button
            v-for="tab in filterTabs"
            :key="tab.value"
            type="button"
            class="rounded-md border px-2 py-1 font-medium transition-colors"
            :class="
              activeKind === tab.value
                ? 'border-primary bg-primary/10 text-foreground'
                : 'text-muted-foreground hover:text-foreground border-transparent'
            "
            @click="activeKind = tab.value"
          >
            {{ tab.label }} ({{ tab.count }})
          </button>
        </div>

        <div
          v-if="filteredIcons.length"
          role="listbox"
          class="grid max-h-64 grid-cols-3 gap-1.5 overflow-y-auto pr-0.5"
        >
          <button
            v-for="item in filteredIcons"
            :key="`${item.kind}:${item.name}`"
            type="button"
            role="option"
            :aria-selected="isSelected(item)"
            :title="`${item.name}${item.kind === 'motion' ? ' (动效)' : ''}`"
            class="hover:bg-muted flex min-w-0 flex-col items-center gap-1.5 rounded-lg border px-1.5 py-2 text-center transition-colors"
            :class="
              isSelected(item)
                ? 'border-primary bg-primary/10 text-foreground'
                : 'border-transparent'
            "
            @click="selectIcon(item)"
          >
            <v-motion-svg
              v-if="item.kind === 'motion'"
              :name="item.name"
              :width="18"
              :height="18"
            />
            <v-icon v-else :name="item.name" :size="18" />
            <span class="text-muted-foreground w-full truncate font-mono text-[11px] leading-tight">
              {{ item.name }}
            </span>
          </button>
        </div>
        <p v-else class="text-muted-foreground py-6 text-center text-xs">未找到匹配的 SVG 图标</p>
      </div>
    </teleport>
  </div>
</template>

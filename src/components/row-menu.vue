<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { VButton } from 'vork-ui'

export interface RowAction {
  label: string
  danger?: boolean
  onSelect: () => void
}

const props = defineProps<{ actions: RowAction[] }>()

const inlineActions = computed(() =>
  props.actions.length <= 3 ? props.actions : props.actions.slice(0, 2),
)
const overflowActions = computed(() => (props.actions.length <= 3 ? [] : props.actions.slice(2)))

const triggerRef = ref<HTMLElement | null>(null)
const menuRef = ref<HTMLElement | null>(null)
const open = ref(false)
const menuStyle = ref<Record<string, string>>({})
let closeTimer: ReturnType<typeof setTimeout> | null = null

function clearCloseTimer() {
  if (closeTimer) {
    clearTimeout(closeTimer)
    closeTimer = null
  }
}

function updatePosition() {
  const el = triggerRef.value
  if (!el || typeof window === 'undefined') return
  const rect = el.getBoundingClientRect()
  menuStyle.value = {
    top: `${rect.bottom + 4}px`,
    right: `${Math.max(8, window.innerWidth - rect.right)}px`,
  }
}

async function openMenu() {
  clearCloseTimer()
  open.value = true
  await nextTick()
  updatePosition()
}

function scheduleClose() {
  clearCloseTimer()
  closeTimer = setTimeout(() => {
    open.value = false
  }, 120)
}

function toggleMenu() {
  if (open.value) {
    clearCloseTimer()
    open.value = false
  } else {
    void openMenu()
  }
}

function runOverflow(action: RowAction) {
  clearCloseTimer()
  open.value = false
  action.onSelect()
}

function handlePointerDown(event: PointerEvent) {
  if (!open.value) return
  const target = event.target as Node | null
  if (!target) return
  if (triggerRef.value?.contains(target) || menuRef.value?.contains(target)) return
  open.value = false
}

function handleKeydown(event: KeyboardEvent) {
  if (open.value && event.key === 'Escape') open.value = false
}

onMounted(() => {
  if (typeof document !== 'undefined') {
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeydown)
  }
})

onUnmounted(() => {
  clearCloseTimer()
  if (typeof document !== 'undefined') {
    document.removeEventListener('pointerdown', handlePointerDown)
    document.removeEventListener('keydown', handleKeydown)
  }
})
</script>

<template>
  <div class="flex items-center justify-start gap-1 whitespace-nowrap">
    <v-button
      v-for="(action, index) in inlineActions"
      :key="`${action.label}-${index}`"
      variant="ghost"
      size="sm"
      :class="action.danger ? 'text-destructive hover:text-destructive' : ''"
      @click="action.onSelect()"
    >
      {{ action.label }}
    </v-button>

    <span
      v-if="overflowActions.length"
      ref="triggerRef"
      class="inline-flex"
      @mouseenter="openMenu"
      @mouseleave="scheduleClose"
    >
      <v-button
        variant="ghost"
        size="sm"
        aria-haspopup="menu"
        :aria-expanded="open"
        @click="toggleMenu"
      >
        更多 ▾
      </v-button>
    </span>

    <teleport to="body">
      <div
        v-if="open && overflowActions.length"
        ref="menuRef"
        class="vk-menu"
        role="menu"
        :style="menuStyle"
        @mouseenter="clearCloseTimer"
        @mouseleave="scheduleClose"
      >
        <button
          v-for="(action, index) in overflowActions"
          :key="`${action.label}-more-${index}`"
          type="button"
          role="menuitem"
          class="vk-menu__item"
          :class="{ 'vk-menu__item--danger': action.danger }"
          @click="runOverflow(action)"
        >
          <span>{{ action.label }}</span>
        </button>
      </div>
    </teleport>
  </div>
</template>

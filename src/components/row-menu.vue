<script setup lang="ts">
import { computed } from 'vue'
import { VButton, VDropdown, type VDropdownItem } from 'vork-ui'

export interface RowAction {
  label: string
  danger?: boolean
  onSelect: () => void
}

const props = defineProps<{ actions: RowAction[] }>()

const items = computed<VDropdownItem[]>(() =>
  props.actions.map((action, index) => ({
    key: String(index),
    label: action.label,
    danger: action.danger,
  })),
)

function handleSelect(key: string) {
  const index = Number(key)
  props.actions[index]?.onSelect()
}
</script>

<template>
  <v-dropdown align="end" :items="items" @select="handleSelect">
    <template #trigger>
      <v-button variant="ghost" size="sm" aria-label="行操作">⋯</v-button>
    </template>
  </v-dropdown>
</template>

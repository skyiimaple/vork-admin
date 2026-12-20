<script setup lang="ts" generic="T extends string | number | boolean">
import { computed } from 'vue'
import { VSelect, type SelectValue, type VSelectOption } from 'vork-ui'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  modelValue: T
  options: { label: string; value: T }[]
  disabled?: boolean
  placeholder?: string
  searchable?: boolean
  size?: 'sm' | 'md' | 'lg'
}>()

const emit = defineEmits<{ 'update:modelValue': [value: T] }>()

// Index keys preserve false, 0, null-like, and empty-string option values faithfully.
const mappedOptions = computed<VSelectOption[]>(() =>
  props.options.map((option, index) => ({
    label: option.label,
    value: String(index),
  })),
)

const selected = computed(() => {
  const index = props.options.findIndex((option) => option.value === props.modelValue)
  return index < 0 ? null : String(index)
})

function update(key: SelectValue) {
  const option = props.options.find((_, index) => String(index) === String(key))
  if (option) emit('update:modelValue', option.value)
}
</script>

<template>
  <v-select
    v-bind="$attrs"
    :model-value="selected"
    :options="mappedOptions"
    :disabled="disabled"
    :placeholder="placeholder"
    :searchable="searchable"
    :size="size"
    @update:model-value="update"
  />
</template>

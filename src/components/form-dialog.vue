<script setup lang="ts">
import { VModal } from 'vork-ui'

defineProps<{
  open: boolean
  title: string
  description?: string
  wide?: boolean
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()
</script>

<template>
  <v-modal
    :open="open"
    :title="title"
    :description="description"
    :size="wide ? 'lg' : 'md'"
    @update:open="emit('update:open', $event)"
  >
    <div class="flex flex-col gap-3">
      <slot />
    </div>
    <template v-if="$slots.cancel || $slots.submit" #footer>
      <span v-if="$slots.cancel" class="inline-flex" @click="emit('update:open', false)">
        <slot name="cancel" />
      </span>
      <slot name="submit" />
    </template>
  </v-modal>
</template>

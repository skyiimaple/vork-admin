<script setup lang="ts">
import { VConfirmDialog } from 'vork-ui'

defineProps<{ state: { open: boolean; message: string } }>()
const emit = defineEmits<{ resolve: [accepted: boolean] }>()
</script>

<template>
  <v-confirm-dialog
    :open="state.open"
    :bind-global="false"
    title="确认删除"
    :description="state.message"
    confirm-text="确认删除"
    cancel-text="取消"
    danger
    @confirm="emit('resolve', true)"
    @cancel="emit('resolve', false)"
    @update:open="(next) => !next && emit('resolve', false)"
  />
</template>

<script setup lang="ts">
import { VBadge } from 'vork-ui'

defineProps<{
  label: string
  active?: boolean
}>()
</script>

<template>
  <v-badge :variant="active ? 'accent' : 'neutral'" dot>
    {{ label }}
  </v-badge>
</template>

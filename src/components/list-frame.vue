<script setup lang="ts">
import { ref } from 'vue'
import { VButton, VDrawer } from 'vork-ui'

defineProps<{
  title: string
  description: string
  fillHeight?: boolean
}>()

const emit = defineEmits<{ query: []; reset: [] }>()
const moreFiltersOpen = ref(false)

function applyMoreFilters() {
  moreFiltersOpen.value = false
  emit('query')
}
</script>

<template>
  <section class="list-frame" :class="{ 'list-frame--fill': fillHeight }">
    <div class="sr-only">
      <h1>{{ title }}</h1>
      <p>{{ description }}</p>
    </div>
    <div class="list-surface">
      <div
        v-if="$slots.filters || $slots.actions || $slots.view || $slots.moreFilters"
        class="list-toolbar"
      >
        <div v-if="$slots.filters" class="list-toolbar__filter-row">
          <slot name="filters" />
        </div>
        <div v-if="$slots.actions || $slots.view || fillHeight" class="list-toolbar__action-row">
          <div v-if="$slots.actions" class="list-toolbar__primary"><slot name="actions" /></div>
          <div class="list-toolbar__tools">
            <slot name="view" />
            <v-button
              v-if="$slots.moreFilters"
              variant="outline"
              size="sm"
              @click="moreFiltersOpen = true"
              >更多筛选</v-button
            >
            <v-button v-if="fillHeight" variant="outline" size="sm" @click="emit('reset')"
              >重置</v-button
            >
            <v-button v-if="fillHeight" variant="primary" size="sm" @click="emit('query')"
              >查询</v-button
            >
          </div>
        </div>
      </div>
      <div class="list-frame__content"><slot /></div>
    </div>
    <v-drawer
      v-if="$slots.moreFilters"
      v-model:open="moreFiltersOpen"
      title="更多筛选"
      side="right"
      size="md"
    >
      <slot name="moreFilters" />
      <template #footer>
        <div class="list-frame__drawer-actions">
          <v-button variant="outline" @click="emit('reset')">重置</v-button>
          <v-button variant="primary" @click="applyMoreFilters">应用筛选</v-button>
        </div>
      </template>
    </v-drawer>
  </section>
</template>

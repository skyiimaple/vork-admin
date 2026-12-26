<script setup lang="ts" generic="T extends { id: number }">
import { FlexRender, type Table } from '@tanstack/vue-table'
import { computed } from 'vue'
import { VButton } from 'vork-ui'
import FormSelect from '@/components/form-select.vue'
import type { ListFeatures } from '@/components/list-features'

const props = defineProps<{
  table: Table<ListFeatures, T>
  empty?: string
  remote?: { pageIndex: number; pageSize: number; total: number }
}>()

const emit = defineEmits<{ 'page-change': [pageIndex: number] }>()

const page = computed(() =>
  props.remote
    ? { pageIndex: props.remote.pageIndex - 1, pageSize: props.remote.pageSize }
    : props.table.atoms.pagination.get(),
)
const total = computed(() => props.remote?.total ?? props.table.getFilteredRowModel().rows.length)
const pageCount = computed(() =>
  Math.max(
    props.remote
      ? Math.ceil(props.remote.total / props.remote.pageSize)
      : props.table.getPageCount(),
    1,
  ),
)
const pages = computed(() => {
  const count = pageCount.value
  const current = page.value.pageIndex
  const start = Math.max(0, Math.min(current - 1, count - 3))
  return Array.from({ length: Math.min(3, count) }, (_, index) => start + index)
})

function go(index: number) {
  if (props.remote) emit('page-change', index + 1)
  else props.table.setPageIndex(index)
}

function setPageSize(value: number) {
  props.table.setPageSize(value)
}
</script>

<template>
  <div class="data-table-frame">
    <div class="data-table__scroll">
      <table class="data-table w-full border-collapse">
        <thead>
          <tr v-for="group in table.getHeaderGroups()" :key="group.id">
            <th
              v-for="header in group.headers"
              :key="header.id"
              class="text-muted-foreground h-10 border-b px-3 text-left align-middle text-sm font-medium"
              :class="header.column.id === 'actions' ? 'text-right whitespace-nowrap' : ''"
              :style="header.column.id === 'select' ? { width: '36px' } : undefined"
            >
              <flex-render v-if="!header.isPlaceholder" :header="header" />
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!table.getRowModel().rows.length">
            <td
              class="text-muted-foreground px-3 py-8 text-center"
              :colspan="table.getAllColumns().length"
            >
              <slot name="empty">{{ empty || '没有匹配的记录' }}</slot>
            </td>
          </tr>
          <tr v-for="row in table.getRowModel().rows" :key="row.id" class="hover:bg-muted/50">
            <td
              v-for="cell in row.getAllCells()"
              :key="cell.id"
              class="border-b px-3 py-2.5 align-middle"
              :class="cell.column.id === 'actions' ? 'whitespace-nowrap' : ''"
            >
              <flex-render :cell="cell" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div
      class="table-pager text-muted-foreground flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-sm"
    >
      <div class="flex items-center gap-2">
        <span>共 {{ total }} 条 · 每页</span>
        <span v-if="remote">{{ page.pageSize }}</span>
        <form-select
          v-else
          size="sm"
          class="w-20"
          :model-value="page.pageSize"
          aria-label="每页条数"
          :options="[
            { label: '10', value: 10 },
            { label: '20', value: 20 },
            { label: '50', value: 50 },
          ]"
          @update:model-value="setPageSize"
        />
      </div>
      <div class="flex items-center gap-1">
        <v-button
          variant="outline"
          size="sm"
          aria-label="上一页"
          :disabled="page.pageIndex <= 0"
          @click="go(page.pageIndex - 1)"
        >
          ‹
        </v-button>
        <v-button
          v-for="index in pages"
          :key="index"
          :variant="index === page.pageIndex ? 'primary' : 'outline'"
          size="sm"
          :aria-label="`第 ${index + 1} 页`"
          :aria-current="index === page.pageIndex ? 'page' : undefined"
          @click="go(index)"
        >
          {{ index + 1 }}
        </v-button>
        <v-button
          variant="outline"
          size="sm"
          aria-label="下一页"
          :disabled="page.pageIndex >= pageCount - 1"
          @click="go(page.pageIndex + 1)"
        >
          ›
        </v-button>
      </div>
    </div>
  </div>
</template>

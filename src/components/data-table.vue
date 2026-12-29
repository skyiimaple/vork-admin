<script setup lang="ts" generic="T extends { id: number | string }">
import { FlexRender, type Row, type Table } from '@tanstack/vue-table'
import { computed } from 'vue'
import {
  VButton,
  VDataTable,
  type RowKeyValue,
  type RowRecord,
  type TableDensity,
  type VTableColumn,
} from 'vork-ui'
import FormSelect from '@/components/form-select.vue'
import type { ListFeatures } from '@/components/list-features'

interface ColumnMetaLayout {
  width?: string
  minWidth?: string
  wrap?: boolean
  ellipsis?: boolean
  fixed?: 'left' | 'right'
  align?: 'left' | 'center' | 'right'
  hideable?: boolean
  defaultVisible?: boolean
}

const WIDE_WRAP_KEYS = new Set([
  'title',
  'content',
  'description',
  'summary',
  'name',
  'relativePath',
  'url',
  'roles',
  'permissionSummary',
])

const TIME_KEYS = new Set([
  'updatedAt',
  'createdAt',
  'publishedAt',
  'occurredAt',
  'lastSeenAt',
  'firstSeenAt',
  'expiresAt',
  'lastUsedAt',
])

const MEDIUM_KEYS = new Set(['engagement', 'email', 'slug', 'postSlug', 'path', 'tokenPrefix'])

const COMPACT_KEYS = new Set([
  'status',
  'enabled',
  'visible',
  'visibility',
  'source',
  'likes',
  'sortOrder',
  'userCount',
  'visitCount',
  'pageViewCount',
  'sizeBytes',
  'extension',
  'action',
  'actorType',
  'type',
  'depth',
])

function parsePx(raw?: string): number {
  if (!raw) return 0
  const match = /^(\d+(?:\.\d+)?)px$/.exec(raw.trim())
  if (!match) return 0
  const val = Number.parseFloat(match[1]!)
  return Number.isFinite(val) && val > 0 ? val : 0
}

function defaultLayout(key: string): ColumnMetaLayout {
  if (WIDE_WRAP_KEYS.has(key)) return { minWidth: '220px', wrap: true }
  if (TIME_KEYS.has(key)) return { width: '160px' }
  if (MEDIUM_KEYS.has(key)) return { minWidth: '160px' }
  if (COMPACT_KEYS.has(key)) return { width: '104px' }
  return { minWidth: '132px' }
}

const props = withDefaults(
  defineProps<{
    table: Table<ListFeatures, T>
    empty?: string
    remote?: { pageIndex: number; pageSize: number; total: number }
    scrollX?: string | number
    maxHeight?: string
    density?: TableDensity
    actionsWidth?: string
    fixedActions?: boolean
    fixedSelection?: boolean
    columnSettings?: boolean
    storageKey?: string
    loading?: boolean
  }>(),
  {
    density: 'default',
    actionsWidth: '188px',
    fixedActions: true,
    fixedSelection: true,
    columnSettings: false,
    loading: false,
  },
)

const emit = defineEmits<{ 'page-change': [pageIndex: number] }>()

const leafColumns = computed(() => props.table.getAllLeafColumns())
const hasSelection = computed(() => leafColumns.value.some((col) => col.id === 'select'))
const hasActions = computed(() => leafColumns.value.some((col) => col.id === 'actions'))

const vColumns = computed<VTableColumn[]>(() =>
  leafColumns.value
    .filter((col) => col.id !== 'select' && col.id !== 'actions')
    .map((col) => {
      const meta = (col.columnDef.meta ?? {}) as ColumnMetaLayout
      const fallback = defaultLayout(col.id)
      const label = typeof col.columnDef.header === 'string' ? col.columnDef.header : col.id
      return {
        key: col.id,
        label,
        width: meta.width ?? fallback.width,
        minWidth: meta.minWidth ?? fallback.minWidth,
        wrap: meta.wrap ?? fallback.wrap,
        ellipsis: meta.ellipsis ?? fallback.ellipsis,
        fixed: meta.fixed ?? fallback.fixed,
        align: meta.align ?? fallback.align,
        hideable: meta.hideable,
        defaultVisible: meta.defaultVisible,
      }
    }),
)

const effectiveScrollX = computed<string | number | undefined>(() => {
  if (props.scrollX !== undefined && props.scrollX !== '') return props.scrollX
  let total = hasSelection.value ? 40 : 0
  for (const col of vColumns.value) {
    total += parsePx(col.width) || parsePx(col.minWidth) || 132
  }
  if (hasActions.value) {
    total += parsePx(props.actionsWidth) || 188
  }
  return total > 0 ? `${total}px` : undefined
})

const vRows = computed<RowRecord[]>(() =>
  props.table.getRowModel().rows.map((row) => ({
    __rowId: row.id,
    __tanstackRow: row,
  })),
)

function cellFor(record: RowRecord, columnId: string) {
  const row = record.__tanstackRow as Row<ListFeatures, T> | undefined
  return row?.getAllCells().find((cell) => cell.column.id === columnId)
}

const selectedKeys = computed<RowKeyValue[]>(() => {
  if (!hasSelection.value) return []
  return Object.entries(props.table.atoms.rowSelection.get())
    .filter(([, checked]) => Boolean(checked))
    .map(([key]) => key)
})

function onUpdateSelectedKeys(keys: RowKeyValue[]) {
  if (!hasSelection.value) return
  props.table.setRowSelection(Object.fromEntries(keys.map((key) => [String(key), true])))
}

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
  <div class="data-table-frame" :style="{ '--admin-actions-width': actionsWidth }">
    <v-data-table
      :columns="vColumns"
      :rows="vRows"
      row-key="__rowId"
      :density="density"
      :max-height="maxHeight"
      sticky-header
      :scroll-x="effectiveScrollX"
      :selectable="hasSelection"
      :selected-keys="selectedKeys"
      :fixed-selection="fixedSelection"
      :fixed-actions="fixedActions"
      :column-settings="columnSettings"
      :storage-key="storageKey"
      :loading="loading"
      :empty-text="empty || '没有匹配的记录'"
      @update:selected-keys="onUpdateSelectedKeys"
    >
      <template v-for="col in vColumns" :key="col.key" #[`cell-${col.key}`]="{ row }">
        <flex-render v-if="cellFor(row, col.key)" :cell="cellFor(row, col.key)!" />
      </template>

      <template v-if="hasActions" #actions="{ row }">
        <flex-render v-if="cellFor(row, 'actions')" :cell="cellFor(row, 'actions')!" />
      </template>

      <template #empty>
        <div class="text-muted-foreground px-3 py-8 text-center">
          <slot name="empty">{{ empty || '没有匹配的记录' }}</slot>
        </div>
      </template>

      <template #footer>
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
      </template>
    </v-data-table>
  </div>
</template>

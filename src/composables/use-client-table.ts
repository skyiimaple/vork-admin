import {
  useTable,
  type ColumnDef,
  type ColumnFiltersState,
  type PaginationState,
  type Row,
  type RowSelectionState,
  type Updater,
} from '@tanstack/vue-table'
import { computed, ref, watch, type Ref } from 'vue'
import { listFeatures, type ListFeatures } from '@/components/list-features'

function apply<T>(updater: Updater<T>, current: T): T {
  if (typeof updater === 'function') return (updater as (old: T) => T)(current)
  return updater
}

export function useClientTable<T extends { id: number | string }>(
  rows: Ref<T[]>,
  columns: ColumnDef<ListFeatures, T>[],
) {
  const pagination = ref<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const globalFilter = ref('')
  const columnFilters = ref<ColumnFiltersState>([])
  const rowSelection = ref<RowSelectionState>({})
  const state = computed(() => ({
    pagination: pagination.value,
    globalFilter: globalFilter.value,
    columnFilters: columnFilters.value,
    rowSelection: rowSelection.value,
  }))

  const table = useTable({
    features: listFeatures,
    columns,
    data: rows,
    state,
    getRowId: (row: T) => String(row.id),
    enableRowSelection: true,
    globalFilterFn: (row: Row<ListFeatures, T>, _columnId: string, filterValue: unknown) => {
      const needle = String(filterValue ?? '')
        .trim()
        .toLowerCase()
      if (!needle) return true
      return JSON.stringify(row.original).toLowerCase().includes(needle)
    },
    onPaginationChange: (updater) => {
      pagination.value = apply(updater, pagination.value)
    },
    onGlobalFilterChange: (updater) => {
      globalFilter.value = apply(updater, globalFilter.value)
    },
    onColumnFiltersChange: (updater) => {
      columnFilters.value = apply(updater, columnFilters.value)
    },
    onRowSelectionChange: (updater) => {
      rowSelection.value = apply(updater, rowSelection.value)
    },
  })

  watch([globalFilter, columnFilters], () => {
    pagination.value = { ...pagination.value, pageIndex: 0 }
    rowSelection.value = {}
  })

  function setPageSize(pageSize: number) {
    pagination.value = { pageIndex: 0, pageSize }
  }

  return { table, pagination, globalFilter, columnFilters, rowSelection, setPageSize }
}

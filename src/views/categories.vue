<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { ColumnDef } from '@tanstack/vue-table'
import { computed, h, reactive, ref } from 'vue'
import { VButton, VInput, VSwitch } from 'vork-ui'
import { createCategory, deleteCategory, listAllAdminCategories, updateCategory } from '@/api/blog'
import { errorMessage } from '@/api/client'
import type { Category } from '@/api/types'
import ConfirmationDialog from '@/components/confirmation-dialog.vue'
import DataTable from '@/components/data-table.vue'
import FormDialog from '@/components/form-dialog.vue'
import type { ListFeatures } from '@/components/list-features'
import ListFrame from '@/components/list-frame.vue'
import RowMenu from '@/components/row-menu.vue'
import StatusBadge from '@/components/status-badge.vue'
import { useClientTable } from '@/composables/use-client-table'
import { useConfirmation } from '@/composables/use-confirmation'
import { useAuthStore } from '@/stores/auth-store'
import { suggestSlug } from '@/utils/slug'

const { confirmation, requestConfirmation, resolveConfirmation } = useConfirmation()
const auth = useAuthStore()
const queryClient = useQueryClient()
const error = ref('')
const open = ref(false)
const editing = ref<Category | null>(null)
const form = reactive({
  name: '',
  slug: '',
  description: '',
  sortOrder: 0,
  enabled: true,
})

const categoriesQuery = useQuery({
  queryKey: ['categories', 'admin'],
  queryFn: listAllAdminCategories,
})
const rows = computed(() => categoriesQuery.data.value ?? [])
const canWrite = computed(() => auth.can('article:write'))

function reset(category: Category | null) {
  editing.value = category
  form.name = category?.name ?? ''
  form.slug = category?.slug ?? ''
  form.description = category?.description ?? ''
  form.sortOrder = category?.sortOrder ?? 0
  form.enabled = category?.enabled ?? true
  open.value = true
}

async function refresh() {
  await queryClient.invalidateQueries({ queryKey: ['categories'] })
}

const save = useMutation({
  mutationFn: () => {
    const name = form.name.trim()
    const body = {
      name,
      slug: form.slug.trim() || suggestSlug(name) || undefined,
      description: form.description.trim() || null,
      sortOrder: Number(form.sortOrder) || 0,
      enabled: form.enabled,
    }
    if (editing.value) return updateCategory(editing.value.id, body)
    return createCategory(body)
  },
  onSuccess: async () => {
    open.value = false
    error.value = ''
    await refresh()
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const toggleEnabled = useMutation({
  mutationFn: (category: Category) =>
    updateCategory(category.id, {
      name: category.name,
      slug: category.slug,
      description: category.description,
      sortOrder: category.sortOrder,
      enabled: !category.enabled,
    }),
  onSuccess: refresh,
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const remove = useMutation({
  mutationFn: (id: number) => deleteCategory(id),
  onSuccess: refresh,
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const columns: ColumnDef<ListFeatures, Category>[] = [
  {
    accessorKey: 'name',
    header: '名称',
    cell: ({ row }) => h('span', { class: 'font-medium' }, row.original.name),
  },
  {
    accessorKey: 'slug',
    header: '标识',
    cell: ({ row }) =>
      h('span', { class: 'text-muted-foreground font-mono text-xs' }, row.original.slug),
  },
  {
    accessorKey: 'sortOrder',
    header: '排序',
  },
  {
    accessorKey: 'enabled',
    header: '状态',
    cell: ({ row }) =>
      h(StatusBadge, {
        label: row.original.enabled ? '启用' : '停用',
        active: row.original.enabled,
      }),
  },
  {
    accessorKey: 'description',
    header: '说明',
    cell: ({ row }) =>
      h('span', { class: 'text-muted-foreground' }, row.original.description || '—'),
  },
  {
    id: 'actions',
    header: '',
    cell: ({ row }) => {
      if (!canWrite.value) return '—'
      return h(RowMenu, {
        actions: [
          { label: '编辑', onSelect: () => reset(row.original) },
          {
            label: row.original.enabled ? '停用' : '启用',
            onSelect: () => toggleEnabled.mutate(row.original),
          },
          {
            label: '删除',
            danger: true,
            onSelect: async () => {
              if (!(await requestConfirmation(`删除分类「${row.original.name}」？`))) return
              void remove.mutateAsync(row.original.id).catch((reason) => {
                error.value = errorMessage(reason)
              })
            },
          },
        ],
      })
    },
  },
]

const { table, globalFilter } = useClientTable(rows, columns)

function resetFilters() {
  globalFilter.value = ''
  table.setPageIndex(0)
}
</script>

<template>
  <p v-if="error || categoriesQuery.isError.value" class="text-destructive mb-3 text-sm">
    {{ error || errorMessage(categoriesQuery.error.value) }}
  </p>
  <list-frame
    title="文章分类"
    description="维护受控分类字典。发布文章时分类必须存在且启用。"
    fill-height
    @reset="resetFilters"
    @query="table.setPageIndex(0)"
  >
    <template #actions>
      <v-button v-if="canWrite" variant="primary" size="sm" @click="reset(null)"
        >+ 新建分类</v-button
      >
    </template>
    <template #filters>
      <v-input
        v-model="globalFilter"
        size="sm"
        class="w-full"
        placeholder="筛选名称或标识…"
        aria-label="关键词"
        clearable
      />
    </template>
    <data-table :table="table" empty="还没有分类。" />
  </list-frame>
  <form-dialog
    :open="open"
    :title="editing ? '编辑分类' : '新建分类'"
    description="分类名称会写入文章；停用后不能再用于发布。"
    @update:open="open = $event"
  >
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      名称
      <v-input v-model="form.name" placeholder="例如 AI" />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      标识
      <v-input v-model="form.slug" placeholder="小写英文和连字符，可留空自动生成" />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      排序
      <v-input v-model.number="form.sortOrder" type="number" />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      说明
      <v-input v-model="form.description" placeholder="可选" />
    </label>
    <label class="flex items-center justify-between gap-3 text-sm font-medium">
      启用
      <v-switch v-model="form.enabled" />
    </label>
    <template #cancel>
      <v-button variant="outline" type="button">取消</v-button>
    </template>
    <template #submit>
      <v-button
        variant="primary"
        type="button"
        :disabled="save.isPending.value"
        @click="save.mutate()"
        >保存</v-button
      >
    </template>
  </form-dialog>
  <confirmation-dialog :state="confirmation" @resolve="resolveConfirmation" />
</template>

<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { ColumnDef } from '@tanstack/vue-table'
import { computed, h, reactive, ref } from 'vue'
import { VButton, VInput } from 'vork-ui'
import { api, errorMessage } from '@/api/client'
import type { PermissionRecord } from '@/api/types'
import ConfirmationDialog from '@/components/confirmation-dialog.vue'
import DataTable from '@/components/data-table.vue'
import FormDialog from '@/components/form-dialog.vue'
import FormSelect from '@/components/form-select.vue'
import type { ListFeatures } from '@/components/list-features'
import ListFrame from '@/components/list-frame.vue'
import RowMenu from '@/components/row-menu.vue'
import StatusBadge from '@/components/status-badge.vue'
import { useClientTable } from '@/composables/use-client-table'
import { useConfirmation } from '@/composables/use-confirmation'

const { confirmation, requestConfirmation, resolveConfirmation } = useConfirmation()

const queryClient = useQueryClient()
const error = ref('')
const open = ref(false)
const editing = ref<PermissionRecord | null>(null)
const group = ref('ALL')
const form = reactive({ name: '', code: '', group: '内容', description: '' })

const permissionsQuery = useQuery({
  queryKey: ['permissions'],
  queryFn: () => api<{ permissions: PermissionRecord[] }>('/api/v1/admin/permissions'),
})
const rows = computed(() =>
  (permissionsQuery.data.value?.permissions ?? []).filter(
    (item) => group.value === 'ALL' || item.group === group.value,
  ),
)

function reset(permission: PermissionRecord | null) {
  editing.value = permission
  form.name = permission?.name ?? ''
  form.code = permission?.code ?? ''
  form.group = permission?.group ?? '内容'
  form.description = permission?.description ?? ''
  open.value = true
}

const save = useMutation({
  mutationFn: () => {
    const body = JSON.stringify({
      name: form.name.trim(),
      code: form.code.trim(),
      group: form.group.trim(),
      description: form.description.trim(),
    })
    if (editing.value)
      return api(`/api/v1/admin/permissions/${editing.value.id}`, { method: 'PUT', body })
    return api('/api/v1/admin/permissions', { method: 'POST', body })
  },
  onSuccess: async () => {
    open.value = false
    error.value = ''
    await queryClient.invalidateQueries({ queryKey: ['permissions'] })
    await queryClient.invalidateQueries({ queryKey: ['roles'] })
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const remove = useMutation({
  mutationFn: (id: number) => api(`/api/v1/admin/permissions/${id}`, { method: 'DELETE' }),
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['permissions'] })
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const columns: ColumnDef<ListFeatures, PermissionRecord>[] = [
  {
    accessorKey: 'name',
    header: '权限名',
    cell: ({ row }) => h('span', { class: 'font-medium' }, row.original.name),
  },
  {
    accessorKey: 'code',
    header: '编码',
    cell: ({ row }) => h('span', { class: 'text-muted-foreground' }, row.original.code),
  },
  {
    accessorKey: 'group',
    header: '分组',
    cell: ({ row }) => h(StatusBadge, { label: row.original.group }),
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
    cell: ({ row }) =>
      h(RowMenu, {
        actions: [
          { label: '编辑', onSelect: () => reset(row.original) },
          {
            label: '删除',
            danger: true,
            onSelect: async () => {
              if (!(await requestConfirmation(`删除权限 ${row.original.code}？`))) return
              remove.mutate(row.original.id)
            },
          },
        ],
      }),
  },
]

const { table, globalFilter } = useClientTable(rows, columns)

function resetFilters() {
  globalFilter.value = ''
  group.value = 'ALL'
  table.setPageIndex(0)
}
</script>

<template>
  <p v-if="error || permissionsQuery.isError.value" class="text-destructive mb-3 text-sm">
    {{ error || errorMessage(permissionsQuery.error.value) }}
  </p>
  <list-frame
    title="权限"
    description="权限点列表，供角色勾选绑定。"
    fill-height
    @reset="resetFilters"
    @query="table.setPageIndex(0)"
  >
    <template #actions>
      <v-button variant="primary" size="sm" @click="reset(null)">+ 新建权限</v-button>
    </template>
    <template #filters>
      <v-input
        v-model="globalFilter"
        size="sm"
        class="w-full"
        placeholder="筛选…"
        aria-label="关键词"
        clearable
      />
      <form-select
        v-model="group"
        size="sm"
        class="w-full"
        aria-label="权限分组"
        :options="[
          { label: '全部分组', value: 'ALL' },
          { label: '概览', value: '概览' },
          { label: '内容', value: '内容' },
          { label: '系统', value: '系统' },
        ]"
      />
    </template>
    <data-table :table="table" />
  </list-frame>
  <form-dialog
    :open="open"
    :title="editing ? '编辑权限' : '新建权限'"
    description="权限点供角色勾选；编码建议 resource:action。"
    @update:open="open = $event"
  >
    <label class="flex flex-col gap-1.5 text-sm font-medium"
      >权限名<v-input v-model="form.name"
    /></label>
    <label class="flex flex-col gap-1.5 text-sm font-medium"
      >编码<v-input v-model="form.code"
    /></label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      分组
      <form-select
        v-model="form.group"
        :options="[
          { label: '概览', value: '概览' },
          { label: '内容', value: '内容' },
          { label: '系统', value: '系统' },
        ]"
      />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium"
      >说明<v-input v-model="form.description"
    /></label>
    <template #cancel><v-button variant="outline" type="button">取消</v-button></template>
    <template #submit
      ><v-button variant="primary" type="button" @click="save.mutate()">{{
        editing ? '保存' : '创建'
      }}</v-button></template
    >
  </form-dialog>
  <confirmation-dialog :state="confirmation" @resolve="resolveConfirmation" />
</template>

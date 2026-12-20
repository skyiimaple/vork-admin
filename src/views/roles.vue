<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { ColumnDef } from '@tanstack/vue-table'
import { computed, h, reactive, ref } from 'vue'
import { VButton, VCheckbox, VInput } from 'vork-ui'
import { api, errorMessage } from '@/api/client'
import type { PermissionRecord, RoleRecord } from '@/api/types'
import ConfirmationDialog from '@/components/confirmation-dialog.vue'
import DataTable from '@/components/data-table.vue'
import FormDialog from '@/components/form-dialog.vue'
import type { ListFeatures } from '@/components/list-features'
import ListFrame from '@/components/list-frame.vue'
import RowMenu from '@/components/row-menu.vue'
import { useClientTable } from '@/composables/use-client-table'
import { useConfirmation } from '@/composables/use-confirmation'
import { formatShanghai } from '@/utils/time'

const { confirmation, requestConfirmation, resolveConfirmation } = useConfirmation()

const queryClient = useQueryClient()
const error = ref('')
const open = ref(false)
const editing = ref<RoleRecord | null>(null)
const form = reactive({ name: '', code: '', description: '', permissionIds: [] as number[] })

const rolesQuery = useQuery({
  queryKey: ['roles'],
  queryFn: () => api<{ roles: RoleRecord[] }>('/api/v1/admin/roles'),
})
const permissionsQuery = useQuery({
  queryKey: ['permissions'],
  queryFn: () => api<{ permissions: PermissionRecord[] }>('/api/v1/admin/permissions'),
})
const rows = computed(() => rolesQuery.data.value?.roles ?? [])

function reset(role: RoleRecord | null) {
  editing.value = role
  form.name = role?.name ?? ''
  form.code = role?.code ?? ''
  form.description = role?.description ?? ''
  form.permissionIds = role ? [...role.permissionIds] : []
  open.value = true
}

function toggle(id: number) {
  form.permissionIds = form.permissionIds.includes(id)
    ? form.permissionIds.filter((item) => item !== id)
    : [...form.permissionIds, id]
}

const save = useMutation({
  mutationFn: () => {
    const body = JSON.stringify({
      name: form.name.trim(),
      code: form.code.trim(),
      description: form.description.trim(),
      permissionIds: form.permissionIds,
    })
    if (editing.value)
      return api(`/api/v1/admin/roles/${editing.value.id}`, { method: 'PUT', body })
    return api('/api/v1/admin/roles', { method: 'POST', body })
  },
  onSuccess: async () => {
    open.value = false
    error.value = ''
    await queryClient.invalidateQueries({ queryKey: ['roles'] })
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const remove = useMutation({
  mutationFn: (id: number) => api(`/api/v1/admin/roles/${id}`, { method: 'DELETE' }),
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['roles'] })
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const columns: ColumnDef<ListFeatures, RoleRecord>[] = [
  {
    accessorKey: 'name',
    header: '角色名',
    cell: ({ row }) => h('span', { class: 'font-medium' }, row.original.name),
  },
  {
    accessorKey: 'code',
    header: '编码',
    cell: ({ row }) => h('span', { class: 'text-muted-foreground' }, row.original.code),
  },
  { accessorKey: 'userCount', header: '用户数' },
  {
    accessorKey: 'permissionSummary',
    header: '权限摘要',
    cell: ({ row }) =>
      h('span', { class: 'text-muted-foreground' }, row.original.permissionSummary),
  },
  {
    accessorKey: 'updatedAt',
    header: '更新时间',
    cell: ({ row }) =>
      h(
        'span',
        { class: 'text-muted-foreground' },
        formatShanghai(row.original.updatedAt).slice(0, 10),
      ),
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
              if (row.original.builtin) {
                error.value = '内置角色不能删除'
                return
              }
              if (!(await requestConfirmation(`删除角色 ${row.original.name}？`))) return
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
  table.setPageIndex(0)
}
</script>

<template>
  <p v-if="error || rolesQuery.isError.value" class="text-destructive mb-3 text-sm">
    {{ error || errorMessage(rolesQuery.error.value) }}
  </p>
  <list-frame
    title="角色"
    description="配置角色及其权限集。"
    fill-height
    @reset="resetFilters"
    @query="table.setPageIndex(0)"
  >
    <template #actions>
      <v-button variant="primary" size="sm" @click="reset(null)">+ 新建角色</v-button>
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
    </template>
    <data-table :table="table" />
  </list-frame>
  <form-dialog
    :open="open"
    wide
    :title="editing ? '编辑角色' : '新建角色'"
    description="设置角色编码，并勾选可访问的权限点。"
    @update:open="open = $event"
  >
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      角色名
      <v-input v-model="form.name" />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      编码
      <v-input v-model="form.code" :disabled="editing?.builtin" />
      <span class="text-muted-foreground font-normal">唯一，用于接口鉴权</span>
    </label>
    <div class="flex flex-col gap-1.5 text-sm font-medium">
      权限
      <div class="grid grid-cols-2 gap-2 font-normal">
        <v-checkbox
          v-for="permission in permissionsQuery.data.value?.permissions ?? []"
          :key="permission.id"
          :model-value="form.permissionIds.includes(permission.id)"
          :label="permission.code"
          @update:model-value="toggle(permission.id)"
        />
      </div>
    </div>
    <template #cancel>
      <v-button variant="outline" type="button">取消</v-button>
    </template>
    <template #submit>
      <v-button variant="primary" type="button" @click="save.mutate()">保存</v-button>
    </template>
  </form-dialog>
  <confirmation-dialog :state="confirmation" @resolve="resolveConfirmation" />
</template>

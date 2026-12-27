<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { ColumnDef } from '@tanstack/vue-table'
import { computed, h, ref } from 'vue'
import { VBadge, VButton, VCheckbox, VInput } from 'vork-ui'
import { api, errorMessage } from '@/api/client'
import type { RoleRecord, User } from '@/api/types'
import ConfirmationDialog from '@/components/confirmation-dialog.vue'
import DataTable from '@/components/data-table.vue'
import FormSelect from '@/components/form-select.vue'
import type { ListFeatures } from '@/components/list-features'
import ListFrame from '@/components/list-frame.vue'
import RowMenu from '@/components/row-menu.vue'
import StatusBadge from '@/components/status-badge.vue'
import UserFormDialog from '@/components/user-form-dialog.vue'
import { useClientTable } from '@/composables/use-client-table'
import { useConfirmation } from '@/composables/use-confirmation'
import { useAuthStore } from '@/stores/auth-store'

const { confirmation, requestConfirmation, resolveConfirmation } = useConfirmation()

const auth = useAuthStore()
const queryClient = useQueryClient()
const error = ref('')
const dialogOpen = ref(false)
const editing = ref<User | null>(null)
const enabledFilter = ref<'ALL' | 'true' | 'false'>('ALL')
const accountTypeFilter = ref<'ALL' | 'ADMIN' | 'SPACE'>('ALL')
const roleFilter = ref('ALL')
const roleAssignedFilter = ref<'ALL' | 'true' | 'false'>('ALL')

function isSpaceUser(user: User): boolean {
  return user.role === 'MEMBER' && user.roles.length === 0
}

const usersQuery = useQuery({
  queryKey: ['users'],
  queryFn: () => api<{ users: User[] }>('/api/v1/admin/users'),
})
const rolesQuery = useQuery({
  queryKey: ['roles'],
  queryFn: () => api<{ roles: RoleRecord[] }>('/api/v1/admin/roles'),
  enabled: computed(() => auth.can('role:manage') || auth.can('user:manage')),
})

const rows = computed(() => {
  return (usersQuery.data.value?.users ?? []).filter((user) => {
    if (enabledFilter.value === 'true' && !user.enabled) return false
    if (enabledFilter.value === 'false' && user.enabled) return false
    if (accountTypeFilter.value === 'SPACE' && !isSpaceUser(user)) return false
    if (accountTypeFilter.value === 'ADMIN' && isSpaceUser(user)) return false
    if (roleFilter.value !== 'ALL' && !user.roles.some((role) => role.code === roleFilter.value))
      return false
    if (roleAssignedFilter.value === 'true' && !user.roles.length) return false
    if (roleAssignedFilter.value === 'false' && user.roles.length) return false
    return true
  })
})

async function refresh() {
  await queryClient.invalidateQueries({ queryKey: ['users'] })
}

const saveUser = useMutation({
  mutationFn: async (input: {
    username: string
    displayName: string
    email: string
    password: string
    roleIds: number[]
    enabled: boolean
    role: 'ADMIN' | 'EDITOR'
  }) => {
    if (editing.value) {
      return api(`/api/v1/admin/users/${editing.value.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          email: input.email,
          password: input.password || undefined,
          roleIds: input.roleIds,
          enabled: input.enabled,
          displayName: input.displayName,
        }),
      })
    }
    return api('/api/v1/admin/users', {
      method: 'POST',
      body: JSON.stringify({
        username: input.username,
        displayName: input.displayName,
        password: input.password,
        role: input.role,
        email: input.email || undefined,
        roleIds: input.roleIds,
        enabled: input.enabled,
      }),
    })
  },
  onSuccess: async () => {
    dialogOpen.value = false
    error.value = ''
    await refresh()
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const removeUser = useMutation({
  mutationFn: (id: number) => api(`/api/v1/admin/users/${id}`, { method: 'DELETE' }),
  onSuccess: refresh,
})

const columns: ColumnDef<ListFeatures, User>[] = [
  {
    id: 'select',
    header: ({ table }) =>
      h(VCheckbox, {
        'aria-label': '选择本页全部记录',
        modelValue: table.getIsAllPageRowsSelected(),
        indeterminate: table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected(),
        'onUpdate:modelValue': (value: boolean) => table.toggleAllPageRowsSelected(value),
      }),
    cell: ({ row }) =>
      h(VCheckbox, {
        'aria-label': '选择此记录',
        modelValue: row.getIsSelected(),
        'onUpdate:modelValue': (value: boolean) => row.toggleSelected(value),
      }),
  },
  {
    accessorKey: 'username',
    header: '用户名',
    cell: ({ row }) => h('span', { class: 'font-medium' }, row.original.username),
  },
  {
    id: 'accountType',
    header: '账号类型',
    accessorFn: (row) => (isSpaceUser(row) ? '协作空间' : '管理后台'),
    cell: ({ row }) => {
      const space = isSpaceUser(row.original)
      return h(VBadge, { variant: space ? 'neutral' : 'accent' }, () =>
        space ? '协作空间' : '管理后台',
      )
    },
  },
  {
    accessorKey: 'email',
    header: '邮箱',
    cell: ({ row }) => h('span', { class: 'text-muted-foreground' }, row.original.email || '—'),
  },
  {
    id: 'roles',
    header: '角色',
    accessorFn: (row) => row.roles.map((role) => role.name).join(' '),
    cell: ({ row }) => row.original.roles.map((role) => role.name).join('、') || '—',
  },
  {
    id: 'enabled',
    header: '状态',
    accessorFn: (row) => (row.enabled ? '启用' : '停用'),
    cell: ({ row }) =>
      h(StatusBadge, {
        label: row.original.enabled ? '启用' : '停用',
        active: row.original.enabled,
      }),
  },
  {
    id: 'actions',
    header: '',
    cell: ({ row }) => {
      if (!auth.can('user:manage')) return '—'
      return h(RowMenu, {
        actions: [
          {
            label: '编辑',
            onSelect: () => {
              editing.value = row.original
              dialogOpen.value = true
            },
          },
          {
            label: row.original.enabled ? '停用' : '启用',
            onSelect: () =>
              void api(`/api/v1/admin/users/${row.original.id}`, {
                method: 'PUT',
                body: JSON.stringify({ enabled: !row.original.enabled }),
              })
                .then(refresh)
                .catch((reason) => {
                  error.value = errorMessage(reason)
                }),
          },
          {
            label: '删除',
            danger: true,
            onSelect: async () => {
              if (row.original.id === auth.user?.id) {
                error.value = '不能删除当前登录用户'
                return
              }
              if (!(await requestConfirmation(`删除用户 ${row.original.username}？`))) return
              void removeUser.mutateAsync(row.original.id).catch((reason) => {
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
  enabledFilter.value = 'ALL'
  accountTypeFilter.value = 'ALL'
  roleFilter.value = 'ALL'
  roleAssignedFilter.value = 'ALL'
  table.setPageIndex(0)
}
const roleOptions = computed(() => rolesQuery.data.value?.roles ?? [])

function create() {
  editing.value = null
  dialogOpen.value = true
}
</script>

<template>
  <p v-if="error || usersQuery.isError.value" class="text-destructive mb-3 text-sm">
    {{ error || errorMessage(usersQuery.error.value) }}
  </p>
  <list-frame
    title="用户"
    description="管理系统用户、协作空间成员与角色分配。"
    fill-height
    @reset="resetFilters"
    @query="table.setPageIndex(0)"
  >
    <template #actions>
      <v-button v-if="auth.can('user:manage')" variant="primary" size="sm" @click="create"
        >+ 新建用户</v-button
      >
    </template>
    <template #filters>
      <v-input
        v-model="globalFilter"
        size="sm"
        class="w-full"
        placeholder="用户名或邮箱"
        prefix-icon="search"
        aria-label="关键词"
        clearable
      />
      <form-select
        v-model="accountTypeFilter"
        size="sm"
        class="w-full"
        aria-label="账号类型"
        :options="[
          { label: '全部账号', value: 'ALL' },
          { label: '管理后台', value: 'ADMIN' },
          { label: '协作空间', value: 'SPACE' },
        ]"
      />
      <form-select
        v-model="enabledFilter"
        size="sm"
        class="w-full"
        aria-label="用户状态"
        :options="[
          { label: '全部状态', value: 'ALL' },
          { label: '启用', value: 'true' },
          { label: '停用', value: 'false' },
        ]"
      />
      <form-select
        v-model="roleFilter"
        size="sm"
        class="w-full"
        aria-label="用户角色"
        :options="[
          { label: '全部角色', value: 'ALL' },
          ...roleOptions.map((role) => ({ label: role.name, value: role.code })),
        ]"
      />
    </template>
    <template #moreFilters>
      <label class="list-filter-field">
        角色分配
        <form-select
          v-model="roleAssignedFilter"
          aria-label="角色分配"
          :options="[
            { label: '全部用户', value: 'ALL' },
            { label: '已分配角色', value: 'true' },
            { label: '未分配角色', value: 'false' },
          ]"
        />
      </label>
    </template>
    <data-table
      :table="table"
      column-settings
      storage-key="vork-admin:table:users"
      actions-width="196px"
      empty="还没有用户。"
    />
  </list-frame>
  <user-form-dialog
    :open="dialogOpen"
    :user="editing"
    :roles="roleOptions"
    @update:open="dialogOpen = $event"
    @submit="saveUser.mutate"
  />
  <confirmation-dialog :state="confirmation" @resolve="resolveConfirmation" />
</template>

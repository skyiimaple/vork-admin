<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { ColumnDef } from '@tanstack/vue-table'
import { computed, h, reactive, ref } from 'vue'
import { api, errorMessage } from '@/api/client'
import type { RoleRecord, User } from '@/api/types'
import DataTable from '@/components/data-table.vue'
import FormDialog from '@/components/form-dialog.vue'
import type { ListFeatures } from '@/components/list-features'
import RowMenu from '@/components/row-menu.vue'
import StatusBadge from '@/components/status-badge.vue'
import UserFormDialog from '@/components/user-form-dialog.vue'
import { VButton, VInput } from 'vork-ui'
import { useClientTable } from '@/composables/use-client-table'
import { useAuthStore } from '@/stores/auth-store'
import { formatShanghai } from '@/utils/time'

const auth = useAuthStore()
const queryClient = useQueryClient()
const error = ref('')
const notice = ref('')
const passwordOpen = ref(false)
const profileOpen = ref(false)
const editorOpen = ref(false)
const editing = ref<User | null>(null)
const password = reactive({ currentPassword: '', newPassword: '' })
const profile = reactive({
  displayName: auth.user?.displayName ?? '',
  email: auth.user?.email ?? '',
})

const canList = computed(() => auth.can('user:list') || auth.can('user:manage'))
const usersQuery = useQuery({
  queryKey: ['users'],
  queryFn: () => api<{ users: User[] }>('/api/v1/admin/users'),
  enabled: canList,
})
const rolesQuery = useQuery({
  queryKey: ['roles'],
  queryFn: () => api<{ roles: RoleRecord[] }>('/api/v1/admin/roles'),
  enabled: computed(() => auth.can('user:manage')),
})
const rows = computed(() => usersQuery.data.value?.users ?? [])
const editorRoleId = computed(
  () => rolesQuery.data.value?.roles.find((role) => role.code === 'editor')?.id ?? null,
)

const columns: ColumnDef<ListFeatures, User>[] = [
  { accessorKey: 'username', header: '用户名' },
  {
    accessorKey: 'email',
    header: '邮箱',
    cell: ({ row }) => h('span', { class: 'text-muted-foreground' }, row.original.email || '—'),
  },
  {
    id: 'roles',
    header: '角色',
    accessorFn: (row) => row.roles.map((role) => role.name).join('、'),
    cell: ({ row }) =>
      h(StatusBadge, { label: row.original.roles.map((role) => role.name).join('、') || '—' }),
  },
  {
    accessorKey: 'createdAt',
    header: '开通时间',
    cell: ({ row }) =>
      h('span', { class: 'text-muted-foreground' }, formatShanghai(row.original.createdAt)),
  },
  {
    id: 'actions',
    header: '',
    cell: ({ row }) => {
      if (!auth.can('user:manage') || row.original.id === auth.user?.id)
        return h('span', { class: 'text-muted-foreground' }, '—')
      return h(RowMenu, {
        actions: [
          {
            label: '编辑',
            onSelect: () => {
              editing.value = row.original
              editorOpen.value = true
            },
          },
        ],
      })
    },
  },
]

const { table } = useClientTable(rows, columns)

const saveProfile = useMutation({
  mutationFn: () =>
    api<User>('/api/v1/auth/me', {
      method: 'PATCH',
      body: JSON.stringify({
        displayName: profile.displayName.trim(),
        email: profile.email.trim(),
      }),
    }),
  onSuccess: (user) => {
    auth.user = user
    profileOpen.value = false
    notice.value = '资料已更新'
    error.value = ''
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const savePassword = useMutation({
  mutationFn: () =>
    api('/api/v1/auth/password', {
      method: 'POST',
      body: JSON.stringify(password),
    }),
  onSuccess: () => {
    password.currentPassword = ''
    password.newPassword = ''
    passwordOpen.value = false
    notice.value = '密码已更新'
    error.value = ''
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const saveUser = useMutation({
  mutationFn: (input: {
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
    editorOpen.value = false
    notice.value = '账号已开通'
    error.value = ''
    await queryClient.invalidateQueries({ queryKey: ['users'] })
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

function openProfile() {
  profile.displayName = auth.user?.displayName ?? ''
  profile.email = auth.user?.email ?? ''
  profileOpen.value = true
}

function openEditor() {
  editing.value = null
  editorOpen.value = true
}
</script>

<template>
  <div class="mb-3">
    <h1 class="text-xl font-semibold tracking-tight">账户</h1>
    <p class="text-muted-foreground mt-1">管理个人资料、账户安全与编辑者账号。</p>
  </div>
  <p v-if="notice" class="text-brand mb-3 text-sm">{{ notice }}</p>
  <p v-if="error" class="text-destructive mb-3 text-sm">{{ error }}</p>
  <div class="flex max-w-[920px] flex-col gap-3.5">
    <section class="bg-card overflow-hidden rounded-[10px] border">
      <div class="border-b px-3.5 py-3 text-base font-semibold">我的账户</div>
      <div class="flex items-center justify-between border-b px-3.5 py-2.5">
        <span class="text-muted-foreground w-24 text-sm">用户名</span>
        <span class="font-medium">{{ auth.user?.username }}</span>
      </div>
      <div class="flex items-center justify-between border-b px-3.5 py-2.5">
        <span class="text-muted-foreground w-24 text-sm">显示名</span>
        <v-button variant="ghost" size="sm" @click="openProfile">
          {{ auth.user?.displayName }}
        </v-button>
      </div>
      <div class="flex items-center justify-between border-b px-3.5 py-2.5">
        <span class="text-muted-foreground w-24 text-sm">邮箱</span>
        <v-button variant="ghost" size="sm" @click="openProfile">
          {{ auth.user?.email || '未设置' }}
        </v-button>
      </div>
      <div class="flex items-center justify-between px-3.5 py-2.5">
        <span class="text-muted-foreground w-24 text-sm">密码</span>
        <v-button variant="ghost" size="sm" @click="passwordOpen = true"> 修改密码 </v-button>
      </div>
    </section>
    <section v-if="canList" class="bg-card overflow-hidden rounded-[10px] border">
      <div class="flex items-center justify-between border-b px-3.5 py-3">
        <h2 class="text-base font-semibold">编辑者</h2>
        <v-button v-if="auth.can('user:manage')" variant="primary" size="sm" @click="openEditor">
          开通编辑者
        </v-button>
      </div>
      <data-table :table="table" empty="还没有其他账号。" />
    </section>
  </div>

  <form-dialog
    :open="profileOpen"
    title="编辑资料"
    description="显示名会作为文章作者名。"
    @update:open="profileOpen = $event"
  >
    <label class="flex flex-col gap-1.5 text-sm font-medium"
      >显示名<v-input v-model="profile.displayName"
    /></label>
    <label class="flex flex-col gap-1.5 text-sm font-medium"
      >邮箱<v-input v-model="profile.email" type="email"
    /></label>
    <template #cancel><v-button variant="outline" type="button">取消</v-button></template>
    <template #submit
      ><v-button variant="primary" type="button" @click="saveProfile.mutate()"
        >保存</v-button
      ></template
    >
  </form-dialog>
  <form-dialog :open="passwordOpen" title="修改密码" @update:open="passwordOpen = $event">
    <label class="flex flex-col gap-1.5 text-sm font-medium"
      >当前密码<v-input v-model="password.currentPassword" type="password"
    /></label>
    <label class="flex flex-col gap-1.5 text-sm font-medium"
      >新密码<v-input v-model="password.newPassword" type="password"
    /></label>
    <template #cancel><v-button variant="outline" type="button">取消</v-button></template>
    <template #submit
      ><v-button variant="primary" type="button" @click="savePassword.mutate()"
        >更新密码</v-button
      ></template
    >
  </form-dialog>
  <user-form-dialog
    :open="editorOpen"
    :user="editing"
    :roles="rolesQuery.data.value?.roles ?? []"
    :preset-role-id="editorRoleId"
    title="开通编辑者"
    description="创建编辑账号。初始密码请另行告知对方。"
    @update:open="editorOpen = $event"
    @submit="saveUser.mutate"
  />
</template>

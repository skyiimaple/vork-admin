<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { VButton, VCheckbox, VInput } from 'vork-ui'
import type { RoleRecord, User } from '@/api/types'
import FormDialog from '@/components/form-dialog.vue'
import FormSelect from '@/components/form-select.vue'

const props = defineProps<{
  open: boolean
  user: User | null
  roles: RoleRecord[]
  presetRoleId?: number | null
  title?: string
  description?: string
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [
    value: {
      username: string
      displayName: string
      email: string
      password: string
      roleIds: number[]
      enabled: boolean
      role: 'ADMIN' | 'EDITOR'
    },
  ]
}>()

const form = reactive({
  username: '',
  email: '',
  password: '',
  roleIds: [] as number[],
  enabled: true,
})

watch(
  () => [props.open, props.user, props.presetRoleId] as const,
  () => {
    if (!props.open) return
    form.username = props.user?.username ?? ''
    form.email = props.user?.email ?? ''
    form.password = ''
    form.enabled = props.user?.enabled ?? true
    form.roleIds =
      props.user?.roles.map((role) => role.id) ?? (props.presetRoleId ? [props.presetRoleId] : [])
  },
)

const creating = computed(() => props.user == null)
const primaryRole = computed<'ADMIN' | 'EDITOR'>(() => {
  const selected = props.roles.filter((role) => form.roleIds.includes(role.id))
  return selected.some((role) => role.code === 'admin') ? 'ADMIN' : 'EDITOR'
})

function toggle(id: number) {
  form.roleIds = form.roleIds.includes(id)
    ? form.roleIds.filter((item) => item !== id)
    : [...form.roleIds, id]
}

function submit() {
  emit('submit', {
    username: form.username.trim(),
    displayName: props.user?.displayName || form.username.trim(),
    email: form.email.trim(),
    password: form.password,
    roleIds: form.roleIds,
    enabled: form.enabled,
    role: primaryRole.value,
  })
}
</script>

<template>
  <form-dialog
    :open="open"
    :title="title || (creating ? '新建用户' : '编辑用户')"
    :description="description || '创建账号并分配角色。创建后可再调整权限。'"
    @update:open="emit('update:open', $event)"
  >
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      用户名
      <v-input v-model="form.username" :disabled="!creating" placeholder="例如 editor2" />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      邮箱
      <v-input v-model="form.email" type="email" placeholder="name@example.com" />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      初始密码
      <v-input
        v-model="form.password"
        type="password"
        :placeholder="creating ? '至少 8 位' : '留空则不修改'"
      />
      <span class="text-muted-foreground font-normal">首次登录后建议修改</span>
    </label>
    <div class="flex flex-col gap-1.5 text-sm font-medium">
      角色
      <div class="flex flex-wrap gap-1">
        <span
          v-for="role in roles.filter((item) => form.roleIds.includes(item.id))"
          :key="role.id"
          class="bg-muted rounded px-1.5 py-0.5 text-[13px]"
        >
          {{ role.name }}
        </span>
        <span v-if="!form.roleIds.length" class="text-muted-foreground font-normal">选择角色…</span>
      </div>
      <div class="grid grid-cols-2 gap-2 font-normal">
        <v-checkbox
          v-for="role in roles"
          :key="role.id"
          :model-value="form.roleIds.includes(role.id)"
          :label="role.name"
          @update:model-value="toggle(role.id)"
        />
      </div>
    </div>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      状态
      <form-select
        v-model="form.enabled"
        :options="[
          { label: '启用', value: true },
          { label: '停用', value: false },
        ]"
      />
    </label>
    <template #cancel>
      <v-button variant="outline" type="button">取消</v-button>
    </template>
    <template #submit>
      <v-button variant="primary" type="button" @click="submit">{{
        creating ? '创建' : '保存'
      }}</v-button>
    </template>
  </form-dialog>
</template>

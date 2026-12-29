<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { ColumnDef } from '@tanstack/vue-table'
import { computed, h, reactive, ref } from 'vue'
import { VButton, VInput } from 'vork-ui'
import { api, errorMessage } from '@/api/client'
import type { MenuRecord } from '@/api/types'
import ConfirmationDialog from '@/components/confirmation-dialog.vue'
import DataTable from '@/components/data-table.vue'
import FormDialog from '@/components/form-dialog.vue'
import FormSelect from '@/components/form-select.vue'
import IconPicker from '@/components/icon-picker.vue'
import type { ListFeatures } from '@/components/list-features'
import ListFrame from '@/components/list-frame.vue'
import RowMenu from '@/components/row-menu.vue'
import StatusBadge from '@/components/status-badge.vue'
import { useClientTable } from '@/composables/use-client-table'
import { useConfirmation } from '@/composables/use-confirmation'

const { confirmation, requestConfirmation, resolveConfirmation } = useConfirmation()

const typeLabel: Record<MenuRecord['type'], string> = {
  DIRECTORY: '目录',
  MENU: '菜单',
  BUTTON: '按钮',
}

const queryClient = useQueryClient()
const error = ref('')
const open = ref(false)
const editing = ref<MenuRecord | null>(null)
const form = reactive({
  parentId: '' as string,
  title: '',
  type: 'MENU' as MenuRecord['type'],
  route: '',
  permissionCode: '',
  icon: '',
  sortOrder: 1,
  visible: true,
})

const menusQuery = useQuery({
  queryKey: ['menus'],
  queryFn: () => api<{ menus: MenuRecord[] }>('/api/v1/admin/menus'),
})
const rows = computed(() => menusQuery.data.value?.menus ?? [])
const directories = computed(() => rows.value.filter((item) => item.type === 'DIRECTORY'))

function reset(menu: MenuRecord | null) {
  editing.value = menu
  form.parentId = menu?.parentId == null ? '' : String(menu.parentId)
  form.title = menu?.title ?? ''
  form.type = menu?.type ?? 'MENU'
  form.route = menu?.route ?? ''
  form.permissionCode = menu?.permissionCode ?? ''
  form.icon = menu?.icon ?? ''
  form.sortOrder = menu?.sortOrder ?? 1
  form.visible = menu?.visible ?? true
  open.value = true
}

function bodyOf(source = form) {
  return {
    parentId: source.parentId === '' ? null : Number(source.parentId),
    title: source.title.trim(),
    type: source.type,
    route: source.route.trim(),
    permissionCode: source.permissionCode.trim(),
    icon: source.icon.trim(),
    sortOrder: Number(source.sortOrder),
    visible: source.visible,
  }
}

async function refresh() {
  await queryClient.invalidateQueries({ queryKey: ['menus'] })
  await queryClient.invalidateQueries({ queryKey: ['auth-menus'] })
}

const save = useMutation({
  mutationFn: () => {
    const body = JSON.stringify(bodyOf())
    if (editing.value)
      return api(`/api/v1/admin/menus/${editing.value.id}`, { method: 'PUT', body })
    return api('/api/v1/admin/menus', { method: 'POST', body })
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

async function move(menu: MenuRecord, direction: -1 | 1) {
  const siblings = rows.value
    .filter((item) => item.parentId === menu.parentId)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)
  const index = siblings.findIndex((item) => item.id === menu.id)
  const neighbor = siblings[index + direction]
  if (!neighbor) return
  error.value = ''
  try {
    await api(`/api/v1/admin/menus/${menu.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...menuPayload(menu), sortOrder: neighbor.sortOrder }),
    })
    await api(`/api/v1/admin/menus/${neighbor.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...menuPayload(neighbor), sortOrder: menu.sortOrder }),
    })
    await refresh()
  } catch (reason) {
    error.value = errorMessage(reason)
  }
}

function menuPayload(menu: MenuRecord) {
  return {
    parentId: menu.parentId,
    title: menu.title,
    type: menu.type,
    route: menu.route ?? '',
    permissionCode: menu.permissionCode ?? '',
    icon: menu.icon ?? '',
    sortOrder: menu.sortOrder,
    visible: menu.visible,
  }
}

const remove = useMutation({
  mutationFn: (id: number) => api(`/api/v1/admin/menus/${id}`, { method: 'DELETE' }),
  onSuccess: refresh,
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const columns: ColumnDef<ListFeatures, MenuRecord>[] = [
  {
    accessorKey: 'title',
    header: '标题',
    cell: ({ row }) =>
      h(
        'span',
        {
          class: row.original.depth === 0 ? 'font-medium' : '',
          style: { paddingLeft: `${row.original.depth * 16}px` },
        },
        row.original.title,
      ),
  },
  {
    accessorKey: 'route',
    header: '路由',
    cell: ({ row }) => h('span', { class: 'text-muted-foreground' }, row.original.route || '—'),
  },
  {
    id: 'type',
    header: '类型',
    accessorFn: (row) => typeLabel[row.type],
    cell: ({ row }) => h(StatusBadge, { label: typeLabel[row.original.type] }),
  },
  {
    accessorKey: 'permissionCode',
    header: '权限码',
    cell: ({ row }) =>
      h('span', { class: 'text-muted-foreground' }, row.original.permissionCode || '—'),
  },
  { accessorKey: 'sortOrder', header: '排序' },
  {
    id: 'visible',
    header: '显隐',
    accessorFn: (row) => (row.visible ? '显示' : '隐藏'),
    cell: ({ row }) => (row.original.visible ? '显示' : '隐藏'),
  },
  {
    id: 'actions',
    header: '',
    cell: ({ row }) =>
      h(RowMenu, {
        actions: [
          { label: '编辑', onSelect: () => reset(row.original) },
          { label: '上移', onSelect: () => void move(row.original, -1) },
          { label: '下移', onSelect: () => void move(row.original, 1) },
          {
            label: '删除',
            danger: true,
            onSelect: async () => {
              if (
                !(await requestConfirmation(
                  `删除菜单「${row.original.title}」？子菜单会一并删除。`,
                ))
              )
                return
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
  <p v-if="error || menusQuery.isError.value" class="text-destructive mb-3 text-sm">
    {{ error || errorMessage(menusQuery.error.value) }}
  </p>
  <list-frame
    title="菜单"
    description="配置侧栏与路由菜单树。拖拽排序可用行内上移 / 下移代替。"
    fill-height
    @reset="resetFilters"
    @query="table.setPageIndex(0)"
  >
    <template #actions>
      <v-button variant="primary" size="sm" @click="reset(null)">+ 新建菜单</v-button>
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
    :title="editing ? '编辑菜单' : '新建菜单'"
    description="目录 / 菜单 / 按钮三类；按钮通常挂在页面操作上。"
    @update:open="open = $event"
  >
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      上级
      <form-select
        v-model="form.parentId"
        :options="[
          { label: '（顶级）', value: '' },
          ...directories
            .filter((entry) => entry.id !== editing?.id)
            .map((item) => ({ label: item.title, value: String(item.id) })),
        ]"
      />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium"
      >标题<v-input v-model="form.title"
    /></label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      类型
      <form-select
        v-model="form.type"
        :options="[
          { label: '菜单', value: 'MENU' },
          { label: '目录', value: 'DIRECTORY' },
          { label: '按钮', value: 'BUTTON' },
        ]"
      />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium"
      >路由<v-input v-model="form.route" placeholder="/audit-logs"
    /></label>
    <label class="flex flex-col gap-1.5 text-sm font-medium"
      >权限码<v-input v-model="form.permissionCode" placeholder="audit:list"
    /></label>
    <div class="flex flex-col gap-1.5 text-sm font-medium">
      <span>图标</span>
      <icon-picker v-model="form.icon" mode="icon" clearable placeholder="选择菜单图标" />
    </div>
    <label class="flex flex-col gap-1.5 text-sm font-medium"
      >排序<v-input
        :model-value="form.sortOrder"
        type="number"
        @update:model-value="form.sortOrder = Number($event) || 0"
    /></label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      显隐
      <form-select
        v-model="form.visible"
        :options="[
          { label: '显示', value: true },
          { label: '隐藏', value: false },
        ]"
      />
    </label>
    <template #cancel><v-button variant="outline" type="button">取消</v-button></template>
    <template #submit
      ><v-button variant="primary" type="button" @click="save.mutate()">{{
        editing ? '保存' : '创建'
      }}</v-button></template
    >
  </form-dialog>
  <confirmation-dialog :state="confirmation" @resolve="resolveConfirmation" />
</template>

<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { ColumnDef } from '@tanstack/vue-table'
import { computed, h, reactive, ref } from 'vue'
import { VBadge, VButton, VInput, VSwitch, VTextarea, useToast } from 'vork-ui'
import { createAdminWork, deleteAdminWork, listAdminWorks, updateAdminWork } from '@/api/blog-cms'
import { errorMessage } from '@/api/client'
import type { BlogWorkRecord } from '@/api/types'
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

const toast = useToast()
const queryClient = useQueryClient()
const { confirmation, requestConfirmation, resolveConfirmation } = useConfirmation()

const error = ref('')
const dialogOpen = ref(false)
const editingId = ref<number | null>(null)

const form = reactive({
  code: '',
  category: '',
  badge: '',
  title: '',
  summary: '',
  metricsText: '',
  bulletsText: '',
  proof: '',
  stackText: '',
  linkUrl: '',
  linkType: 'external' as 'external' | 'internal',
  sortOrder: 0,
  visible: true,
})

const worksQuery = useQuery({
  queryKey: ['blog-works'],
  queryFn: listAdminWorks,
})

const rows = computed(() => worksQuery.data.value ?? [])

function openCreate() {
  editingId.value = null
  Object.assign(form, {
    code: '',
    category: '组件库',
    badge: '',
    title: '',
    summary: '',
    metricsText: '',
    bulletsText: '',
    proof: '',
    stackText: '',
    linkUrl: '',
    linkType: 'external',
    sortOrder: (rows.value.length + 1) * 10,
    visible: true,
  })
  error.value = ''
  dialogOpen.value = true
}

function openEdit(item: BlogWorkRecord) {
  editingId.value = item.id
  Object.assign(form, {
    code: item.code,
    category: item.category,
    badge: item.badge,
    title: item.title,
    summary: item.summary,
    metricsText: item.metrics.join('\n'),
    bulletsText: item.bullets.join('\n'),
    proof: item.proof,
    stackText: item.stack.join(', '),
    linkUrl: item.linkUrl,
    linkType: item.linkType,
    sortOrder: item.sortOrder,
    visible: item.visible,
  })
  error.value = ''
  dialogOpen.value = true
}

function buildPayload() {
  return {
    code: form.code.trim(),
    category: form.category.trim(),
    badge: form.badge.trim(),
    title: form.title.trim(),
    summary: form.summary.trim(),
    metrics: form.metricsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean),
    bullets: form.bulletsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean),
    proof: form.proof.trim(),
    stack: form.stackText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    linkUrl: form.linkUrl.trim(),
    linkType: form.linkType,
    sortOrder: Number(form.sortOrder) || 0,
    visible: form.visible,
  }
}

const saveWork = useMutation({
  mutationFn: async () => {
    const payload = buildPayload()
    if (editingId.value != null) return updateAdminWork(editingId.value, payload)
    return createAdminWork(payload)
  },
  onSuccess: async () => {
    dialogOpen.value = false
    await queryClient.invalidateQueries({ queryKey: ['blog-works'] })
    toast.success(editingId.value != null ? '作品已更新' : '作品已创建')
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const toggleVisible = useMutation({
  mutationFn: (item: BlogWorkRecord) =>
    updateAdminWork(item.id, {
      code: item.code,
      category: item.category,
      badge: item.badge,
      title: item.title,
      summary: item.summary,
      metrics: item.metrics,
      bullets: item.bullets,
      proof: item.proof,
      stack: item.stack,
      linkUrl: item.linkUrl,
      linkType: item.linkType,
      sortOrder: item.sortOrder,
      visible: !item.visible,
    }),
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['blog-works'] })
    toast.success('展示状态已更新')
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const removeWork = useMutation({
  mutationFn: (id: number) => deleteAdminWork(id),
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['blog-works'] })
    toast.success('作品已删除')
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const columns: ColumnDef<ListFeatures, BlogWorkRecord>[] = [
  {
    accessorKey: 'title',
    header: '作品',
    cell: ({ row }) =>
      h('div', [
        h('div', { class: 'flex items-center gap-2 font-medium' }, [
          h('span', row.original.title),
          row.original.badge ? h(VBadge, { tone: 'default' }, () => row.original.badge) : null,
        ]),
        h('div', { class: 'text-muted-foreground mt-0.5 text-xs' }, row.original.code),
      ]),
  },
  { accessorKey: 'category', header: '分类' },
  {
    accessorKey: 'linkUrl',
    header: '链接',
    cell: ({ row }) =>
      row.original.linkUrl
        ? h(
            'a',
            {
              href: row.original.linkUrl,
              target: row.original.linkType === 'external' ? '_blank' : undefined,
              rel: 'noreferrer',
              class: 'text-xs underline-offset-2 hover:underline',
            },
            row.original.linkUrl,
          )
        : h('span', { class: 'text-muted-foreground text-xs' }, '—'),
  },
  {
    accessorKey: 'sortOrder',
    header: '排序',
    cell: ({ row }) => h('span', { class: 'tabular-nums' }, String(row.original.sortOrder)),
  },
  {
    accessorKey: 'visible',
    header: '状态',
    cell: ({ row }) =>
      h(StatusBadge, {
        label: row.original.visible ? '展示中' : '已隐藏',
        active: row.original.visible,
      }),
  },
  {
    id: 'actions',
    header: '',
    cell: ({ row }) =>
      h(RowMenu, {
        actions: [
          { label: '编辑', onSelect: () => openEdit(row.original) },
          {
            label: row.original.visible ? '隐藏' : '展示',
            onSelect: () => toggleVisible.mutate(row.original),
          },
          {
            label: '删除',
            danger: true,
            onSelect: async () => {
              if (!(await requestConfirmation(`删除作品「${row.original.title}」？`))) return
              removeWork.mutate(row.original.id)
            },
          },
        ],
      }),
  },
]

const { table } = useClientTable(rows, columns)
</script>

<template>
  <p v-if="worksQuery.isError.value || error" class="text-destructive mb-3 text-sm">
    {{ error || errorMessage(worksQuery.error.value) }}
  </p>
  <list-frame
    title="作品管理"
    description="配置博客首页与 /works 页面展示的代表工程作品。"
    fill-height
    @query="worksQuery.refetch()"
  >
    <template #actions>
      <v-button variant="primary" size="sm" @click="openCreate">+ 新增作品</v-button>
    </template>
    <data-table
      :table="table"
      column-settings
      storage-key="vork-admin:table:blog-works"
      actions-width="196px"
    >
      <template #empty>
        <div class="py-8 text-sm">
          {{ worksQuery.isPending.value ? '正在加载作品…' : '还没有配置任何作品。' }}
        </div>
      </template>
    </data-table>
  </list-frame>

  <form-dialog
    :open="dialogOpen"
    :title="editingId != null ? '编辑作品' : '新增作品'"
    wide
    @update:open="dialogOpen = $event"
  >
    <div class="grid gap-3 sm:grid-cols-2">
      <label class="flex flex-col gap-1.5 text-sm font-medium">
        唯一标识（code）
        <v-input v-model="form.code" placeholder="如 vork-ui" />
      </label>
      <label class="flex flex-col gap-1.5 text-sm font-medium">
        分类
        <v-input v-model="form.category" placeholder="如 组件库 / AI Agent" />
      </label>
      <label class="flex flex-col gap-1.5 text-sm font-medium">
        标题
        <v-input v-model="form.title" placeholder="作品标题" />
      </label>
      <label class="flex flex-col gap-1.5 text-sm font-medium">
        角标
        <v-input v-model="form.badge" placeholder="如 npm · 零第三方 UI 依赖" />
      </label>
      <label class="flex flex-col gap-1.5 text-sm font-medium">
        跳转链接
        <v-input v-model="form.linkUrl" placeholder="https://... 或 /posts/..." />
      </label>
      <label class="flex flex-col gap-1.5 text-sm font-medium">
        链接类型
        <form-select
          v-model="form.linkType"
          :options="[
            { label: '外部链接', value: 'external' },
            { label: '站内路由', value: 'internal' },
          ]"
        />
      </label>
    </div>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      简介
      <v-textarea v-model="form.summary" :rows="3" placeholder="作品简介" />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      指标标签（每行一条）
      <v-textarea v-model="form.metricsText" :rows="3" placeholder="30+ 业务/基础组件" />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      核心要点（每行一条）
      <v-textarea v-model="form.bulletsText" :rows="3" />
    </label>
    <div class="grid gap-3 sm:grid-cols-2">
      <label class="flex flex-col gap-1.5 text-sm font-medium">
        技术栈（逗号分隔）
        <v-input v-model="form.stackText" placeholder="Vue 3, TypeScript" />
      </label>
      <label class="flex flex-col gap-1.5 text-sm font-medium">
        排序值（越小越靠前）
        <v-input v-model="form.sortOrder" type="number" />
      </label>
    </div>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      佐证文案
      <v-input v-model="form.proof" placeholder="可选" />
    </label>
    <label class="flex items-center justify-between gap-3 text-sm font-medium">
      公开展示
      <v-switch v-model="form.visible" label="在博客首页和作品页显示" />
    </label>
    <template #cancel>
      <v-button variant="outline" type="button">取消</v-button>
    </template>
    <template #submit>
      <v-button
        variant="primary"
        type="button"
        :loading="saveWork.isPending.value"
        @click="saveWork.mutate()"
      >
        保存
      </v-button>
    </template>
  </form-dialog>

  <confirmation-dialog :state="confirmation" @resolve="resolveConfirmation" />
</template>

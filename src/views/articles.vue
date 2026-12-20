<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { ColumnDef } from '@tanstack/vue-table'
import { computed, h, ref } from 'vue'
import { useRouter } from 'vue-router'
import { VButton, VCheckbox, VInput } from 'vork-ui'
import { api, errorMessage } from '@/api/client'
import type { Post, PostInput } from '@/api/types'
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
import { useAuthStore } from '@/stores/auth-store'
import { formatShanghai } from '@/utils/time'

const { confirmation, requestConfirmation, resolveConfirmation } = useConfirmation()

const auth = useAuthStore()
const router = useRouter()
const queryClient = useQueryClient()
const error = ref('')
const creating = ref(false)
const draftTitle = ref('')
const draftStatus = ref<Post['status']>('DRAFT')
const dense = ref(false)
const status = ref<'ALL' | Post['status']>('ALL')

const postsQuery = useQuery({
  queryKey: ['posts'],
  queryFn: () => api<{ posts: Post[] }>('/api/v1/admin/posts'),
})
const rows = computed(() => postsQuery.data.value?.posts ?? [])

function toInput(post: Post, next: Post['status']): PostInput {
  return {
    slug: post.slug,
    title: post.title,
    summary: post.summary,
    bodyMarkdown: post.bodyMarkdown,
    category: post.category,
    tags: post.tags,
    status: next,
    publishedAt: next === 'PUBLISHED' ? post.publishedAt : null,
  }
}

const saveStatus = useMutation({
  mutationFn: (input: { id: number; body: PostInput }) =>
    api<Post>(`/api/v1/admin/posts/${input.id}`, {
      method: 'PUT',
      body: JSON.stringify(input.body),
    }),
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['posts'] })
  },
})

const removePost = useMutation({
  mutationFn: (id: number) => api(`/api/v1/admin/posts/${id}`, { method: 'DELETE' }),
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['posts'] })
  },
})

const columns: ColumnDef<ListFeatures, Post>[] = [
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
    accessorKey: 'title',
    header: '标题',
    cell: ({ row }) =>
      h('div', [
        h('div', { class: 'font-medium' }, row.original.title),
        row.original.summary
          ? h('div', { class: 'text-muted-foreground mt-0.5 text-sm' }, row.original.summary)
          : null,
      ]),
  },
  {
    accessorKey: 'status',
    header: '状态',
    filterFn: (row, columnId, value) => value === 'ALL' || row.getValue(columnId) === value,
    cell: ({ row }) =>
      h(StatusBadge, {
        label: row.original.status === 'PUBLISHED' ? '已发布' : '草稿',
        active: row.original.status === 'PUBLISHED',
      }),
  },
  {
    accessorKey: 'updatedAt',
    header: '更新时间',
    cell: ({ row }) =>
      h('span', { class: 'text-muted-foreground' }, formatShanghai(row.original.updatedAt)),
  },
  {
    id: 'actions',
    header: '',
    cell: ({ row }) =>
      h(RowMenu, {
        actions: [
          { label: '编辑', onSelect: () => void router.push(`/articles/${row.original.id}/edit`) },
          {
            label: row.original.status === 'PUBLISHED' ? '撤回草稿' : '发布',
            onSelect: () =>
              void saveStatus
                .mutateAsync({
                  id: row.original.id,
                  body: toInput(
                    row.original,
                    row.original.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED',
                  ),
                })
                .catch((reason) => {
                  error.value = errorMessage(reason)
                }),
          },
          {
            label: '删除',
            danger: true,
            onSelect: async () => {
              if (!(await requestConfirmation(`删除「${row.original.title}」？`))) return
              void removePost.mutateAsync(row.original.id).catch((reason) => {
                error.value = errorMessage(reason)
              })
            },
          },
        ],
      }),
  },
]

const { table, globalFilter } = useClientTable(rows, columns)

function resetFilters() {
  globalFilter.value = ''
  applyStatus('ALL')
  table.setPageIndex(0)
}

function applyStatus(value: 'ALL' | Post['status']) {
  status.value = value
  table.setColumnFilters(value === 'ALL' ? [] : [{ id: 'status', value }])
}

function openCreate() {
  draftTitle.value = ''
  draftStatus.value = 'DRAFT'
  creating.value = true
}

function enterEditor() {
  creating.value = false
  void router.push({
    path: '/articles/new',
    query: { title: draftTitle.value.trim() || '未命名文章', status: draftStatus.value },
  })
}

function exportCsv() {
  const selected = table.getFilteredRowModel().rows.map((row) => row.original)
  const header = ['标题', '摘要', '状态', '更新时间']
  const lines = selected.map((post) =>
    [
      post.title,
      post.summary,
      post.status === 'PUBLISHED' ? '已发布' : '草稿',
      formatShanghai(post.updatedAt),
    ]
      .map((cell) => `"${cell.replaceAll('"', '""')}"`)
      .join(','),
  )
  const blob = new Blob([`\uFEFF${[header.join(','), ...lines].join('\n')}`], {
    type: 'text/csv;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'articles.csv'
  link.click()
  URL.revokeObjectURL(url)
}

async function removeSelected() {
  const ids = table.getSelectedRowModel().rows.map((row) => row.original.id)
  if (!ids.length || !(await requestConfirmation(`删除选中的 ${ids.length} 篇文章？`))) return
  error.value = ''
  try {
    for (const id of ids) await removePost.mutateAsync(id)
    table.resetRowSelection()
  } catch (reason) {
    error.value = errorMessage(reason)
  }
}
</script>

<template>
  <p v-if="postsQuery.isError.value || error" class="text-destructive mb-3 text-sm">
    {{ error || errorMessage(postsQuery.error.value) }}
  </p>
  <list-frame
    title="文章"
    description="管理草稿与已发布内容。"
    fill-height
    :class="dense ? 'text-xs' : ''"
    @reset="resetFilters"
    @query="table.setPageIndex(0)"
  >
    <template #actions>
      <v-button
        v-if="table.getSelectedRowModel().rows.length"
        variant="outline"
        size="sm"
        @click="removeSelected"
        >删除所选</v-button
      >
      <v-button variant="outline" size="sm" @click="exportCsv">导出</v-button>
      <v-button variant="primary" size="sm" @click="openCreate">+ 新建文章</v-button>
    </template>
    <template #filters>
      <v-input
        v-model="globalFilter"
        size="sm"
        class="w-full"
        placeholder="筛选标题…"
        aria-label="关键词"
        clearable
      />
      <form-select
        size="sm"
        class="w-full"
        :model-value="status"
        aria-label="文章状态"
        :options="[
          { label: '全部', value: 'ALL' },
          { label: '草稿', value: 'DRAFT' },
          { label: '已发布', value: 'PUBLISHED' },
        ]"
        @update:model-value="applyStatus"
      />
    </template>
    <template #view>
      <v-button variant="outline" size="sm" @click="dense = !dense">视图</v-button>
    </template>
    <data-table :table="table">
      <template #empty>
        <div class="py-8">
          <p v-if="postsQuery.isPending.value" class="text-muted-foreground" role="status">
            正在加载文章…
          </p>
          <div v-else-if="postsQuery.isError.value" role="alert">
            <p>文章加载失败</p>
            <v-button class="mt-4" variant="outline" size="sm" @click="postsQuery.refetch()"
              >重新加载</v-button
            >
          </div>
          <template v-else-if="!postsQuery.data.value?.posts.length"
            ><h2 class="text-base font-semibold">还没有文章</h2>
            <p class="text-muted-foreground mt-2 text-sm">创建第一篇草稿，开始写作。</p>
            <v-button
              v-if="auth.can('article:write')"
              variant="primary"
              class="mt-5"
              size="sm"
              @click="openCreate"
              >新建文章</v-button
            ></template
          >
          <template v-else
            ><p>没有匹配的文章</p>
            <p class="text-muted-foreground mt-2 text-sm">
              试试其他关键词，或调整状态筛选。
            </p></template
          >
        </div>
      </template>
    </data-table>
  </list-frame>
  <form-dialog
    :open="creating"
    title="新建文章"
    description="先填标题，进入编辑器后可写 Markdown 并存草稿或发布。"
    @update:open="creating = $event"
  >
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      标题
      <v-input v-model="draftTitle" placeholder="无标题" />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      初始状态
      <form-select
        v-model="draftStatus"
        :options="[
          { label: '草稿', value: 'DRAFT' },
          { label: '直接发布', value: 'PUBLISHED' },
        ]"
      />
    </label>
    <template #cancel>
      <v-button variant="outline" type="button">取消</v-button>
    </template>
    <template #submit>
      <v-button variant="primary" type="button" @click="enterEditor">进入编辑器</v-button>
    </template>
  </form-dialog>
  <confirmation-dialog :state="confirmation" @resolve="resolveConfirmation" />
</template>

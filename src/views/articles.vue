<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { ColumnDef } from '@tanstack/vue-table'
import { computed, h, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { VBadge, VButton, VCheckbox, VInput, VTextClamp } from 'vork-ui'
import {
  deleteAdminPost,
  getAdminPost,
  listAdminPosts,
  loadManagedCategories,
  patchAdminPostMeta,
  postToInput,
  updateAdminPost,
} from '@/api/blog'
import { errorMessage } from '@/api/client'
import type { PostContentType, PostSource, PostStatus, PostSummary } from '@/api/types'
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
import { CONTENT_TYPE_LABELS, SOURCE_LABELS, contentTypeLabel, sourceLabel } from '@/utils/blog'
import { formatShanghai } from '@/utils/time'

const { confirmation, requestConfirmation, resolveConfirmation } = useConfirmation()

const auth = useAuthStore()
const router = useRouter()
const queryClient = useQueryClient()
const error = ref('')
const creating = ref(false)
const draftTitle = ref('')
const draftStatus = ref<PostStatus>('DRAFT')
const dense = ref(false)
const pageIndex = ref(1)
const pageSize = 20
const keyword = ref('')
const status = ref<'ALL' | PostStatus>('ALL')
const category = ref('ALL')
const contentType = ref<'ALL' | PostContentType>('ALL')
const source = ref<'ALL' | PostSource>('ALL')
const featured = ref<'ALL' | 'true' | 'false'>('ALL')

const filters = computed(() => ({
  pageIndex: pageIndex.value,
  pageSize,
  q: keyword.value.trim() || undefined,
  status: status.value === 'ALL' ? undefined : status.value,
  category: category.value === 'ALL' ? undefined : category.value,
  contentType: contentType.value === 'ALL' ? undefined : contentType.value,
  source: source.value === 'ALL' ? undefined : source.value,
  featured: featured.value === 'ALL' ? undefined : featured.value === 'true',
}))

const postsQuery = useQuery({
  queryKey: computed(() => ['posts', filters.value]),
  queryFn: () => listAdminPosts(filters.value),
})
const categoriesQuery = useQuery({
  queryKey: ['categories', 'managed'],
  queryFn: loadManagedCategories,
})
const rows = computed(() => postsQuery.data.value?.list ?? [])
const total = computed(() => postsQuery.data.value?.total ?? 0)
const hasFilters = computed(
  () =>
    Boolean(keyword.value.trim()) ||
    status.value !== 'ALL' ||
    category.value !== 'ALL' ||
    contentType.value !== 'ALL' ||
    source.value !== 'ALL' ||
    featured.value !== 'ALL',
)

const saveStatus = useMutation({
  mutationFn: async (input: { id: number; status: PostStatus }) => {
    const post = await getAdminPost(input.id)
    return updateAdminPost(input.id, postToInput(post, input.status))
  },
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['posts'] })
  },
})

const removePost = useMutation({
  mutationFn: (id: number) => deleteAdminPost(id),
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['posts'] })
  },
})

const switchType = useMutation({
  mutationFn: (input: { id: number; contentType: PostContentType }) =>
    patchAdminPostMeta(input.id, { contentType: input.contentType }),
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['posts'] })
  },
})

const columns: ColumnDef<ListFeatures, PostSummary>[] = [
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
    meta: { minWidth: '280px', wrap: true },
    cell: ({ row }) =>
      h('div', { class: 'flex flex-wrap items-center gap-1.5' }, [
        h(
          'span',
          { class: 'font-medium line-clamp-2', title: row.original.title },
          row.original.title,
        ),
        row.original.featured ? h(VBadge, { tone: 'warning' }, () => '精选') : null,
      ]),
  },
  {
    accessorKey: 'summary',
    header: '摘要',
    meta: { minWidth: '300px', wrap: true },
    cell: ({ row }) =>
      row.original.summary
        ? h(
            'div',
            { class: 'text-muted-foreground text-sm' },
            h(VTextClamp, {
              text: row.original.summary,
              lines: 2,
              mode: 'popover',
            }),
          )
        : h('span', { class: 'text-muted-foreground' }, '—'),
  },
  {
    accessorKey: 'contentType',
    header: '类型',
    meta: { width: '104px' },
    cell: ({ row }) => contentTypeLabel(row.original.contentType),
  },
  {
    accessorKey: 'source',
    header: '来源',
    cell: ({ row }) =>
      h(StatusBadge, {
        label: sourceLabel(row.original.source),
        active: row.original.source === 'AI',
      }),
  },
  {
    accessorKey: 'category',
    header: '分类',
    cell: ({ row }) => h('span', { class: 'text-muted-foreground' }, row.original.category || '—'),
  },
  {
    accessorKey: 'status',
    header: '状态',
    cell: ({ row }) =>
      h(StatusBadge, {
        label: row.original.status === 'PUBLISHED' ? '已发布' : '草稿',
        active: row.original.status === 'PUBLISHED',
      }),
  },
  {
    id: 'engagement',
    header: '互动',
    cell: ({ row }) =>
      h(
        'span',
        { class: 'text-muted-foreground text-xs tabular-nums whitespace-nowrap' },
        `阅 ${row.original.viewCount ?? 0} · 赞 ${row.original.likeCount ?? 0} · 评 ${row.original.commentCount ?? 0}`,
      ),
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
                  status: row.original.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED',
                })
                .catch((reason) => {
                  error.value = errorMessage(reason)
                }),
          },
          {
            label: row.original.contentType === 'WEEKLY_DIGEST' ? '设为深度文章' : '设为每周汇总',
            onSelect: () =>
              void switchType
                .mutateAsync({
                  id: row.original.id,
                  contentType:
                    row.original.contentType === 'WEEKLY_DIGEST' ? 'DEEP_DIVE' : 'WEEKLY_DIGEST',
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

const { table } = useClientTable(rows, columns)
table.setPageSize(100)

watch([keyword, status, category, contentType, source, featured], () => {
  pageIndex.value = 1
  table.resetRowSelection()
})

function resetFilters() {
  keyword.value = ''
  status.value = 'ALL'
  category.value = 'ALL'
  contentType.value = 'ALL'
  source.value = 'ALL'
  featured.value = 'ALL'
  pageIndex.value = 1
  table.resetRowSelection()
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
  const selected = table.getSelectedRowModel().rows.map((row) => row.original)
  const sourceRows = selected.length ? selected : rows.value
  const header = ['标题', '摘要', '类型', '来源', '分类', '精选', '状态', '更新时间']
  const lines = sourceRows.map((post) =>
    [
      post.title,
      post.summary,
      CONTENT_TYPE_LABELS[post.contentType],
      SOURCE_LABELS[post.source],
      post.category,
      post.featured ? '是' : '否',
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

const categoryOptions = computed(() => [
  { label: '全部分类', value: 'ALL' },
  ...(categoriesQuery.data.value ?? []).map((item) => ({
    label: item.enabled ? item.name : `${item.name}（停用）`,
    value: item.name,
  })),
])
</script>

<template>
  <p v-if="postsQuery.isError.value || error" class="text-destructive mb-3 text-sm">
    {{ error || errorMessage(postsQuery.error.value) }}
  </p>
  <list-frame
    title="文章"
    description="按服务端分页管理深度文章与每周汇总。"
    fill-height
    @reset="resetFilters"
    @query="postsQuery.refetch()"
  >
    <template #actions>
      <v-button
        v-if="table.getSelectedRowModel().rows.length"
        variant="outline"
        size="sm"
        @click="removeSelected"
        >删除所选</v-button
      >
      <v-button variant="outline" size="sm" @click="exportCsv">导出本页</v-button>
      <v-button
        v-if="auth.can('article:write') || auth.can('article:publish')"
        variant="primary"
        size="sm"
        @click="openCreate"
        >+ 新建文章</v-button
      >
    </template>
    <template #filters>
      <v-input
        v-model="keyword"
        size="sm"
        class="w-full"
        placeholder="搜索标题、摘要或标识…"
        aria-label="关键词"
        clearable
      />
      <form-select
        v-model="status"
        size="sm"
        class="w-full"
        aria-label="文章状态"
        :options="[
          { label: '全部状态', value: 'ALL' },
          { label: '草稿', value: 'DRAFT' },
          { label: '已发布', value: 'PUBLISHED' },
        ]"
      />
      <form-select
        v-model="contentType"
        size="sm"
        class="w-full"
        aria-label="内容类型"
        :options="[
          { label: '全部类型', value: 'ALL' },
          { label: '深度文章', value: 'DEEP_DIVE' },
          { label: '每周汇总', value: 'WEEKLY_DIGEST' },
        ]"
      />
    </template>
    <template #moreFilters>
      <label class="list-filter-field">
        分类
        <form-select v-model="category" aria-label="文章分类" :options="categoryOptions" />
      </label>
      <label class="list-filter-field">
        来源
        <form-select
          v-model="source"
          aria-label="文章来源"
          :options="[
            { label: '全部来源', value: 'ALL' },
            { label: '人工', value: 'MANUAL' },
            { label: 'AI', value: 'AI' },
          ]"
        />
      </label>
      <label class="list-filter-field">
        精选
        <form-select
          v-model="featured"
          aria-label="是否精选"
          :options="[
            { label: '全部', value: 'ALL' },
            { label: '仅精选', value: 'true' },
            { label: '非精选', value: 'false' },
          ]"
        />
      </label>
    </template>
    <template #view>
      <v-button variant="outline" size="sm" @click="dense = !dense">视图</v-button>
    </template>
    <data-table
      :table="table"
      :density="dense ? 'compact' : 'default'"
      :remote="{ pageIndex, pageSize, total }"
      column-settings
      storage-key="vork-admin:table:articles"
      actions-width="220px"
      @page-change="pageIndex = $event"
    >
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
          <template v-else-if="!total && !hasFilters"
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
              试试其他关键词，或调整状态、类型、来源筛选。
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

<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { ColumnDef } from '@tanstack/vue-table'
import { computed, h, nextTick, onUnmounted, reactive, ref, watch } from 'vue'
import { VButton, VInput, VSwitch, VTextarea, useToast } from 'vork-ui'
import {
  createAdminBookmark,
  deleteAdminBookmark,
  listAdminBookmarks,
  updateAdminBookmark,
} from '@/api/blog-cms'
import { errorMessage } from '@/api/client'
import type { Page } from '@/api/response'
import type { BlogBookmarkRecord } from '@/api/types'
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
const pageIndex = ref(1)
const pageSize = 20
const keyword = ref('')
const category = ref('ALL')
const dialogOpen = ref(false)
const editingId = ref<number | null>(null)

const BOOKMARK_CATEGORY_OPTIONS = [
  { label: 'GitHub', value: 'github' },
  { label: 'Hugging Face', value: 'huggingface' },
  { label: 'Skill', value: 'skill' },
]

const BOOKMARK_CATEGORY_LABELS: Record<string, string> = {
  github: 'GitHub',
  huggingface: 'Hugging Face',
  skill: 'Skill',
}

const form = reactive({
  name: '',
  description: '',
  url: '',
  category: 'github',
  added: new Date().toISOString().slice(0, 10),
  sortOrder: 0,
  visible: true,
})

type BookmarkFilters = {
  pageIndex: number
  pageSize: number
  category?: string
  q?: string
}

const filters = computed((): BookmarkFilters => ({
  pageIndex: pageIndex.value,
  pageSize,
  category: category.value === 'ALL' ? undefined : category.value,
  q: keyword.value.trim() || undefined,
}))

function keepPagedBookmarks(
  previousData: Page<BlogBookmarkRecord> | undefined,
  previousQuery: { queryKey: readonly unknown[] } | undefined,
) {
  const previousFilters = previousQuery?.queryKey[1] as BookmarkFilters | undefined
  if (!previousData || !previousFilters) return undefined
  if (
    previousFilters.category !== filters.value.category ||
    previousFilters.q !== filters.value.q
  ) {
    return undefined
  }
  return previousData
}

const bookmarksQuery = useQuery({
  queryKey: computed(() => ['blog-bookmarks', filters.value]),
  queryFn: () => listAdminBookmarks(filters.value),
  placeholderData: keepPagedBookmarks,
})

const rows = computed(() => bookmarksQuery.data.value?.list ?? [])
const total = computed(() => bookmarksQuery.data.value?.total ?? 0)
const pageFetching = computed(() => bookmarksQuery.isPlaceholderData.value)
const pageEnter = ref(false)
let pageEnterTimer = 0

watch(
  () => bookmarksQuery.dataUpdatedAt.value,
  async (updatedAt, previousUpdatedAt) => {
    if (!previousUpdatedAt || !updatedAt) return
    pageEnter.value = false
    await nextTick()
    pageEnter.value = true
    window.clearTimeout(pageEnterTimer)
    pageEnterTimer = window.setTimeout(() => {
      pageEnter.value = false
    }, 180)
  },
)

onUnmounted(() => {
  window.clearTimeout(pageEnterTimer)
})

function openCreate() {
  editingId.value = null
  Object.assign(form, {
    name: '',
    description: '',
    url: '',
    category: 'github',
    added: new Date().toISOString().slice(0, 10),
    sortOrder: (total.value + 1) * 10,
    visible: true,
  })
  error.value = ''
  dialogOpen.value = true
}

function openEdit(item: BlogBookmarkRecord) {
  editingId.value = item.id
  Object.assign(form, {
    name: item.name,
    description: item.description,
    url: item.url,
    category: item.category,
    added: item.added,
    sortOrder: item.sortOrder,
    visible: item.visible,
  })
  error.value = ''
  dialogOpen.value = true
}

const saveBookmark = useMutation({
  mutationFn: async () => {
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      url: form.url.trim(),
      category: form.category.trim(),
      added: form.added.trim(),
      sortOrder: Number(form.sortOrder) || 0,
      visible: form.visible,
    }
    if (editingId.value != null) return updateAdminBookmark(editingId.value, payload)
    return createAdminBookmark(payload)
  },
  onSuccess: async () => {
    dialogOpen.value = false
    await queryClient.invalidateQueries({ queryKey: ['blog-bookmarks'] })
    toast.success(editingId.value != null ? '书签已更新' : '书签已添加')
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const toggleVisible = useMutation({
  mutationFn: (item: BlogBookmarkRecord) =>
    updateAdminBookmark(item.id, {
      name: item.name,
      description: item.description,
      url: item.url,
      category: item.category,
      added: item.added,
      sortOrder: item.sortOrder,
      visible: !item.visible,
    }),
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['blog-bookmarks'] })
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const removeBookmark = useMutation({
  mutationFn: (id: number) => deleteAdminBookmark(id),
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['blog-bookmarks'] })
    toast.success('书签已删除')
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const columns: ColumnDef<ListFeatures, BlogBookmarkRecord>[] = [
  {
    accessorKey: 'name',
    header: '项目',
    cell: ({ row }) =>
      h('div', [
        h('div', { class: 'font-medium' }, row.original.name),
        h('div', { class: 'text-muted-foreground mt-0.5 text-xs' }, row.original.description),
      ]),
  },
  {
    accessorKey: 'category',
    header: '分类',
    cell: ({ row }) => BOOKMARK_CATEGORY_LABELS[row.original.category] ?? row.original.category,
  },
  {
    accessorKey: 'url',
    header: '仓库地址',
    cell: ({ row }) =>
      h(
        'a',
        {
          href: row.original.url,
          target: '_blank',
          rel: 'noreferrer',
          class: 'text-xs underline-offset-2 hover:underline',
        },
        row.original.url,
      ),
  },
  { accessorKey: 'added', header: '收录日期' },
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
              if (!(await requestConfirmation(`删除书签「${row.original.name}」？`))) return
              removeBookmark.mutate(row.original.id)
            },
          },
        ],
      }),
  },
]

const { table } = useClientTable(rows, columns)
table.setPageSize(100)

watch([keyword, category], () => {
  pageIndex.value = 1
})

function resetFilters() {
  keyword.value = ''
  category.value = 'ALL'
  pageIndex.value = 1
}
</script>

<template>
  <p v-if="bookmarksQuery.isError.value || error" class="text-destructive mb-3 text-sm">
    {{ error || errorMessage(bookmarksQuery.error.value) }}
  </p>
  <list-frame
    title="开源书签"
    description="管理博客 /collection 页面展示的第三方开源项目书签。"
    fill-height
    @reset="resetFilters"
    @query="bookmarksQuery.refetch()"
  >
    <template #actions>
      <v-button variant="primary" size="sm" @click="openCreate">+ 新增书签</v-button>
    </template>
    <template #filters>
      <v-input
        v-model="keyword"
        size="sm"
        class="w-full"
        placeholder="搜索项目名、简介或 URL…"
        aria-label="关键词"
        clearable
      />
      <form-select
        v-model="category"
        size="sm"
        class="w-full"
        aria-label="分类"
        :options="[{ label: '全部分类', value: 'ALL' }, ...BOOKMARK_CATEGORY_OPTIONS]"
      />
    </template>
    <data-table
      class="bookmarks-table"
      :class="{
        'is-page-fetching': pageFetching,
        'is-page-enter': pageEnter,
      }"
      :table="table"
      :remote="{ pageIndex, pageSize, total }"
      column-settings
      storage-key="vork-admin:table:blog-bookmarks"
      actions-width="196px"
      :aria-busy="bookmarksQuery.isFetching.value"
      @page-change="pageIndex = $event"
    >
      <template #empty>
        <div class="py-8 text-sm">
          {{ bookmarksQuery.isPending.value ? '正在加载书签…' : '暂无匹配的开源书签。' }}
        </div>
      </template>
    </data-table>
  </list-frame>

  <form-dialog
    :open="dialogOpen"
    :title="editingId != null ? '编辑书签' : '新增书签'"
    @update:open="dialogOpen = $event"
  >
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      项目名称
      <v-input v-model="form.name" placeholder="项目名称" />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      分类
      <form-select v-model="form.category" :options="BOOKMARK_CATEGORY_OPTIONS" />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      仓库 URL
      <v-input v-model="form.url" placeholder="https://github.com/..." />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      简介
      <v-textarea v-model="form.description" :rows="3" placeholder="简短介绍" />
    </label>
    <div class="grid gap-3 sm:grid-cols-2">
      <label class="flex flex-col gap-1.5 text-sm font-medium">
        收录日期
        <v-input v-model="form.added" placeholder="YYYY-MM-DD" />
      </label>
      <label class="flex flex-col gap-1.5 text-sm font-medium">
        排序值
        <v-input v-model="form.sortOrder" type="number" />
      </label>
    </div>
    <label class="flex items-center justify-between gap-3 text-sm font-medium">
      公开展示
      <v-switch v-model="form.visible" label="在开源书签页显示" />
    </label>
    <template #cancel>
      <v-button variant="outline" type="button">取消</v-button>
    </template>
    <template #submit>
      <v-button
        variant="primary"
        type="button"
        :loading="saveBookmark.isPending.value"
        @click="saveBookmark.mutate()"
      >
        保存
      </v-button>
    </template>
  </form-dialog>

  <confirmation-dialog :state="confirmation" @resolve="resolveConfirmation" />
</template>

<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { ColumnDef } from '@tanstack/vue-table'
import { computed, h, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { VBadge, VButton, VInput, useToast } from 'vork-ui'
import { listAdminArchiveYears, listAdminPosts, patchAdminPostMeta } from '@/api/blog'
import { getAdminBlogConfig, updateAdminBlogConfig } from '@/api/blog-cms'
import { errorMessage } from '@/api/client'
import type { PostSummary } from '@/api/types'
import DataTable from '@/components/data-table.vue'
import FormDialog from '@/components/form-dialog.vue'
import type { ListFeatures } from '@/components/list-features'
import ListFrame from '@/components/list-frame.vue'
import RowMenu from '@/components/row-menu.vue'
import StatusBadge from '@/components/status-badge.vue'
import { useClientTable } from '@/composables/use-client-table'
import { contentTypeLabel } from '@/utils/blog'
import { formatShanghai } from '@/utils/time'

const toast = useToast()
const router = useRouter()
const queryClient = useQueryClient()

const error = ref('')
const selectedYear = ref<number | null>(null)
const pageIndex = ref(1)
const pageSize = 20
const archiveSubtitleDraft = ref('')
const editingPost = ref<PostSummary | null>(null)
const editingPublishedAt = ref('')

const yearsQuery = useQuery({
  queryKey: ['blog-archive-years'],
  queryFn: listAdminArchiveYears,
})

const configQuery = useQuery({
  queryKey: ['blog-config'],
  queryFn: getAdminBlogConfig,
})

watch(
  () => configQuery.data.value,
  (cfg) => {
    if (cfg) archiveSubtitleDraft.value = cfg.archiveSubtitle
  },
  { immediate: true },
)

const filters = computed(() => {
  const year = selectedYear.value
  return {
    pageIndex: pageIndex.value,
    pageSize,
    from: year ? `${year}-01-01T00:00:00+08:00` : undefined,
    to: year ? `${year}-12-31T23:59:59+08:00` : undefined,
  }
})

const postsQuery = useQuery({
  queryKey: computed(() => ['blog-archive-posts', filters.value]),
  queryFn: () => listAdminPosts(filters.value),
})

const rows = computed(() => postsQuery.data.value?.list ?? [])
const total = computed(() => postsQuery.data.value?.total ?? 0)

function toLocalDateTimeInput(iso: string | null | undefined): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (!Number.isFinite(date.getTime())) return ''
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date)
  return parts.replace(' ', 'T').slice(0, 16)
}

function fromLocalDateTimeInput(val: string): string | null {
  const trimmed = val.trim()
  if (!trimmed) return null
  const d = new Date(trimmed.length === 16 ? `${trimmed}:00+08:00` : trimmed)
  return Number.isFinite(d.getTime()) ? d.toISOString() : null
}

const saveConfig = useMutation({
  mutationFn: (patch: { archiveSubtitle?: string; archiveHiddenYears?: number[] }) => {
    const current = configQuery.data.value ?? {
      commentRequireReview: false,
      archiveSubtitle: '',
      archiveHiddenYears: [],
    }
    return updateAdminBlogConfig({ ...current, ...patch })
  },
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['blog-config'] })
    await queryClient.invalidateQueries({ queryKey: ['blog-archive-years'] })
    toast.success('归档配置已保存')
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const updateDate = useMutation({
  mutationFn: (input: { id: number; publishedAt: string | null }) =>
    patchAdminPostMeta(input.id, { publishedAt: input.publishedAt }),
  onSuccess: async () => {
    editingPost.value = null
    await queryClient.invalidateQueries({ queryKey: ['blog-archive-posts'] })
    await queryClient.invalidateQueries({ queryKey: ['blog-archive-years'] })
    await queryClient.invalidateQueries({ queryKey: ['posts'] })
    toast.success('发布时间已更新')
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const toggleYearHidden = (year: number) => {
  const hidden = new Set(configQuery.data.value?.archiveHiddenYears ?? [])
  if (hidden.has(year)) hidden.delete(year)
  else hidden.add(year)
  saveConfig.mutate({ archiveHiddenYears: [...hidden].sort((a, b) => b - a) })
}

const columns: ColumnDef<ListFeatures, PostSummary>[] = [
  {
    accessorKey: 'publishedAt',
    header: '发布时间',
    cell: ({ row }) =>
      h(
        'span',
        { class: 'text-muted-foreground tabular-nums text-xs whitespace-nowrap' },
        row.original.publishedAt ? formatShanghai(row.original.publishedAt) : '未设置',
      ),
  },
  {
    accessorKey: 'title',
    header: '文章标题',
    cell: ({ row }) =>
      h('div', { class: 'flex items-center gap-2' }, [
        h('span', { class: 'font-medium' }, row.original.title),
        h(VBadge, { tone: 'default' }, () => contentTypeLabel(row.original.contentType)),
      ]),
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
    id: 'actions',
    header: '',
    cell: ({ row }) =>
      h(RowMenu, {
        actions: [
          {
            label: '改时间',
            onSelect: () => {
              editingPost.value = row.original
              editingPublishedAt.value = toLocalDateTimeInput(
                row.original.publishedAt ?? row.original.createdAt,
              )
            },
          },
          {
            label: '编辑正文',
            onSelect: () => void router.push(`/articles/${row.original.id}/edit`),
          },
        ],
      }),
  },
]

const { table } = useClientTable(rows, columns)
table.setPageSize(100)

watch(selectedYear, () => {
  pageIndex.value = 1
})
</script>

<template>
  <p v-if="postsQuery.isError.value || error" class="text-destructive mb-3 text-sm">
    {{ error || errorMessage(postsQuery.error.value) }}
  </p>

  <div class="mb-4 grid gap-3 lg:grid-cols-[1fr_auto]">
    <div class="flex flex-wrap items-center gap-2 rounded-lg border p-3">
      <v-button
        :variant="selectedYear === null ? 'primary' : 'outline'"
        size="sm"
        @click="selectedYear = null"
      >
        全部年份
      </v-button>
      <div
        v-for="item in yearsQuery.data.value ?? []"
        :key="item.year"
        class="flex items-center gap-1 rounded-md border px-1.5 py-1"
      >
        <v-button
          :variant="selectedYear === item.year ? 'primary' : 'ghost'"
          size="sm"
          @click="selectedYear = item.year"
        >
          {{ item.year }} ({{ item.count }})
        </v-button>
        <v-button
          variant="ghost"
          size="sm"
          :title="item.hidden ? '在公开归档页显示该年份' : '在公开归档页隐藏该年份'"
          @click="toggleYearHidden(item.year)"
        >
          {{ item.hidden ? '显示' : '隐藏' }}
        </v-button>
      </div>
    </div>

    <div class="flex items-center gap-2 rounded-lg border p-3">
      <v-input
        v-model="archiveSubtitleDraft"
        size="sm"
        class="w-72"
        placeholder="归档页副标题文案"
      />
      <v-button
        variant="outline"
        size="sm"
        :loading="saveConfig.isPending.value"
        @click="saveConfig.mutate({ archiveSubtitle: archiveSubtitleDraft.trim() })"
      >
        保存文案
      </v-button>
    </div>
  </div>

  <list-frame
    title="时间归档"
    description="按年份查看归档分布，控制公开年份与文章发布时间。"
    fill-height
    @query="
      () => {
        yearsQuery.refetch()
        postsQuery.refetch()
      }
    "
  >
    <data-table
      :table="table"
      :remote="{ pageIndex, pageSize, total }"
      @page-change="pageIndex = $event"
    >
      <template #empty>
        <div class="py-8 text-sm">
          {{ postsQuery.isPending.value ? '正在加载归档…' : '该年份暂无文章。' }}
        </div>
      </template>
    </data-table>
  </list-frame>

  <form-dialog
    :open="Boolean(editingPost)"
    title="调整发布时间"
    :description="editingPost?.title || ''"
    @update:open="editingPost = $event ? editingPost : null"
  >
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      发布时间（北京时间）
      <input
        v-model="editingPublishedAt"
        type="datetime-local"
        class="border-input bg-background rounded-md border px-3 py-1.5 text-sm"
      />
    </label>
    <template #cancel>
      <v-button variant="outline" type="button">取消</v-button>
    </template>
    <template #submit>
      <v-button
        variant="primary"
        type="button"
        :loading="updateDate.isPending.value"
        @click="
          editingPost &&
          updateDate.mutate({
            id: editingPost.id,
            publishedAt: fromLocalDateTimeInput(editingPublishedAt),
          })
        "
      >
        保存时间
      </v-button>
    </template>
  </form-dialog>
</template>

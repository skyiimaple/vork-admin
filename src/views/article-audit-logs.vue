<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query'
import type { ColumnDef } from '@tanstack/vue-table'
import { computed, h, ref, watch } from 'vue'
import { VInput } from 'vork-ui'
import { listAuditLogs } from '@/api/blog'
import { errorMessage } from '@/api/client'
import type { ArticleAuditLog } from '@/api/types'
import DataTable from '@/components/data-table.vue'
import FormSelect from '@/components/form-select.vue'
import type { ListFeatures } from '@/components/list-features'
import ListFrame from '@/components/list-frame.vue'
import StatusBadge from '@/components/status-badge.vue'
import { useClientTable } from '@/composables/use-client-table'
import { AUDIT_ACTION_LABELS } from '@/utils/blog'
import { formatShanghai } from '@/utils/time'

const pageIndex = ref(1)
const pageSize = 20
const postIdInput = ref('')
const action = ref<'ALL' | ArticleAuditLog['action']>('ALL')

const postId = computed(() => {
  const value = Number(postIdInput.value)
  return Number.isSafeInteger(value) && value > 0 ? value : undefined
})

const logsQuery = useQuery({
  queryKey: computed(() => ['article-audit-logs', pageIndex.value, pageSize, postId.value]),
  queryFn: () =>
    listAuditLogs({
      pageIndex: pageIndex.value,
      pageSize,
      postId: postId.value,
    }),
})

const rows = computed(() => {
  const list = logsQuery.data.value?.list ?? []
  if (action.value === 'ALL') return list
  return list.filter((item) => item.action === action.value)
})
const total = computed(() => logsQuery.data.value?.total ?? 0)

watch(postId, () => {
  pageIndex.value = 1
})

function summaryText(summary: Record<string, unknown>) {
  const entries = Object.entries(summary)
  if (!entries.length) return '—'
  return entries
    .map(([key, value]) => `${key}: ${typeof value === 'string' ? value : JSON.stringify(value)}`)
    .join(' · ')
}

const columns: ColumnDef<ListFeatures, ArticleAuditLog>[] = [
  {
    accessorKey: 'createdAt',
    header: '时间',
    cell: ({ row }) =>
      h('span', { class: 'text-muted-foreground' }, formatShanghai(row.original.createdAt)),
  },
  {
    accessorKey: 'action',
    header: '动作',
    cell: ({ row }) =>
      h(StatusBadge, {
        label: AUDIT_ACTION_LABELS[row.original.action] ?? row.original.action,
        active: row.original.action === 'PUBLISH',
      }),
  },
  {
    id: 'actor',
    header: '操作者',
    cell: ({ row }) =>
      `${row.original.actorType === 'TOKEN' ? '令牌' : '用户'} #${row.original.actorId ?? '—'}`,
  },
  {
    id: 'post',
    header: '文章',
    cell: ({ row }) =>
      h('div', [
        h('div', { class: 'font-medium' }, row.original.postSlug || '—'),
        h(
          'div',
          { class: 'text-muted-foreground text-xs' },
          row.original.postId ? `#${row.original.postId}` : '已删除或未知',
        ),
      ]),
  },
  {
    id: 'summary',
    header: '摘要',
    cell: ({ row }) =>
      h('span', { class: 'text-muted-foreground text-xs' }, summaryText(row.original.summary)),
  },
]

const { table } = useClientTable(rows, columns)
table.setPageSize(100)

function resetFilters() {
  postIdInput.value = ''
  action.value = 'ALL'
  pageIndex.value = 1
}
</script>

<template>
  <p v-if="logsQuery.isError.value" class="text-destructive mb-3 text-sm">
    {{ errorMessage(logsQuery.error.value) }}
  </p>
  <list-frame
    title="文章审计"
    description="查看文章创建、更新、发布和删除记录。"
    fill-height
    @reset="resetFilters"
    @query="logsQuery.refetch()"
  >
    <template #filters>
      <v-input
        v-model="postIdInput"
        size="sm"
        class="w-full"
        placeholder="按文章 ID 筛选"
        aria-label="文章 ID"
        clearable
      />
      <form-select
        v-model="action"
        size="sm"
        class="w-full"
        aria-label="审计动作"
        :options="[
          { label: '全部动作', value: 'ALL' },
          { label: '创建', value: 'CREATE' },
          { label: '更新', value: 'UPDATE' },
          { label: '发布', value: 'PUBLISH' },
          { label: '删除', value: 'DELETE' },
        ]"
      />
    </template>
    <data-table
      :table="table"
      :remote="{ pageIndex, pageSize, total }"
      @page-change="pageIndex = $event"
    >
      <template #empty>
        <div class="py-8">
          <p v-if="logsQuery.isPending.value" class="text-muted-foreground" role="status">
            正在加载审计日志…
          </p>
          <p v-else>没有匹配的审计记录</p>
        </div>
      </template>
    </data-table>
  </list-frame>
</template>

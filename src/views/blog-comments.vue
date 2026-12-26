<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { ColumnDef } from '@tanstack/vue-table'
import { computed, h, ref, watch } from 'vue'
import { VBadge, VButton, VInput, VSwitch, VTextarea, useToast } from 'vork-ui'
import {
  deleteAdminComment,
  getAdminBlogConfig,
  listAdminComments,
  replyAdminComment,
  updateAdminBlogConfig,
  updateAdminCommentStatus,
} from '@/api/blog-cms'
import { errorMessage } from '@/api/client'
import type { BlogCommentRecord } from '@/api/types'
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
import { formatShanghai } from '@/utils/time'

const toast = useToast()
const queryClient = useQueryClient()
const { confirmation, requestConfirmation, resolveConfirmation } = useConfirmation()

const error = ref('')
const pageIndex = ref(1)
const pageSize = 20
const status = ref<'ALL' | 'VISIBLE' | 'PENDING' | 'HIDDEN'>('ALL')
const keyword = ref('')

const replyTarget = ref<BlogCommentRecord | null>(null)
const replyContent = ref('')

const filters = computed(() => ({
  pageIndex: pageIndex.value,
  pageSize,
  status: status.value === 'ALL' ? undefined : status.value,
  q: keyword.value.trim() || undefined,
}))

const commentsQuery = useQuery({
  queryKey: computed(() => ['blog-comments', filters.value]),
  queryFn: () => listAdminComments(filters.value),
})

const configQuery = useQuery({
  queryKey: ['blog-config'],
  queryFn: getAdminBlogConfig,
})

const rows = computed(() => commentsQuery.data.value?.list ?? [])
const total = computed(() => commentsQuery.data.value?.total ?? 0)

const toggleReview = useMutation({
  mutationFn: async (requireReview: boolean) => {
    const current = configQuery.data.value ?? {
      commentRequireReview: false,
      archiveSubtitle: '',
      archiveHiddenYears: [],
    }
    return updateAdminBlogConfig({ ...current, commentRequireReview: requireReview })
  },
  onSuccess: async (next) => {
    await queryClient.invalidateQueries({ queryKey: ['blog-config'] })
    toast.success(next.commentRequireReview ? '已切换为：先审后发' : '已切换为：免审核直发')
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const changeStatus = useMutation({
  mutationFn: (input: { id: number; status: 'VISIBLE' | 'PENDING' | 'HIDDEN' }) =>
    updateAdminCommentStatus(input.id, input.status),
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['blog-comments'] })
    toast.success('评论状态已更新')
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const submitReply = useMutation({
  mutationFn: (input: { id: number; content: string }) =>
    replyAdminComment(input.id, input.content),
  onSuccess: async () => {
    replyTarget.value = null
    replyContent.value = ''
    await queryClient.invalidateQueries({ queryKey: ['blog-comments'] })
    toast.success('回复已发布')
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const removeComment = useMutation({
  mutationFn: (id: number) => deleteAdminComment(id),
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['blog-comments'] })
    toast.success('评论已删除')
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

function statusLabel(value: BlogCommentRecord['status']) {
  if (value === 'PENDING') return '待审核'
  if (value === 'HIDDEN') return '已隐藏'
  return '已显示'
}

const columns: ColumnDef<ListFeatures, BlogCommentRecord>[] = [
  {
    accessorKey: 'author',
    header: '评论者',
    cell: ({ row }) =>
      h('div', { class: 'flex items-center gap-1.5 whitespace-nowrap' }, [
        h('span', { class: 'font-medium' }, row.original.author),
        row.original.role ? h(VBadge, { tone: 'accent' }, () => row.original.role) : null,
      ]),
  },
  {
    accessorKey: 'content',
    header: '评论内容',
    cell: ({ row }) =>
      h('div', { class: 'max-w-[380px] space-y-0.5' }, [
        row.original.replyTo
          ? h('span', { class: 'text-muted-foreground mr-1 text-xs' }, `@${row.original.replyTo}`)
          : null,
        h('p', { class: 'text-sm break-words' }, row.original.content),
        h('div', { class: 'text-muted-foreground text-xs' }, `文章：${row.original.postTitle}`),
      ]),
  },
  {
    accessorKey: 'likes',
    header: '赞',
    cell: ({ row }) => h('span', { class: 'tabular-nums' }, String(row.original.likes)),
  },
  {
    accessorKey: 'status',
    header: '状态',
    cell: ({ row }) =>
      h(StatusBadge, {
        label: statusLabel(row.original.status),
        active: row.original.status === 'VISIBLE',
      }),
  },
  {
    accessorKey: 'createdAt',
    header: '时间',
    cell: ({ row }) =>
      h(
        'span',
        { class: 'text-muted-foreground text-xs whitespace-nowrap' },
        formatShanghai(row.original.createdAt),
      ),
  },
  {
    id: 'actions',
    header: '',
    cell: ({ row }) => {
      const actions = []
      if (row.original.status !== 'VISIBLE') {
        actions.push({
          label: '通过显示',
          onSelect: () => changeStatus.mutate({ id: row.original.id, status: 'VISIBLE' }),
        })
      } else {
        actions.push({
          label: '隐藏',
          onSelect: () => changeStatus.mutate({ id: row.original.id, status: 'HIDDEN' }),
        })
      }
      actions.push({
        label: '回复',
        onSelect: () => {
          replyTarget.value = row.original
          replyContent.value = ''
        },
      })
      actions.push({
        label: '删除',
        danger: true,
        onSelect: async () => {
          if (!(await requestConfirmation('删除这条评论及其回复？'))) return
          removeComment.mutate(row.original.id)
        },
      })
      return h(RowMenu, { actions })
    },
  },
]

const { table } = useClientTable(rows, columns)
table.setPageSize(100)

watch([status, keyword], () => {
  pageIndex.value = 1
})

function resetFilters() {
  status.value = 'ALL'
  keyword.value = ''
  pageIndex.value = 1
}

function sendReply() {
  if (!replyTarget.value || !replyContent.value.trim()) return
  submitReply.mutate({ id: replyTarget.value.id, content: replyContent.value.trim() })
}
</script>

<template>
  <p v-if="commentsQuery.isError.value || error" class="text-destructive mb-3 text-sm">
    {{ error || errorMessage(commentsQuery.error.value) }}
  </p>
  <list-frame
    title="评论管理"
    description="管理博客文章评论、审核开关与作者回复。"
    fill-height
    @reset="resetFilters"
    @query="commentsQuery.refetch()"
  >
    <template #actions>
      <div class="flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm">
        <span class="text-muted-foreground text-xs whitespace-nowrap">评论需审核后显示</span>
        <v-switch
          :model-value="Boolean(configQuery.data.value?.commentRequireReview)"
          :disabled="configQuery.isPending.value || toggleReview.isPending.value"
          @update:model-value="toggleReview.mutate(Boolean($event))"
        />
      </div>
    </template>
    <template #filters>
      <v-input
        v-model="keyword"
        size="sm"
        class="w-full"
        placeholder="搜索评论内容、昵称或文章标题…"
        aria-label="关键词"
        clearable
      />
      <form-select
        v-model="status"
        size="sm"
        class="w-full"
        aria-label="评论状态"
        :options="[
          { label: '全部状态', value: 'ALL' },
          { label: '已显示', value: 'VISIBLE' },
          { label: '待审核', value: 'PENDING' },
          { label: '已隐藏', value: 'HIDDEN' },
        ]"
      />
    </template>
    <data-table
      :table="table"
      :remote="{ pageIndex, pageSize, total }"
      column-settings
      storage-key="vork-admin:table:blog-comments"
      actions-width="196px"
      @page-change="pageIndex = $event"
    >
      <template #empty>
        <div class="py-8">
          <p v-if="commentsQuery.isPending.value" class="text-muted-foreground" role="status">
            正在加载评论…
          </p>
          <p v-else class="text-muted-foreground text-sm">暂无匹配的评论记录。</p>
        </div>
      </template>
    </data-table>
  </list-frame>

  <form-dialog
    :open="Boolean(replyTarget)"
    title="作者回复"
    :description="replyTarget ? `回复 @${replyTarget.author}：${replyTarget.content}` : ''"
    @update:open="replyTarget = $event ? replyTarget : null"
  >
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      回复内容
      <v-textarea v-model="replyContent" :rows="4" placeholder="输入回复内容…" />
    </label>
    <template #cancel>
      <v-button variant="outline" type="button">取消</v-button>
    </template>
    <template #submit>
      <v-button
        variant="primary"
        type="button"
        :loading="submitReply.isPending.value"
        :disabled="!replyContent.trim()"
        @click="sendReply"
      >
        发送回复
      </v-button>
    </template>
  </form-dialog>

  <confirmation-dialog :state="confirmation" @resolve="resolveConfirmation" />
</template>

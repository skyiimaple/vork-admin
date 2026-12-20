<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { ColumnDef } from '@tanstack/vue-table'
import { computed, h, reactive, ref } from 'vue'
import { VButton, VCheckbox, VInput, useToast } from 'vork-ui'
import { createPublishToken, listPublishTokens, revokePublishToken } from '@/api/blog'
import { errorMessage } from '@/api/client'
import type { ArticleScope, PublishToken } from '@/api/types'
import ConfirmationDialog from '@/components/confirmation-dialog.vue'
import DataTable from '@/components/data-table.vue'
import FormDialog from '@/components/form-dialog.vue'
import type { ListFeatures } from '@/components/list-features'
import ListFrame from '@/components/list-frame.vue'
import RowMenu from '@/components/row-menu.vue'
import StatusBadge from '@/components/status-badge.vue'
import { useClientTable } from '@/composables/use-client-table'
import { useConfirmation } from '@/composables/use-confirmation'
import { ARTICLE_SCOPE_LABELS } from '@/utils/blog'
import { formatShanghai, fromShanghaiInput } from '@/utils/time'

const ALL_SCOPES: ArticleScope[] = ['article:list', 'article:write', 'article:publish']

const { confirmation, requestConfirmation, resolveConfirmation } = useConfirmation()
const toast = useToast()
const queryClient = useQueryClient()
const error = ref('')
const creating = ref(false)
const revealedToken = ref('')
const form = reactive({
  name: '',
  scopes: [...ALL_SCOPES] as ArticleScope[],
  expiresAt: '',
})

const tokensQuery = useQuery({
  queryKey: ['publish-tokens'],
  queryFn: listPublishTokens,
})
const rows = computed(() => tokensQuery.data.value ?? [])

function tokenState(token: PublishToken) {
  if (token.revokedAt) return { label: '已吊销', active: false }
  if (token.expiresAt && new Date(token.expiresAt).getTime() <= Date.now()) {
    return { label: '已过期', active: false }
  }
  return { label: '有效', active: true }
}

function openCreate() {
  form.name = ''
  form.scopes = [...ALL_SCOPES]
  form.expiresAt = ''
  creating.value = true
}

function toggleScope(scope: ArticleScope) {
  form.scopes = form.scopes.includes(scope)
    ? form.scopes.filter((item) => item !== scope)
    : [...form.scopes, scope]
}

async function copyToken() {
  try {
    await navigator.clipboard.writeText(revealedToken.value)
    toast.success('发布令牌已复制')
  } catch {
    toast.error('复制失败，请手动选中复制')
  }
}

const save = useMutation({
  mutationFn: () => {
    if (!form.scopes.length) throw new Error('请至少选择一个权限范围')
    return createPublishToken({
      name: form.name.trim(),
      scopes: form.scopes,
      expiresAt: form.expiresAt ? fromShanghaiInput(form.expiresAt) : null,
    })
  },
  onSuccess: async (created) => {
    creating.value = false
    revealedToken.value = created.plainToken
    error.value = ''
    await queryClient.invalidateQueries({ queryKey: ['publish-tokens'] })
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const revoke = useMutation({
  mutationFn: (id: number) => revokePublishToken(id),
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['publish-tokens'] })
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const columns: ColumnDef<ListFeatures, PublishToken>[] = [
  {
    accessorKey: 'name',
    header: '名称',
    cell: ({ row }) => h('span', { class: 'font-medium' }, row.original.name),
  },
  {
    accessorKey: 'tokenPrefix',
    header: '前缀',
    cell: ({ row }) =>
      h('span', { class: 'text-muted-foreground font-mono text-xs' }, row.original.tokenPrefix),
  },
  {
    id: 'scopes',
    header: '权限',
    accessorFn: (row) => row.scopes.join(' '),
    cell: ({ row }) =>
      row.original.scopes.map((scope) => ARTICLE_SCOPE_LABELS[scope] ?? scope).join('、') || '—',
  },
  {
    id: 'state',
    header: '状态',
    cell: ({ row }) => {
      const state = tokenState(row.original)
      return h(StatusBadge, { label: state.label, active: state.active })
    },
  },
  {
    accessorKey: 'expiresAt',
    header: '过期时间',
    cell: ({ row }) =>
      h('span', { class: 'text-muted-foreground' }, formatShanghai(row.original.expiresAt)),
  },
  {
    accessorKey: 'revokedAt',
    header: '吊销时间',
    cell: ({ row }) =>
      h('span', { class: 'text-muted-foreground' }, formatShanghai(row.original.revokedAt)),
  },
  {
    accessorKey: 'lastUsedAt',
    header: '最近使用',
    cell: ({ row }) =>
      h('span', { class: 'text-muted-foreground' }, formatShanghai(row.original.lastUsedAt)),
  },
  {
    id: 'actions',
    header: '',
    cell: ({ row }) => {
      if (row.original.revokedAt) return '—'
      return h(RowMenu, {
        actions: [
          {
            label: '吊销',
            danger: true,
            onSelect: async () => {
              if (!(await requestConfirmation(`吊销发布令牌「${row.original.name}」？`))) return
              void revoke.mutateAsync(row.original.id).catch((reason) => {
                error.value = errorMessage(reason)
              })
            },
          },
        ],
      })
    },
  },
]

const { table, globalFilter } = useClientTable(rows, columns)

function resetFilters() {
  globalFilter.value = ''
  table.setPageIndex(0)
}
</script>

<template>
  <p v-if="error || tokensQuery.isError.value" class="text-destructive mb-3 text-sm">
    {{ error || errorMessage(tokensQuery.error.value) }}
  </p>
  <div
    v-if="revealedToken"
    class="mb-4 rounded-lg border px-4 py-3"
    style="border-color: var(--vk-border); background: var(--vk-accent-soft)"
    role="alert"
  >
    <p class="text-sm font-medium">请立即复制并保存新签发的发布令牌</p>
    <p class="text-muted-foreground mt-1 text-xs">
      完整明文只显示这一次。关闭后只能看到前缀，无法再次查看。请勿把令牌发给无关人员。
    </p>
    <div class="mt-3 flex flex-wrap items-center gap-2">
      <code class="bg-muted flex-1 rounded px-3 py-2 font-mono text-xs break-all">{{
        revealedToken
      }}</code>
      <v-button variant="primary" size="sm" @click="copyToken">复制令牌</v-button>
      <v-button variant="ghost" size="sm" @click="revealedToken = ''">已知悉并关闭</v-button>
    </div>
  </div>
  <list-frame
    title="发布令牌"
    description="为自动化发文签发独立令牌。令牌不能管理令牌本身。"
    fill-height
    @reset="resetFilters"
    @query="table.setPageIndex(0)"
  >
    <template #actions>
      <v-button variant="primary" size="sm" @click="openCreate">+ 签发令牌</v-button>
    </template>
    <template #filters>
      <v-input
        v-model="globalFilter"
        size="sm"
        class="w-full"
        placeholder="筛选名称或前缀…"
        aria-label="关键词"
        clearable
      />
    </template>
    <data-table :table="table" empty="还没有发布令牌。" />
  </list-frame>
  <form-dialog
    :open="creating"
    title="签发发布令牌"
    description="创建成功后会显示一次完整令牌，请立即复制保存。"
    @update:open="creating = $event"
  >
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      名称
      <v-input v-model="form.name" placeholder="例如 daily-bot" />
    </label>
    <div class="flex flex-col gap-1.5 text-sm font-medium">
      权限范围
      <div class="grid gap-2 font-normal">
        <v-checkbox
          v-for="scope in ALL_SCOPES"
          :key="scope"
          :model-value="form.scopes.includes(scope)"
          :label="`${ARTICLE_SCOPE_LABELS[scope]}（${scope}）`"
          @update:model-value="toggleScope(scope)"
        />
      </div>
    </div>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      过期时间
      <v-input v-model="form.expiresAt" type="datetime-local" />
      <span class="text-muted-foreground font-normal">可选，按上海时间填写；留空表示不过期。</span>
    </label>
    <template #cancel>
      <v-button variant="outline" type="button">取消</v-button>
    </template>
    <template #submit>
      <v-button
        variant="primary"
        type="button"
        :disabled="save.isPending.value"
        @click="save.mutate()"
        >签发</v-button
      >
    </template>
  </form-dialog>
  <form-dialog
    :open="Boolean(revealedToken)"
    title="请立即保存发布令牌"
    description="完整明文只显示这一次。关闭对话框后无法再次查看。"
    @update:open="(open) => !open && (revealedToken = '')"
  >
    <p class="text-sm">请复制下面的令牌并妥善保存，不要发给无关人员。</p>
    <code class="bg-muted rounded px-3 py-2 font-mono text-xs break-all">{{ revealedToken }}</code>
    <template #cancel>
      <v-button variant="outline" type="button">关闭</v-button>
    </template>
    <template #submit>
      <v-button variant="primary" type="button" @click="copyToken">复制令牌</v-button>
    </template>
  </form-dialog>
  <confirmation-dialog :state="confirmation" @resolve="resolveConfirmation" />
</template>

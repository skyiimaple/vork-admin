<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { ColumnDef } from '@tanstack/vue-table'
import { computed, h, reactive, ref, watch } from 'vue'
import { VButton, VFileDropzone, VInput, useToast } from 'vork-ui'
import { deleteAdminAsset, listAdminAssets, uploadAdminAsset } from '@/api/files'
import { errorMessage } from '@/api/client'
import type { AssetsObjectRecord, AssetsVisibility } from '@/api/types'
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
import { FILE_ACCEPT, FILE_MAX_BYTES, formatFileSize, validateUploadFile } from '@/utils/files'
import { formatShanghai } from '@/utils/time'

const { confirmation, requestConfirmation, resolveConfirmation } = useConfirmation()
const auth = useAuthStore()
const toast = useToast()
const queryClient = useQueryClient()

const error = ref('')
const canWrite = computed(() => auth.can('file:write'))
const pageSize = 20

const ASSET_PREFIX_OPTIONS = [
  { label: '全部前缀', value: 'ALL' },
  { label: 'blog-profile/', value: 'blog-profile/' },
  { label: 'img/', value: 'img/' },
  { label: 'images/', value: 'images/' },
  { label: 'svg/', value: 'svg/' },
  { label: 'icons/', value: 'icons/' },
  { label: 'space/', value: 'space/' },
]

const assetPageIndex = ref(1)
const assetKeyword = ref('')
const assetPrefix = ref('ALL')
const assetVisibility = ref<'ALL' | AssetsVisibility>('ALL')
const assetUploading = ref(false)
const assetUploadBusy = ref(false)
const assetSelectedFiles = ref<File[]>([])
const assetUploadErrors = ref<string[]>([])
const assetUploadForm = reactive({
  folder: 'img',
  key: '',
  visibility: 'public' as AssetsVisibility,
})

const assetFilters = computed(() => ({
  pageIndex: assetPageIndex.value,
  pageSize,
  q: assetKeyword.value.trim() || undefined,
  prefix: assetPrefix.value === 'ALL' ? undefined : assetPrefix.value,
  visibility: assetVisibility.value === 'ALL' ? undefined : assetVisibility.value,
}))

const assetsQuery = useQuery({
  queryKey: computed(() => ['assets', assetFilters.value]),
  queryFn: () => listAdminAssets(assetFilters.value),
})

const assetRows = computed(() => assetsQuery.data.value?.list ?? [])
const assetTotal = computed(() => assetsQuery.data.value?.total ?? 0)
const assetsConfigured = computed(() => assetsQuery.data.value?.configured ?? true)
const hasAssetFilters = computed(
  () =>
    Boolean(assetKeyword.value.trim()) ||
    assetPrefix.value !== 'ALL' ||
    assetVisibility.value !== 'ALL',
)

async function refreshAssets() {
  await queryClient.invalidateQueries({ queryKey: ['assets'] })
}

const removeAsset = useMutation({
  mutationFn: (id: string) => deleteAdminAsset(id),
  onSuccess: async () => {
    toast.success('已从图床删除')
    await refreshAssets()
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

function openAssetUpload() {
  assetSelectedFiles.value = []
  assetUploadErrors.value = []
  assetUploadForm.folder =
    assetPrefix.value !== 'ALL' ? assetPrefix.value.replace(/\/+$/, '') : 'img'
  assetUploadForm.key = ''
  assetUploadForm.visibility = 'public'
  assetUploading.value = true
}

function handleAssetSelect(files: File[]) {
  assetSelectedFiles.value = files
  assetUploadErrors.value = files
    .map((file) => {
      const reason = validateUploadFile(file)
      return reason ? `${file.name}：${reason}` : ''
    })
    .filter(Boolean)
}

async function submitAssetUpload() {
  if (!assetSelectedFiles.value.length) {
    assetUploadErrors.value = ['请选择要上传的文件']
    return
  }
  const localErrors = assetSelectedFiles.value
    .map((file) => {
      const reason = validateUploadFile(file)
      return reason ? `${file.name}：${reason}` : ''
    })
    .filter(Boolean)
  if (localErrors.length) {
    assetUploadErrors.value = localErrors
    return
  }
  assetUploadErrors.value = []
  error.value = ''
  assetUploadBusy.value = true
  const failures: string[] = []
  try {
    for (const file of assetSelectedFiles.value) {
      try {
        await uploadAdminAsset({
          file,
          folder: assetUploadForm.folder.trim() || 'img',
          key:
            assetSelectedFiles.value.length === 1
              ? assetUploadForm.key.trim() || undefined
              : undefined,
          visibility: assetUploadForm.visibility,
          bizType: 'admin_upload',
        })
      } catch (reason) {
        failures.push(`${file.name}：${errorMessage(reason)}`)
      }
    }
    await refreshAssets()
    if (failures.length) {
      assetUploadErrors.value = failures
      return
    }
    toast.success(`已上传 ${assetSelectedFiles.value.length} 个文件`)
    assetUploading.value = false
  } finally {
    assetUploadBusy.value = false
  }
}

async function copyAssetUrl(url: string) {
  try {
    await navigator.clipboard.writeText(url)
    toast.success('已复制资源链接')
  } catch {
    error.value = '复制失败，请手动复制链接'
  }
}

function openAssetUrl(url: string) {
  if (!/^https?:\/\//i.test(url) && !url.startsWith('/')) return
  window.open(url, '_blank', 'noopener,noreferrer')
}

const assetColumns: ColumnDef<ListFeatures, AssetsObjectRecord>[] = [
  {
    accessorKey: 'originalName',
    header: '文件',
    meta: { minWidth: '220px', ellipsis: true },
    cell: ({ row }) => {
      const item = row.original
      const isImage = item.mimeType.startsWith('image/') && Boolean(item.url)
      return h('div', { class: 'flex min-w-0 items-center gap-2.5' }, [
        isImage
          ? h('img', {
              src: item.url!,
              alt: item.originalName,
              loading: 'lazy',
              class: 'bg-muted/40 h-9 w-9 shrink-0 rounded-md border object-cover',
            })
          : h(
              'span',
              {
                class:
                  'bg-muted text-muted-foreground flex h-9 w-9 shrink-0 items-center justify-center rounded-md border font-mono text-[10px] uppercase',
              },
              (item.originalName.split('.').pop() ?? 'file').slice(0, 4),
            ),
        h(
          'span',
          { class: 'min-w-0 truncate font-medium', title: item.originalName },
          item.originalName,
        ),
      ])
    },
  },
  {
    accessorKey: 'key',
    header: 'Key / 路径',
    meta: { minWidth: '260px', ellipsis: true },
    cell: ({ row }) =>
      h(
        'span',
        {
          class: 'text-muted-foreground block truncate font-mono text-xs',
          title: row.original.key,
        },
        row.original.key,
      ),
  },
  {
    id: 'biz',
    header: '业务归属',
    meta: { minWidth: '200px', ellipsis: true },
    cell: ({ row }) => {
      const { bizType, bizId } = row.original
      const text = [bizType, bizId].filter(Boolean).join(' / ')
      return h(
        'span',
        {
          class: 'text-muted-foreground block truncate text-xs',
          title: text || undefined,
        },
        text || '—',
      )
    },
  },
  {
    accessorKey: 'sizeBytes',
    header: '大小',
    meta: { width: '96px' },
    cell: ({ row }) =>
      h(
        'span',
        { class: 'whitespace-nowrap tabular-nums' },
        formatFileSize(row.original.sizeBytes),
      ),
  },
  {
    accessorKey: 'visibility',
    header: '可见性',
    meta: { width: '96px' },
    cell: ({ row }) =>
      h(StatusBadge, {
        label: row.original.visibility === 'public' ? '公开' : '私有',
        active: row.original.visibility === 'public',
      }),
  },
  {
    accessorKey: 'updatedAt',
    header: '更新时间',
    meta: { width: '168px' },
    cell: ({ row }) =>
      h(
        'span',
        { class: 'text-muted-foreground whitespace-nowrap tabular-nums' },
        formatShanghai(row.original.updatedAt),
      ),
  },
  {
    id: 'actions',
    header: '',
    cell: ({ row }) => {
      const item = row.original
      return h(RowMenu, {
        actions: [
          ...(item.url
            ? [
                { label: '复制链接', onSelect: () => void copyAssetUrl(item.url!) },
                { label: '新窗口打开', onSelect: () => openAssetUrl(item.url!) },
              ]
            : []),
          ...(canWrite.value
            ? [
                {
                  label: '删除',
                  danger: true,
                  onSelect: async () => {
                    if (
                      !(await requestConfirmation(
                        `从图床永久删除「${item.key}」？删除后引用该链接的页面将无法加载。`,
                      ))
                    ) {
                      return
                    }
                    void removeAsset.mutateAsync(item.id).catch((reason) => {
                      error.value = errorMessage(reason)
                    })
                  },
                },
              ]
            : []),
        ],
      })
    },
  },
]

const { table: assetTable } = useClientTable(assetRows, assetColumns)
assetTable.setPageSize(100)

watch([assetKeyword, assetPrefix, assetVisibility], () => {
  assetPageIndex.value = 1
  assetTable.resetRowSelection()
})

function resetAssetFilters() {
  assetKeyword.value = ''
  assetPrefix.value = 'ALL'
  assetVisibility.value = 'ALL'
  assetPageIndex.value = 1
  assetTable.resetRowSelection()
}

function handleQuery() {
  void assetsQuery.refetch()
}

function handleReset() {
  resetAssetFilters()
}
</script>

<template>
  <p v-if="error || assetsQuery.isError.value" class="text-destructive mb-3 text-sm">
    {{ error || errorMessage(assetsQuery.error.value) }}
  </p>

  <list-frame
    title="vork-assets 图床"
    description="统一管理独立图床中的公开与私有静态资源。"
    fill-height
    @reset="handleReset"
    @query="handleQuery"
  >
    <template #actions>
      <v-button v-if="canWrite" variant="primary" size="sm" @click="openAssetUpload"
        >+ 上传到图床</v-button
      >
    </template>

    <template #filters>
      <v-input
        v-model="assetKeyword"
        size="sm"
        class="w-full"
        placeholder="搜索文件名、Key 或业务 ID…"
        aria-label="图床关键词"
        clearable
      />
      <form-select
        v-model="assetPrefix"
        size="sm"
        class="w-full"
        aria-label="路径前缀"
        :options="ASSET_PREFIX_OPTIONS"
      />
      <form-select
        v-model="assetVisibility"
        size="sm"
        class="w-full"
        aria-label="图床可见性"
        :options="[
          { label: '全部可见性', value: 'ALL' },
          { label: '公开', value: 'public' },
          { label: '私有', value: 'private' },
        ]"
      />
    </template>

    <data-table
      :table="assetTable"
      :remote="{ pageIndex: assetPageIndex, pageSize, total: assetTotal }"
      column-settings
      storage-key="vork-admin:table:assets"
      actions-width="248px"
      @page-change="assetPageIndex = $event"
    >
      <template #empty>
        <div class="py-8">
          <p v-if="assetsQuery.isPending.value" class="text-muted-foreground" role="status">
            正在加载图床资源…
          </p>
          <div v-else-if="assetsQuery.isError.value" role="alert">
            <p>图床资源加载失败</p>
            <v-button class="mt-4" variant="outline" size="sm" @click="assetsQuery.refetch()"
              >重新加载</v-button
            >
          </div>
          <template v-else-if="!assetsConfigured">
            <h2 class="text-base font-semibold">尚未连接 vork-assets 图床</h2>
            <p class="text-muted-foreground mt-2 text-sm">
              服务端未配置 <code>VORK_ASSETS_BASE_URL</code> 或
              <code>VORK_ASSETS_TOKEN</code>。配置完成后即可在此统一管理图床资源。
            </p>
          </template>
          <template v-else-if="!assetTotal && !hasAssetFilters">
            <h2 class="text-base font-semibold">图床里还没有资源</h2>
            <p class="text-muted-foreground mt-2 text-sm">
              上传图片或静态文件到独立图床，生成稳定的 CDN 链接。
            </p>
            <v-button
              v-if="canWrite"
              variant="primary"
              class="mt-5"
              size="sm"
              @click="openAssetUpload"
              >上传到图床</v-button
            >
          </template>
          <template v-else>
            <p>没有匹配的图床资源</p>
            <p class="text-muted-foreground mt-2 text-sm">
              试试调整关键词、路径前缀或可见性筛选条件。
            </p>
          </template>
        </div>
      </template>
    </data-table>
  </list-frame>

  <form-dialog
    :open="assetUploading"
    title="上传到 vork-assets 图床"
    description="支持一次选择多个文件。指定 Key 时仅允许单文件上传；默认公开访问。"
    wide
    @update:open="assetUploading = $event"
  >
    <v-file-dropzone
      :accept="FILE_ACCEPT"
      :max-size-bytes="FILE_MAX_BYTES"
      multiple
      title="拖拽文件到此，或点击选择"
      hint="允许常见图片、SVG、PDF、Markdown、HTML、音视频等，单文件最大 20 MiB"
      @select="handleAssetSelect"
      @error="assetUploadErrors = [$event]"
    />
    <p v-if="assetSelectedFiles.length" class="text-muted-foreground text-sm">
      已选择 {{ assetSelectedFiles.length }} 个文件：{{
        assetSelectedFiles.map((file) => file.name).join('、')
      }}
    </p>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      目录前缀（folder）
      <v-input v-model="assetUploadForm.folder" placeholder="例如 img、blog-profile、images" />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      自定义对象 Key（可选）
      <v-input
        v-model="assetUploadForm.key"
        :disabled="assetSelectedFiles.length > 1"
        placeholder="例如 images/jev/start.png，仅单文件可填"
      />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      可见性
      <form-select
        v-model="assetUploadForm.visibility"
        :options="[
          { label: '公开（CDN 直链）', value: 'public' },
          { label: '私有（受控访问）', value: 'private' },
        ]"
      />
    </label>
    <ul
      v-if="assetUploadErrors.length"
      class="text-destructive list-disc pl-5 text-sm"
      role="alert"
    >
      <li v-for="item in assetUploadErrors" :key="item">{{ item }}</li>
    </ul>
    <template #cancel>
      <v-button variant="outline" type="button">取消</v-button>
    </template>
    <template #submit>
      <v-button
        variant="primary"
        type="button"
        :loading="assetUploadBusy"
        @click="submitAssetUpload"
        >开始上传</v-button
      >
    </template>
  </form-dialog>

  <confirmation-dialog :state="confirmation" @resolve="resolveConfirmation" />
</template>

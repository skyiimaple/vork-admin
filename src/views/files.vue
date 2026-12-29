<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { ColumnDef } from '@tanstack/vue-table'
import { computed, h, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { VButton, VFileDropzone, VInput, VSegmented, useToast } from 'vork-ui'
import {
  deleteAdminAsset,
  deleteAdminFile,
  listAdminAssets,
  listAdminFileGroups,
  listAdminFiles,
  updateAdminFile,
  uploadAdminAsset,
  uploadAdminFile,
} from '@/api/files'
import { errorMessage } from '@/api/client'
import type { AssetsObjectRecord, AssetsVisibility, FileObject, FileVisibility } from '@/api/types'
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
import {
  FILE_ACCEPT,
  FILE_MAX_BYTES,
  formatFileSize,
  validateUploadFile,
  visibilityLabel,
} from '@/utils/files'
import { formatShanghai } from '@/utils/time'

const { confirmation, requestConfirmation, resolveConfirmation } = useConfirmation()
const auth = useAuthStore()
const router = useRouter()
const toast = useToast()
const queryClient = useQueryClient()

const source = ref<'assets' | 'legacy'>('assets')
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

// --- vork-assets state ---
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
  enabled: computed(() => source.value === 'assets'),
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
        h('span', { class: 'truncate font-medium', title: item.originalName }, item.originalName),
      ])
    },
  },
  {
    accessorKey: 'key',
    header: 'Key / 路径',
    cell: ({ row }) =>
      h(
        'span',
        { class: 'text-muted-foreground block max-w-[280px] truncate font-mono text-xs' },
        row.original.key,
      ),
  },
  {
    id: 'biz',
    header: '业务归属',
    cell: ({ row }) => {
      const { bizType, bizId } = row.original
      const text = [bizType, bizId].filter(Boolean).join(' / ')
      return h('span', { class: 'text-muted-foreground text-xs' }, text || '—')
    },
  },
  {
    accessorKey: 'sizeBytes',
    header: '大小',
    cell: ({ row }) => formatFileSize(row.original.sizeBytes),
  },
  {
    accessorKey: 'visibility',
    header: '可见性',
    cell: ({ row }) =>
      h(StatusBadge, {
        label: row.original.visibility === 'public' ? '公开' : '私有',
        active: row.original.visibility === 'public',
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

// --- legacy file library state ---
const uploading = ref(false)
const uploadBusy = ref(false)
const editing = ref<FileObject | null>(null)
const pageIndex = ref(1)
const keyword = ref('')
const folder = ref('ALL')
const visibility = ref<'ALL' | FileVisibility>('ALL')
const selectedFiles = ref<File[]>([])
const uploadErrors = ref<string[]>([])
const uploadForm = reactive({
  folder: '',
  relativePath: '',
  visibility: 'HIDDEN' as FileVisibility,
})
const editForm = reactive({
  name: '',
  folder: '',
  relativePath: '',
  visibility: 'HIDDEN' as FileVisibility,
})

const filters = computed(() => ({
  pageIndex: pageIndex.value,
  pageSize,
  q: keyword.value.trim() || undefined,
  folder: folder.value === 'ALL' ? undefined : folder.value,
  visibility: visibility.value === 'ALL' ? undefined : visibility.value,
}))

const filesQuery = useQuery({
  queryKey: computed(() => ['files', filters.value]),
  queryFn: () => listAdminFiles(filters.value),
  enabled: computed(() => source.value === 'legacy'),
})
const groupsQuery = useQuery({
  queryKey: ['files', 'groups'],
  queryFn: listAdminFileGroups,
  enabled: computed(() => source.value === 'legacy'),
})
const rows = computed(() => filesQuery.data.value?.list ?? [])
const total = computed(() => filesQuery.data.value?.total ?? 0)
const hasFilters = computed(
  () => Boolean(keyword.value.trim()) || folder.value !== 'ALL' || visibility.value !== 'ALL',
)
const folderOptions = computed(() => [
  { label: '全部分组', value: 'ALL' },
  ...(groupsQuery.data.value ?? []).map((item) => ({
    label: `${item.folder}（${item.count}）`,
    value: item.folder,
  })),
])

async function refresh() {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['files'] }),
    queryClient.invalidateQueries({ queryKey: ['files', 'groups'] }),
  ])
}

const saveEdit = useMutation({
  mutationFn: () => {
    if (!editing.value) throw new Error('未选择文件')
    return updateAdminFile(editing.value.id, {
      name: editForm.name.trim(),
      folder: editForm.folder.trim() || null,
      relativePath: editForm.relativePath.trim() || null,
      visibility: editForm.visibility,
    })
  },
  onSuccess: async () => {
    editing.value = null
    error.value = ''
    await refresh()
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const toggleVisibility = useMutation({
  mutationFn: (file: FileObject) =>
    updateAdminFile(file.id, {
      visibility: file.visibility === 'PUBLIC' ? 'HIDDEN' : 'PUBLIC',
    }),
  onSuccess: refresh,
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

const removeFile = useMutation({
  mutationFn: (id: number) => deleteAdminFile(id),
  onSuccess: refresh,
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

function openUpload() {
  selectedFiles.value = []
  uploadErrors.value = []
  uploadForm.folder = folder.value === 'ALL' ? '' : folder.value
  uploadForm.relativePath = ''
  uploadForm.visibility = 'HIDDEN'
  uploading.value = true
}

function handleSelect(files: File[]) {
  selectedFiles.value = files
  uploadErrors.value = files
    .map((file) => {
      const reason = validateUploadFile(file)
      return reason ? `${file.name}：${reason}` : ''
    })
    .filter(Boolean)
}

function openEdit(file: FileObject) {
  editing.value = file
  editForm.name = file.name
  editForm.folder = file.folder ?? ''
  editForm.relativePath = file.relativePath ?? ''
  editForm.visibility = file.visibility
}

async function submitUpload() {
  if (!selectedFiles.value.length) {
    uploadErrors.value = ['请选择要上传的文件']
    return
  }
  const localErrors = selectedFiles.value
    .map((file) => {
      const reason = validateUploadFile(file)
      return reason ? `${file.name}：${reason}` : ''
    })
    .filter(Boolean)
  if (localErrors.length) {
    uploadErrors.value = localErrors
    return
  }
  uploadErrors.value = []
  error.value = ''
  uploadBusy.value = true
  const failures: string[] = []
  try {
    for (const file of selectedFiles.value) {
      try {
        await uploadAdminFile({
          file,
          folder: uploadForm.folder.trim() || undefined,
          relativePath:
            selectedFiles.value.length === 1
              ? uploadForm.relativePath.trim() || undefined
              : undefined,
          visibility: uploadForm.visibility,
        })
      } catch (reason) {
        failures.push(`${file.name}：${errorMessage(reason)}`)
      }
    }
    await refresh()
    if (failures.length) {
      uploadErrors.value = failures
      return
    }
    uploading.value = false
  } finally {
    uploadBusy.value = false
  }
}

const columns: ColumnDef<ListFeatures, FileObject>[] = [
  {
    accessorKey: 'name',
    header: '名称',
    cell: ({ row }) =>
      h(
        'button',
        {
          class: 'font-medium text-left hover:underline',
          type: 'button',
          onClick: () => void router.push(`/files/${row.original.id}`),
        },
        row.original.name,
      ),
  },
  {
    accessorKey: 'relativePath',
    header: '路径',
    cell: ({ row }) =>
      h(
        'span',
        { class: 'text-muted-foreground font-mono text-xs' },
        row.original.relativePath || '—',
      ),
  },
  {
    accessorKey: 'extension',
    header: '类型',
    cell: ({ row }) => row.original.extension || row.original.mimeType,
  },
  {
    accessorKey: 'sizeBytes',
    header: '大小',
    cell: ({ row }) => formatFileSize(row.original.sizeBytes),
  },
  {
    accessorKey: 'folder',
    header: '分组',
    cell: ({ row }) => h('span', { class: 'text-muted-foreground' }, row.original.folder || '—'),
  },
  {
    accessorKey: 'visibility',
    header: '可见性',
    cell: ({ row }) =>
      h(StatusBadge, {
        label: visibilityLabel(row.original.visibility),
        active: row.original.visibility === 'PUBLIC',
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
          { label: '预览', onSelect: () => void router.push(`/files/${row.original.id}`) },
          ...(canWrite.value
            ? [
                { label: '编辑', onSelect: () => openEdit(row.original) },
                {
                  label: row.original.visibility === 'PUBLIC' ? '设为隐藏' : '设为公开',
                  onSelect: () => toggleVisibility.mutate(row.original),
                },
                {
                  label: '删除',
                  danger: true,
                  onSelect: async () => {
                    if (!(await requestConfirmation(`删除「${row.original.name}」？`))) return
                    void removeFile.mutateAsync(row.original.id).catch((reason) => {
                      error.value = errorMessage(reason)
                    })
                  },
                },
              ]
            : []),
        ],
      }),
  },
]

const { table } = useClientTable(rows, columns)
table.setPageSize(100)

watch([keyword, folder, visibility], () => {
  pageIndex.value = 1
  table.resetRowSelection()
})

function resetFilters() {
  keyword.value = ''
  folder.value = 'ALL'
  visibility.value = 'ALL'
  pageIndex.value = 1
  table.resetRowSelection()
}

function handleQuery() {
  if (source.value === 'assets') {
    void assetsQuery.refetch()
  } else {
    void filesQuery.refetch()
  }
}

function handleReset() {
  if (source.value === 'assets') {
    resetAssetFilters()
  } else {
    resetFilters()
  }
}
</script>

<template>
  <p
    v-if="error || (source === 'assets' ? assetsQuery.isError.value : filesQuery.isError.value)"
    class="text-destructive mb-3 text-sm"
  >
    {{
      error || errorMessage(source === 'assets' ? assetsQuery.error.value : filesQuery.error.value)
    }}
  </p>

  <list-frame
    :title="source === 'assets' ? 'vork-assets 图床' : '旧文件库（归档）'"
    :description="
      source === 'assets'
        ? '统一管理独立图床中的公开与私有静态资源。'
        : '旧版文件库归档，保留存量文章与历史静态文件引用。'
    "
    fill-height
    @reset="handleReset"
    @query="handleQuery"
  >
    <template #view>
      <v-segmented
        :model-value="source"
        size="sm"
        :options="[
          { label: 'vork-assets 图床', value: 'assets' },
          { label: '旧文件库（归档）', value: 'legacy' },
        ]"
        @update:model-value="source = String($event) === 'legacy' ? 'legacy' : 'assets'"
      />
    </template>

    <template #actions>
      <v-button
        v-if="canWrite && source === 'assets'"
        variant="primary"
        size="sm"
        @click="openAssetUpload"
        >+ 上传到图床</v-button
      >
      <v-button v-else-if="canWrite" variant="primary" size="sm" @click="openUpload"
        >+ 上传到旧库</v-button
      >
    </template>

    <template #filters>
      <template v-if="source === 'assets'">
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
      <template v-else>
        <v-input
          v-model="keyword"
          size="sm"
          class="w-full"
          placeholder="搜索名称或路径…"
          aria-label="关键词"
          clearable
        />
        <form-select
          v-model="folder"
          size="sm"
          class="w-full"
          aria-label="文件分组"
          :options="folderOptions"
        />
        <form-select
          v-model="visibility"
          size="sm"
          class="w-full"
          aria-label="可见性"
          :options="[
            { label: '全部可见性', value: 'ALL' },
            { label: '公开', value: 'PUBLIC' },
            { label: '隐藏', value: 'HIDDEN' },
          ]"
        />
      </template>
    </template>

    <data-table
      v-if="source === 'assets'"
      :table="assetTable"
      :remote="{ pageIndex: assetPageIndex, pageSize, total: assetTotal }"
      column-settings
      storage-key="vork-admin:table:assets"
      actions-width="208px"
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
            <v-button class="mt-5" variant="outline" size="sm" @click="source = 'legacy'"
              >切换到旧文件库（归档）</v-button
            >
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

    <data-table
      v-else
      :table="table"
      :remote="{ pageIndex, pageSize, total }"
      column-settings
      storage-key="vork-admin:table:files"
      actions-width="208px"
      @page-change="pageIndex = $event"
    >
      <template #empty>
        <div class="py-8">
          <p v-if="filesQuery.isPending.value" class="text-muted-foreground" role="status">
            正在加载文件…
          </p>
          <div v-else-if="filesQuery.isError.value" role="alert">
            <p>文件加载失败</p>
            <v-button class="mt-4" variant="outline" size="sm" @click="filesQuery.refetch()"
              >重新加载</v-button
            >
          </div>
          <template v-else-if="!total && !hasFilters">
            <h2 class="text-base font-semibold">还没有文件</h2>
            <p class="text-muted-foreground mt-2 text-sm">
              上传 HTML、Markdown、图片等静态文件。新文件默认隐藏。
            </p>
            <v-button v-if="canWrite" variant="primary" class="mt-5" size="sm" @click="openUpload"
              >上传文件</v-button
            >
          </template>
          <template v-else>
            <p>没有匹配的文件</p>
            <p class="text-muted-foreground mt-2 text-sm">
              试试其他关键词，或调整分组和可见性筛选。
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

  <form-dialog
    :open="uploading"
    title="上传到旧文件库"
    description="支持一次选择多个文件。未指定可见性时默认隐藏，不会出现在公开博客。"
    wide
    @update:open="uploading = $event"
  >
    <v-file-dropzone
      :accept="FILE_ACCEPT"
      :max-size-bytes="FILE_MAX_BYTES"
      multiple
      title="拖拽文件到此，或点击选择"
      hint="允许 txt、md、html、pdf、json、css、csv、py、vue、zip、常见图片和 webm/mp4 视频，单文件最大 20 MiB"
      @select="handleSelect"
      @error="uploadErrors = [$event]"
    />
    <p v-if="selectedFiles.length" class="text-muted-foreground text-sm">
      已选择 {{ selectedFiles.length }} 个文件：{{
        selectedFiles.map((file) => file.name).join('、')
      }}
    </p>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      分组
      <v-input v-model="uploadForm.folder" placeholder="例如 learning，可留空" />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      相对路径
      <v-input
        v-model="uploadForm.relativePath"
        :disabled="selectedFiles.length > 1"
        placeholder="例如 learning/labs/README.md，仅单文件可填"
      />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      可见性
      <form-select
        v-model="uploadForm.visibility"
        :options="[
          { label: '隐藏', value: 'HIDDEN' },
          { label: '公开', value: 'PUBLIC' },
        ]"
      />
    </label>
    <ul v-if="uploadErrors.length" class="text-destructive list-disc pl-5 text-sm" role="alert">
      <li v-for="item in uploadErrors" :key="item">{{ item }}</li>
    </ul>
    <template #cancel>
      <v-button variant="outline" type="button">取消</v-button>
    </template>
    <template #submit>
      <v-button variant="primary" type="button" :loading="uploadBusy" @click="submitUpload"
        >开始上传</v-button
      >
    </template>
  </form-dialog>

  <form-dialog
    :open="Boolean(editing)"
    title="编辑文件"
    description="可修改名称、分组、相对路径和是否在公开博客展示。"
    @update:open="(open) => !open && (editing = null)"
  >
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      名称
      <v-input v-model="editForm.name" />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      分组
      <v-input v-model="editForm.folder" placeholder="可留空" />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      相对路径
      <v-input v-model="editForm.relativePath" placeholder="可留空" />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      可见性
      <form-select
        v-model="editForm.visibility"
        :options="[
          { label: '隐藏', value: 'HIDDEN' },
          { label: '公开', value: 'PUBLIC' },
        ]"
      />
    </label>
    <template #cancel>
      <v-button variant="outline" type="button">取消</v-button>
    </template>
    <template #submit>
      <v-button
        variant="primary"
        type="button"
        :disabled="saveEdit.isPending.value"
        @click="saveEdit.mutate()"
        >保存</v-button
      >
    </template>
  </form-dialog>
  <confirmation-dialog :state="confirmation" @resolve="resolveConfirmation" />
</template>

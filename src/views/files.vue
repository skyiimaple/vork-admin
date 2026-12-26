<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { ColumnDef } from '@tanstack/vue-table'
import { computed, h, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { VButton, VFileDropzone, VInput } from 'vork-ui'
import {
  deleteAdminFile,
  listAdminFileGroups,
  listAdminFiles,
  updateAdminFile,
  uploadAdminFile,
} from '@/api/files'
import { errorMessage } from '@/api/client'
import type { FileObject, FileVisibility } from '@/api/types'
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
const queryClient = useQueryClient()
const error = ref('')
const uploading = ref(false)
const uploadBusy = ref(false)
const editing = ref<FileObject | null>(null)
const pageIndex = ref(1)
const pageSize = 20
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

const canWrite = computed(() => auth.can('file:write'))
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
})
const groupsQuery = useQuery({
  queryKey: ['files', 'groups'],
  queryFn: listAdminFileGroups,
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
</script>

<template>
  <p v-if="filesQuery.isError.value || error" class="text-destructive mb-3 text-sm">
    {{ error || errorMessage(filesQuery.error.value) }}
  </p>
  <list-frame
    title="文件库"
    description="上传静态文件和图片。文件默认隐藏，公开后才会出现在博客。"
    fill-height
    @reset="resetFilters"
    @query="filesQuery.refetch()"
  >
    <template #actions>
      <v-button v-if="canWrite" variant="primary" size="sm" @click="openUpload"
        >+ 上传文件</v-button
      >
    </template>
    <template #filters>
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
    <data-table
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
    :open="uploading"
    title="上传文件"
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

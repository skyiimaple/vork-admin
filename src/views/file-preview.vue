<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { VButton } from 'vork-ui'
import { fetchAdminFileContent, getAdminFile, updateAdminFile } from '@/api/files'
import { apiBase, errorMessage } from '@/api/client'
import StatusBadge from '@/components/status-badge.vue'
import { useAuthStore } from '@/stores/auth-store'
import { formatFileSize, previewKind, visibilityLabel } from '@/utils/files'
import { renderMarkdown } from '@/utils/markdown'
import { formatShanghai } from '@/utils/time'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const queryClient = useQueryClient()
const error = ref('')
const textContent = ref('')
const htmlContent = ref('')
const objectUrl = ref('')
const canWrite = computed(() => auth.can('file:write'))
const fileId = computed(() => Number(route.params.id))

const fileQuery = useQuery({
  queryKey: computed(() => ['files', fileId.value]),
  queryFn: () => getAdminFile(fileId.value),
  enabled: computed(() => Number.isSafeInteger(fileId.value) && fileId.value > 0),
})
const file = computed(() => fileQuery.data.value ?? null)
const kind = computed(() => (file.value ? previewKind(file.value.extension) : 'download'))

function revokeObjectUrl() {
  if (objectUrl.value) {
    URL.revokeObjectURL(objectUrl.value)
    objectUrl.value = ''
  }
}

async function loadPreview() {
  revokeObjectUrl()
  textContent.value = ''
  htmlContent.value = ''
  error.value = ''
  if (!file.value) return
  try {
    const content = await fetchAdminFileContent(file.value.id)
    if (
      kind.value === 'image' ||
      kind.value === 'video' ||
      kind.value === 'pdf' ||
      kind.value === 'download'
    ) {
      objectUrl.value = URL.createObjectURL(content.blob)
      return
    }
    const text = await content.blob.text()
    if (kind.value === 'html') htmlContent.value = withLibraryBase(file.value, text)
    else textContent.value = text
  } catch (reason) {
    error.value = errorMessage(reason)
  }
}

watch(
  file,
  () => {
    void loadPreview()
  },
  { immediate: true },
)

onUnmounted(revokeObjectUrl)

const toggleVisibility = useMutation({
  mutationFn: () => {
    if (!file.value) throw new Error('文件不存在')
    return updateAdminFile(file.value.id, {
      visibility: file.value.visibility === 'PUBLIC' ? 'HIDDEN' : 'PUBLIC',
    })
  },
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['files'] })
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

function downloadFile() {
  if (!file.value || !objectUrl.value) return
  const link = document.createElement('a')
  link.href = objectUrl.value
  link.download = file.value.name
  link.click()
}

const markdownHtml = computed(() =>
  kind.value === 'markdown' ? renderMarkdown(textContent.value) : '',
)

function withLibraryBase(
  current: { visibility: string; relativePath: string | null },
  html: string,
) {
  if (current.visibility !== 'PUBLIC' || !current.relativePath) return html
  const directory = current.relativePath.split('/').slice(0, -1).join('/')
  const encoded = directory
    .split('/')
    .filter(Boolean)
    .map((part) => encodeURIComponent(part))
    .join('/')
  const href = `${apiBase()}/api/v1/library/${encoded ? `${encoded}/` : ''}`
  if (/<base\s/i.test(html)) return html
  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head[^>]*>/i, (match) => `${match}<base href="${href}">`)
  }
  return `<base href="${href}">${html}`
}
</script>

<template>
  <div class="file-preview min-w-0 space-y-4">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <v-button variant="ghost" size="sm" @click="router.push('/files')">返回文件库</v-button>
        <h1 class="mt-2 truncate text-xl font-semibold tracking-tight">
          {{ file?.name || '文件预览' }}
        </h1>
        <p class="text-muted-foreground mt-1 text-sm">
          通过后台内容接口读取，不会打开服务器磁盘目录。
        </p>
      </div>
      <div v-if="file" class="flex flex-wrap items-center gap-2">
        <status-badge
          :label="visibilityLabel(file.visibility)"
          :active="file.visibility === 'PUBLIC'"
        />
        <v-button v-if="canWrite" variant="outline" size="sm" @click="toggleVisibility.mutate()">
          {{ file.visibility === 'PUBLIC' ? '设为隐藏' : '设为公开' }}
        </v-button>
        <v-button
          v-if="kind === 'download' && objectUrl"
          variant="outline"
          size="sm"
          @click="downloadFile"
          >下载</v-button
        >
      </div>
    </div>

    <p v-if="fileQuery.isError.value || error" class="text-destructive text-sm" role="alert">
      {{ error || errorMessage(fileQuery.error.value) }}
    </p>
    <p
      v-else-if="!Number.isSafeInteger(fileId) || fileId <= 0"
      class="text-destructive text-sm"
      role="alert"
    >
      文件编号无效
    </p>
    <p v-else-if="fileQuery.isPending.value" class="text-muted-foreground text-sm" role="status">
      正在加载文件…
    </p>

    <dl v-if="file" class="file-preview__meta">
      <div>
        <dt>路径</dt>
        <dd>{{ file.relativePath || '—' }}</dd>
      </div>
      <div>
        <dt>类型</dt>
        <dd>{{ file.extension }} · {{ file.mimeType }}</dd>
      </div>
      <div>
        <dt>大小</dt>
        <dd>{{ formatFileSize(file.sizeBytes) }}</dd>
      </div>
      <div>
        <dt>分组</dt>
        <dd>{{ file.folder || '—' }}</dd>
      </div>
      <div>
        <dt>更新时间</dt>
        <dd>{{ formatShanghai(file.updatedAt) }}</dd>
      </div>
    </dl>

    <div v-if="file && !fileQuery.isPending.value" class="file-preview__stage">
      <img
        v-if="kind === 'image' && objectUrl"
        :src="objectUrl"
        :alt="file.name"
        class="file-preview__image"
      />
      <video
        v-else-if="kind === 'video' && objectUrl"
        :src="objectUrl"
        controls
        class="max-h-[70vh] w-full rounded-lg bg-black"
      />
      <!-- Preview HTML is sanitized via DOMPurify in renderMarkdown. -->
      <!-- eslint-disable vue/no-v-html -->
      <div v-else-if="kind === 'markdown'" class="preview-md" v-html="markdownHtml" />
      <!-- eslint-enable vue/no-v-html -->
      <pre v-else-if="kind === 'text'" class="file-preview__text">{{ textContent }}</pre>
      <iframe
        v-else-if="kind === 'html'"
        class="file-preview__frame"
        sandbox="allow-scripts allow-downloads"
        :srcdoc="htmlContent"
        title="HTML 预览"
      />
      <iframe
        v-else-if="kind === 'pdf' && objectUrl"
        class="file-preview__frame"
        :src="objectUrl"
        title="PDF 预览"
      />
      <div v-else class="file-preview__download">
        <p>该类型不支持内嵌预览，可通过后台内容接口下载。</p>
        <v-button v-if="objectUrl" variant="primary" size="sm" @click="downloadFile"
          >下载文件</v-button
        >
      </div>
    </div>
  </div>
</template>

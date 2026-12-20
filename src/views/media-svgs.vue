<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, reactive, ref } from 'vue'
import {
  VBadge,
  VButton,
  VCard,
  VEmptyState,
  VFileDropzone,
  VFilterPills,
  VInput,
  VMotionSvg,
  VSegmented,
  VTextarea,
  useToast,
} from 'vork-ui'
import { errorMessage } from '@/api/client'
import {
  createAdminSvg,
  deleteAdminSvg,
  listAdminSvgs,
  type MediaSvgDetail,
  updateAdminSvg,
} from '@/api/media-svgs'
import ConfirmationDialog from '@/components/confirmation-dialog.vue'
import FormDialog from '@/components/form-dialog.vue'
import { useConfirmation } from '@/composables/use-confirmation'

const toast = useToast()
const queryClient = useQueryClient()
const { confirmation, requestConfirmation, resolveConfirmation } = useConfirmation()

const categoryFilter = ref('ALL')
const searchKeyword = ref('')
const previewSurface = ref<'light' | 'dark'>('light')

const svgsQuery = useQuery({
  queryKey: ['media-svgs', 'admin'],
  queryFn: () => listAdminSvgs(),
})

const allSvgs = computed(() => svgsQuery.data.value ?? [])

const categoryOptions = computed(() => {
  const counts = new Map<string, number>()
  for (const item of allSvgs.value) {
    counts.set(item.category, (counts.get(item.category) ?? 0) + 1)
  }
  return [
    { label: '全部分类', value: 'ALL', count: allSvgs.value.length },
    ...Array.from(counts.entries()).map(([cat, count]) => ({
      label: cat,
      value: cat,
      count,
    })),
  ]
})

const filteredSvgs = computed(() => {
  const needle = searchKeyword.value.trim().toLowerCase()
  return allSvgs.value.filter((item) => {
    if (categoryFilter.value !== 'ALL' && item.category !== categoryFilter.value) return false
    if (!needle) return true
    return `${item.code} ${item.title} ${item.category}`.toLowerCase().includes(needle)
  })
})

const modalOpen = ref(false)
const editing = ref<MediaSvgDetail | null>(null)
const form = reactive({
  code: '',
  title: '',
  category: 'diagram',
  svgMarkup: '',
})

function openModal(item: MediaSvgDetail | null) {
  editing.value = item
  form.code = item?.code ?? ''
  form.title = item?.title ?? ''
  form.category = item?.category ?? 'diagram'
  form.svgMarkup =
    item?.sanitizedSvg ??
    '<svg viewBox="0 0 240 80" width="240" height="80" xmlns="http://www.w3.org/2000/svg">\n  <rect x="8" y="12" width="224" height="56" rx="12" fill="none" stroke="currentColor" stroke-width="2" />\n  <circle cx="40" cy="40" r="10" fill="#f97316">\n    <animate attributeName="cx" values="40;200;40" dur="3s" repeatCount="indefinite" />\n  </circle>\n</svg>'
  modalOpen.value = true
}

function normalizeSvgCode(filename: string): string {
  const base = filename
    .replace(/\.svg$/i, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return base.length >= 2 ? base.slice(0, 60) : `svg-${Date.now().toString(36)}`
}

async function handleDropFiles(files: File[]) {
  const file = files[0]
  if (!file) return
  try {
    const content = await file.text()
    form.svgMarkup = content
    if (!editing.value && !form.code.trim()) {
      form.code = normalizeSvgCode(file.name)
    }
    if (!form.title.trim()) {
      form.title = file.name.replace(/\.svg$/i, '')
    }
    toast.info(`已读取 ${file.name}`)
  } catch {
    toast.error('读取 SVG 文件失败')
  }
}

const saveMutation = useMutation({
  mutationFn: () => {
    if (editing.value) {
      return updateAdminSvg(editing.value.id, {
        title: form.title.trim(),
        category: form.category.trim() || 'general',
        svgMarkup: form.svgMarkup,
      })
    }
    return createAdminSvg({
      code: form.code.trim().toLowerCase(),
      title: form.title.trim(),
      category: form.category.trim() || 'general',
      svgMarkup: form.svgMarkup,
    })
  },
  onSuccess: async () => {
    modalOpen.value = false
    toast.success(editing.value ? 'SVG 动图已更新' : 'SVG 动图已入库')
    await queryClient.invalidateQueries({ queryKey: ['media-svgs'] })
  },
  onError: (reason) => {
    toast.error(errorMessage(reason))
  },
})

async function removeSvg(item: MediaSvgDetail) {
  if (!(await requestConfirmation(`删除 SVG 动图「${item.title}」(${item.code})？`))) return
  try {
    await deleteAdminSvg(item.id)
    toast.success('SVG 动图已删除')
    await queryClient.invalidateQueries({ queryKey: ['media-svgs'] })
  } catch (reason) {
    toast.error(errorMessage(reason))
  }
}

async function copyDirective(code: string) {
  const snippet = `::motion-svg[${code}]`
  try {
    await navigator.clipboard.writeText(snippet)
    toast.success(`已复制 ${snippet}`)
  } catch {
    toast.error('复制失败，请手动复制编码')
  }
}

const stageStyle = computed(() =>
  previewSurface.value === 'dark'
    ? { background: '#0d1117', color: '#e6edf3', borderColor: '#30363d' }
    : { background: '#f7f5f2', color: '#18181b', borderColor: '#dfd8ce' },
)
</script>

<template>
  <div class="min-w-0 space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold tracking-tight">SVG 动图库</h1>
        <p class="text-muted-foreground mt-1 text-sm">
          上传并安全消毒动画 SVG 资产，在博客或文章 Markdown 中通过
          <code class="font-mono">::motion-svg[code]</code> 引用。
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <v-segmented
          :model-value="previewSurface"
          size="sm"
          :options="[
            { label: '浅色画布', value: 'light', icon: 'sun' },
            { label: '深色画布', value: 'dark', icon: 'moon' },
          ]"
          @update:model-value="previewSurface = String($event) as 'light' | 'dark'"
        />
        <v-button variant="primary" size="sm" icon="plus" @click="openModal(null)">
          上传 / 新建 SVG
        </v-button>
      </div>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-3">
      <v-filter-pills
        :model-value="categoryFilter"
        :options="categoryOptions"
        @update:model-value="categoryFilter = String($event)"
      />
      <div class="w-56">
        <v-input
          v-model="searchKeyword"
          size="sm"
          prefix-icon="search"
          placeholder="搜索编码或标题…"
          clearable
        />
      </div>
    </div>

    <p v-if="svgsQuery.isError.value" class="text-destructive text-sm" role="alert">
      {{ errorMessage(svgsQuery.error.value) }}
    </p>

    <v-empty-state
      v-if="!svgsQuery.isPending.value && !filteredSvgs.length"
      icon="sparkles"
      title="暂无匹配的 SVG 动图"
      description="拖拽或粘贴一段动画 SVG（支持 CSS @keyframes 与 SMIL <animate>），消毒后可在全站安全复用。"
    >
      <template #action>
        <v-button variant="primary" size="sm" icon="plus" @click="openModal(null)">
          上传第一个动图
        </v-button>
      </template>
    </v-empty-state>

    <div v-else class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <v-card v-for="item in filteredSvgs" :key="item.id" hoverable>
        <div
          class="mb-3 flex h-44 items-center justify-center overflow-hidden rounded-lg border p-3 transition-colors"
          :style="stageStyle"
        >
          <v-motion-svg
            :markup="item.sanitizedSvg"
            :label="item.title"
            width="100%"
            height="100%"
          />
        </div>

        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <h2 class="truncate text-sm font-semibold">{{ item.title }}</h2>
            <p class="text-muted-foreground mt-1 truncate font-mono text-xs">
              ::motion-svg[{{ item.code }}]
            </p>
          </div>
          <v-badge variant="accent">{{ item.category }}</v-badge>
        </div>

        <template #footer>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <v-button variant="outline" size="sm" icon="copy" @click="copyDirective(item.code)">
              复制引用语法
            </v-button>
            <div class="flex items-center gap-1.5">
              <v-button variant="ghost" size="sm" icon="pencil" @click="openModal(item)">
                编辑
              </v-button>
              <v-button variant="ghost" size="sm" icon="trash-2" @click="removeSvg(item)" />
            </div>
          </div>
        </template>
      </v-card>
    </div>

    <form-dialog
      :open="modalOpen"
      :title="editing ? '编辑 SVG 动图' : '上传 / 新建 SVG 动图'"
      description="服务端与前端双重白名单消毒，并隔离 DOM ID 与 @keyframes 作用域。"
      wide
      @update:open="modalOpen = $event"
    >
      <v-file-dropzone
        accept=".svg,image/svg+xml"
        title="拖拽 .svg 文件到此，或点击选择文件"
        hint="自动读取 SVG 源码并填入下方编辑器，支持内联 CSS 动画与 SMIL"
        @select="handleDropFiles"
        @error="toast.error($event)"
      />

      <div class="grid gap-3 sm:grid-cols-3">
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          引用编码 (code)
          <v-input
            v-model="form.code"
            :disabled="Boolean(editing)"
            placeholder="例如 data-flow"
            mono
          />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          展示标题
          <v-input v-model="form.title" placeholder="数据流向示意图" />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          分类
          <v-input v-model="form.category" placeholder="diagram" />
        </label>
      </div>

      <div class="grid gap-3 md:grid-cols-2">
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          SVG 源码
          <v-textarea v-model="form.svgMarkup" :rows="9" mono placeholder="<svg ...>...</svg>" />
        </label>
        <div class="flex flex-col gap-1.5 text-sm font-medium">
          <span>实时预览（已启用消毒与隔离）</span>
          <div
            class="flex min-h-[210px] flex-1 items-center justify-center overflow-hidden rounded-lg border p-3"
            :style="stageStyle"
          >
            <v-motion-svg
              v-if="form.svgMarkup.trim()"
              :markup="form.svgMarkup"
              :label="form.title || 'SVG 预览'"
              width="100%"
              height="180px"
            />
            <span v-else class="text-muted-foreground text-xs">等待输入或上传 SVG</span>
          </div>
        </div>
      </div>

      <template #cancel>
        <v-button variant="outline">取消</v-button>
      </template>
      <template #submit>
        <v-button
          variant="primary"
          :loading="saveMutation.isPending.value"
          @click="saveMutation.mutate()"
        >
          {{ editing ? '保存修改' : '确认入库' }}
        </v-button>
      </template>
    </form-dialog>

    <confirmation-dialog :state="confirmation" @resolve="resolveConfirmation" />
  </div>
</template>

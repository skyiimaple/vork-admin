<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  VBadge,
  VButton,
  VDrawer,
  VEmptyState,
  VInput,
  VMotionSvg,
  VTextarea,
  useToast,
} from 'vork-ui'
import { createAdminVorkClient } from '@/api/ai-gateway'
import { api, errorMessage } from '@/api/client'
import type { Post, PostInput } from '@/api/types'
import FormDialog from '@/components/form-dialog.vue'
import { extractMarkdownToc, parseMarkdownSegments } from '@/utils/markdown'
import { parseTags, suggestSlug } from '@/utils/slug'

interface DraftSnapshot {
  title: string
  slug: string
  summary: string
  bodyMarkdown: string
  category: string
  tags: string
  savedAt: string
}

const route = useRoute()
const router = useRouter()
const toast = useToast()
const queryClient = useQueryClient()
const vork = createAdminVorkClient()

const editing = computed(() => route.params.id != null)
const draftStorageKey = computed(
  () => `vork-admin:draft:${editing.value ? String(route.params.id) : 'new'}`,
)

const error = ref('')
const notice = ref('')
const showMeta = ref(false)
const tocOpen = ref(false)
const svgPickerOpen = ref(false)
const aiGenerating = ref(false)
const pendingDraft = ref<DraftSnapshot | null>(null)
const suppressDraftSave = ref(false)
let draftTimer: ReturnType<typeof setTimeout> | null = null

const form = reactive({
  slug: '',
  title: '',
  summary: '',
  bodyMarkdown: '',
  category: '笔记',
  tags: '',
  status: 'DRAFT' as Post['status'],
})

const loaded = useQuery({
  queryKey: computed(() => ['post', route.params.id]),
  enabled: computed(() => editing.value),
  queryFn: () => api<Post>(`/api/v1/admin/posts/${String(route.params.id)}`),
})

const svgCatalogQuery = useQuery({
  queryKey: ['media-svgs', 'public'],
  queryFn: () => vork.media.listSvgs(),
})

const svgCache = reactive<Record<string, string>>({})

async function loadSvgMarkup(code: string): Promise<string> {
  if (svgCache[code]) return svgCache[code]
  const detail = await vork.media.getSvg(code)
  svgCache[code] = detail.sanitizedSvg
  return detail.sanitizedSvg
}

function readLocalDraft(): DraftSnapshot | null {
  try {
    const raw = localStorage.getItem(draftStorageKey.value)
    if (!raw) return null
    return JSON.parse(raw) as DraftSnapshot
  } catch {
    return null
  }
}

function clearLocalDraft() {
  try {
    localStorage.removeItem(draftStorageKey.value)
  } catch {
    // Ignore storage failures
  }
  pendingDraft.value = null
}

function restoreLocalDraft() {
  const draft = pendingDraft.value
  if (!draft) return
  suppressDraftSave.value = true
  form.title = draft.title
  form.slug = draft.slug
  form.summary = draft.summary
  form.bodyMarkdown = draft.bodyMarkdown
  form.category = draft.category
  form.tags = draft.tags
  pendingDraft.value = null
  notice.value = '已恢复本地草稿'
  setTimeout(() => {
    suppressDraftSave.value = false
  }, 50)
}

watch(
  () => loaded.data.value,
  (post) => {
    if (!post) return
    suppressDraftSave.value = true
    form.slug = post.slug
    form.title = post.title
    form.summary = post.summary
    form.bodyMarkdown = post.bodyMarkdown
    form.category = post.category
    form.tags = post.tags.join(', ')
    form.status = post.status
    notice.value = ''
    const draft = readLocalDraft()
    if (draft && draft.bodyMarkdown !== post.bodyMarkdown) {
      pendingDraft.value = draft
    } else {
      pendingDraft.value = null
    }
    setTimeout(() => {
      suppressDraftSave.value = false
    }, 50)
  },
  { immediate: true },
)

watch(
  () => route.fullPath,
  () => {
    if (editing.value) return
    suppressDraftSave.value = true
    form.slug = ''
    form.title = typeof route.query.title === 'string' ? route.query.title : ''
    form.summary = ''
    form.bodyMarkdown = ''
    form.category = '笔记'
    form.tags = ''
    form.status = route.query.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT'
    notice.value = ''
    error.value = ''
    const draft = readLocalDraft()
    pendingDraft.value = draft && (draft.title || draft.bodyMarkdown) ? draft : null
    setTimeout(() => {
      suppressDraftSave.value = false
    }, 50)
  },
  { immediate: true },
)

watch(
  () => [form.title, form.slug, form.summary, form.bodyMarkdown, form.category, form.tags],
  () => {
    if (suppressDraftSave.value) return
    if (draftTimer) clearTimeout(draftTimer)
    draftTimer = setTimeout(() => {
      try {
        const snapshot: DraftSnapshot = {
          title: form.title,
          slug: form.slug,
          summary: form.summary,
          bodyMarkdown: form.bodyMarkdown,
          category: form.category,
          tags: form.tags,
          savedAt: new Date().toISOString(),
        }
        localStorage.setItem(draftStorageKey.value, JSON.stringify(snapshot))
      } catch {
        // Ignore storage failures
      }
    }, 600)
  },
)

onUnmounted(() => {
  if (draftTimer) clearTimeout(draftTimer)
})

const previewSegments = computed(() =>
  parseMarkdownSegments(form.bodyMarkdown || `# ${form.title || '未命名'}`),
)
const tocItems = computed(() => extractMarkdownToc(form.bodyMarkdown))
const charCount = computed(() => form.bodyMarkdown.replace(/\s+/g, '').length)

function payload(status: Post['status']): PostInput {
  const title = form.title.trim() || '未命名文章'
  const slug = form.slug.trim() || suggestSlug(title) || `note-${Date.now().toString(36)}`
  form.slug = slug
  form.title = title
  return {
    slug,
    title,
    summary: form.summary.trim() || title,
    bodyMarkdown: form.bodyMarkdown,
    category: form.category.trim() || '笔记',
    tags: parseTags(form.tags),
    status,
  }
}

const save = useMutation({
  mutationFn: async (status: Post['status']) => {
    const body = payload(status)
    if (editing.value) {
      return api<Post>(`/api/v1/admin/posts/${String(route.params.id)}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      })
    }
    return api<Post>('/api/v1/admin/posts', { method: 'POST', body: JSON.stringify(body) })
  },
  onSuccess: async (post, status) => {
    form.status = status
    clearLocalDraft()
    notice.value = status === 'PUBLISHED' ? '已发布 · 刚刚' : '已保存 · 刚刚'
    error.value = ''
    await queryClient.invalidateQueries({ queryKey: ['posts'] })
    if (!editing.value) await router.replace(`/articles/${post.id}/edit`)
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

function insertSvgDirective(code: string) {
  const snippet = `\n\n::motion-svg[${code}]\n\n`
  form.bodyMarkdown = `${form.bodyMarkdown.trimEnd()}${snippet}`
  svgPickerOpen.value = false
  toast.success(`已插入 ::motion-svg[${code}]`)
}

async function generateSummaryAndTags() {
  if (!form.bodyMarkdown.trim() && !form.title.trim()) {
    toast.warning('请先输入文章标题或正文')
    return
  }
  aiGenerating.value = true
  try {
    const catalog = await vork.ai.catalog()
    const targetPlatform = catalog.find((p) => p.accounts.length > 0)
    if (!targetPlatform || !targetPlatform.accounts[0]) {
      toast.warning('尚未配置可用 AI 平台和账号，请前往 AI 平台中心添加')
      return
    }
    const res = await vork.ai.invoke({
      platformCode: targetPlatform.code,
      accountCode: targetPlatform.accounts[0].accountCode,
      systemPrompt:
        '你是专业中文技术编辑。请根据用户文章生成一段简明中文摘要（不超过80字）和3到5个标签，仅返回 JSON：{"summary":"...","tags":["..."]}',
      messages: [
        {
          role: 'user',
          content: `标题：${form.title || '无标题'}\n正文：\n${form.bodyMarkdown.slice(0, 4000)}`,
        },
      ],
      responseFormat: 'json',
      callerApp: 'admin-article-editor',
    })
    const match = /\{[\s\S]*\}/.exec(res.content)
    const parsed = match ? (JSON.parse(match[0]) as { summary?: string; tags?: string[] }) : null
    if (parsed?.summary) form.summary = parsed.summary
    if (Array.isArray(parsed?.tags) && parsed.tags.length) {
      form.tags = parsed.tags.join(', ')
    }
    showMeta.value = true
    toast.success(`已使用 ${targetPlatform.name} 生成摘要与标签`)
  } catch (reason) {
    toast.error(errorMessage(reason))
  } finally {
    aiGenerating.value = false
  }
}
</script>

<template>
  <div class="editor-toolbar shrink-0">
    <v-button variant="ghost" size="sm" type="button" @click="router.push('/articles')">
      ← 返回
    </v-button>
    <div class="min-w-0 flex-1">
      <v-input v-model="form.title" aria-label="文章标题" placeholder="无标题" />
    </div>
    <span class="text-muted-foreground hidden text-sm sm:inline">
      {{ notice || (loaded.isFetching.value ? '读取中' : '未保存') }}
    </span>
    <v-button
      variant="outline"
      size="sm"
      type="button"
      :disabled="save.isPending.value"
      @click="save.mutate('DRAFT')"
    >
      存草稿
    </v-button>
    <v-button
      variant="primary"
      size="sm"
      type="button"
      :disabled="save.isPending.value"
      @click="save.mutate('PUBLISHED')"
    >
      发布
    </v-button>
  </div>

  <div
    v-if="pendingDraft"
    class="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-2 text-xs"
    style="background: var(--vk-accent-soft)"
  >
    <span>检测到本地未提交草稿（保存于 {{ pendingDraft.savedAt.slice(11, 19) }}），是否恢复？</span>
    <div class="flex items-center gap-2">
      <v-button variant="primary" size="sm" @click="restoreLocalDraft">恢复本地草稿</v-button>
      <v-button variant="ghost" size="sm" @click="clearLocalDraft">忽略</v-button>
    </div>
  </div>

  <p v-if="error || loaded.isError.value" class="text-destructive px-4 py-2 text-sm">
    {{ error || errorMessage(loaded.error.value) }}
  </p>

  <div class="editor-meta flex-wrap justify-between">
    <div class="flex flex-wrap items-center gap-2">
      <v-button variant="ghost" size="sm" type="button" @click="showMeta = true">
        文章信息
      </v-button>
      <v-button
        variant="outline"
        size="sm"
        icon="sparkles"
        type="button"
        @click="svgPickerOpen = true"
      >
        插入动图
      </v-button>
      <v-button
        variant="outline"
        size="sm"
        icon="brain-circuit"
        type="button"
        :loading="aiGenerating"
        @click="generateSummaryAndTags"
      >
        AI 生成摘要/标签
      </v-button>
    </div>
    <div class="flex items-center gap-2">
      <span class="text-muted-foreground text-xs">{{ charCount }} 字</span>
      <v-button variant="ghost" size="sm" icon="list-checks" @click="tocOpen = true">
        大纲 ({{ tocItems.length }})
      </v-button>
    </div>
  </div>

  <form-dialog :open="showMeta" title="文章信息" wide @update:open="showMeta = $event">
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      标识
      <v-input v-model="form.slug" placeholder="小写英文和连字符" />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      分类
      <v-input v-model="form.category" placeholder="分类" />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      摘要
      <v-input v-model="form.summary" placeholder="摘要" />
    </label>
    <label class="flex flex-col gap-1.5 text-sm font-medium">
      标签
      <v-input v-model="form.tags" placeholder="用逗号分隔" />
    </label>
    <template #submit>
      <v-button variant="primary" type="button" @click="showMeta = false">完成</v-button>
    </template>
  </form-dialog>

  <form-dialog
    :open="svgPickerOpen"
    title="插入 SVG 动图"
    description="选择媒体库中的动图资产，点击后将在正文末尾追加 ::motion-svg[code] 指令。"
    wide
    @update:open="svgPickerOpen = $event"
  >
    <v-empty-state
      v-if="!(svgCatalogQuery.data.value ?? []).length"
      icon="sparkles"
      title="动图库暂无资产"
      description="请先前往「内容 · SVG 动图库」上传或新建动画 SVG。"
    />
    <div v-else class="grid max-h-[380px] gap-3 overflow-y-auto sm:grid-cols-2">
      <div
        v-for="svg in svgCatalogQuery.data.value ?? []"
        :key="svg.id"
        class="bg-card flex flex-col gap-2 rounded-lg border p-3"
      >
        <div
          class="bg-muted/40 flex h-28 items-center justify-center overflow-hidden rounded border p-2"
        >
          <v-motion-svg
            :code="svg.code"
            :loader="loadSvgMarkup"
            :label="svg.title"
            width="100%"
            height="100%"
          />
        </div>
        <div class="flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="truncate text-sm font-medium">{{ svg.title }}</div>
            <div class="text-muted-foreground truncate font-mono text-xs">{{ svg.code }}</div>
          </div>
          <v-button variant="primary" size="sm" @click="insertSvgDirective(svg.code)">
            插入
          </v-button>
        </div>
      </div>
    </div>
    <template #cancel>
      <v-button variant="outline">关闭</v-button>
    </template>
  </form-dialog>

  <v-drawer
    :open="tocOpen"
    side="right"
    size="sm"
    title="文章大纲"
    description="根据 Markdown 中的 # / ## / ### 标题实时提取。"
    @update:open="tocOpen = $event"
  >
    <div v-if="!tocItems.length" class="text-muted-foreground py-6 text-center text-sm">
      正文中尚未包含标题（# / ## / ###）
    </div>
    <ul v-else class="space-y-2 text-sm">
      <li
        v-for="(item, idx) in tocItems"
        :key="`${item.id}-${idx}`"
        class="flex items-center gap-2"
        :style="{ paddingLeft: `${(item.level - 1) * 14}px` }"
      >
        <v-badge variant="neutral">H{{ item.level }}</v-badge>
        <span class="truncate">{{ item.text }}</span>
      </li>
    </ul>
  </v-drawer>

  <div class="editor-panes">
    <section class="editor-source">
      <div class="editor-label">Markdown</div>
      <div class="min-h-0 flex-1 overflow-auto p-4">
        <v-textarea v-model="form.bodyMarkdown" aria-label="Markdown 正文" mono :rows="22" />
      </div>
    </section>
    <section class="editor-preview">
      <div class="editor-label">预览（支持 ::motion-svg[code]）</div>
      <div class="preview-md min-h-0 flex-1 space-y-4 overflow-auto">
        <template v-for="(seg, idx) in previewSegments" :key="idx">
          <!-- Preview HTML segments are sanitized via DOMPurify in renderMarkdown. -->
          <!-- eslint-disable vue/no-v-html -->
          <div v-if="seg.kind === 'html'" v-html="seg.html" />
          <!-- eslint-enable vue/no-v-html -->
          <div
            v-else
            class="my-4 flex flex-col items-center justify-center rounded-xl border p-4"
            style="border-color: var(--vk-border); background: var(--vk-bg-elevated)"
          >
            <v-motion-svg
              :code="seg.code"
              :loader="loadSvgMarkup"
              :label="seg.code"
              width="100%"
              height="220px"
            />
            <span class="text-muted-foreground mt-2 font-mono text-xs">
              ::motion-svg[{{ seg.code }}]
            </span>
          </div>
        </template>
      </div>
    </section>
  </div>
</template>

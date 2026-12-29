<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, reactive, ref, watch } from 'vue'
import { VButton, VCard, VInput, VTextarea, useToast } from 'vork-ui'
import { getAdminProfile, updateAdminProfile } from '@/api/blog-cms'
import { errorMessage } from '@/api/client'
import type { BlogProfileRecord } from '@/api/types'
import ProfileImageField from '@/components/profile-image-field.vue'
import { useAuthStore } from '@/stores/auth-store'

const toast = useToast()
const queryClient = useQueryClient()
const auth = useAuthStore()
const error = ref('')
const canUpload = computed(() => auth.can('file:write'))

const DEFAULT_ABOUT_STATUS = '正在打磨 vork 生态'
const DEFAULT_ABOUT_TAGLINE = '喜欢把复杂工程做成顺手、克制、自己每天都想打开的工具。'
const DEFAULT_NOW_UPDATED_AT = '2026-12'
const DEFAULT_NOW_ITEMS = [
  '持续迭代 vork-ui 零依赖组件与动效图标规范',
  '打磨博客、后台与 AI Agent 执行轨迹评测流水线',
  '把常用想法沉淀成小工具与可复用的工程模板',
]
const DEFAULT_PRINCIPLES = [
  {
    title: '零依赖优先',
    description: '能自己掌控的底层绝不堆黑盒，边界清晰比堆功能更长寿。',
  },
  {
    title: '先做给自己用的',
    description: '只有自己每天都在用，才能第一时间感受到别扭和多余。',
  },
  {
    title: '工程可评测，界面要克制',
    description: '不炫技、少噪音，每个交互和 AI 链路都经得起回归验证。',
  },
]
const DEFAULT_ECOSYSTEM_ITEMS = [
  {
    name: 'vork-ui',
    tag: '30+ 组件',
    description: '零第三方 UI 依赖组件与 139+ SVG 图标库，双主题 Token 体系。',
    url: 'https://ui.vorkweb.cn/',
  },
  {
    name: 'Vork Toolbox',
    tag: '92 工具',
    description: '本地优先的开发者工具箱，集成 Jev 在线调试与 AI 入口。',
    url: 'https://tools.vorkweb.cn/',
  },
  {
    name: 'MotionSVG Studio',
    tag: '动效工坊',
    description: '专注架构解说与分幕动态 SVG 创作，沉淀可复用动效资产。',
    url: 'https://svg.vorkweb.cn/',
  },
  {
    name: 'PickOne 小程序',
    tag: 'Taro 跨端',
    description: '轻量决策小程序，与 Web 共享同一套推荐与算法核心。',
    url: '/works',
  },
]
const DEFAULT_OFFLINE_TAGS = ['手冲咖啡', '扫街摄影', '效率工具', '独立游戏']
const DEFAULT_OFFLINE_NOTE =
  '写代码之外，也喜欢折腾效率工具、看看设计细节，随时欢迎来聊技术或产品想法。'

const form = reactive<BlogProfileRecord>({
  author: 'Maple',
  role: '全栈工程师 · AI Agent',
  email: '',
  bio: '',
  aboutIntro: '',
  aboutStatus: DEFAULT_ABOUT_STATUS,
  aboutTagline: DEFAULT_ABOUT_TAGLINE,
  nowUpdatedAt: DEFAULT_NOW_UPDATED_AT,
  nowItems: [...DEFAULT_NOW_ITEMS],
  principles: DEFAULT_PRINCIPLES.map((item) => ({ ...item })),
  ecosystemItems: DEFAULT_ECOSYSTEM_ITEMS.map((item) => ({ ...item })),
  offlineTags: [...DEFAULT_OFFLINE_TAGS],
  offlineNote: DEFAULT_OFFLINE_NOTE,
  avatarUrl: '',
  miniappQrUrl: '',
  miniappQrLabel: '小程序',
  wechatQrUrl: '',
  wechatQrLabel: '微信公众号',
  metrics: [],
  techStackGroups: [],
  capabilityMatrix: [],
  engineeringTimeline: [],
  githubUrl: '',
  toolboxUrl: '',
  svgUrl: '',
  uiUrl: 'https://ui.vorkweb.cn/',
})

const stackInputs = ref<string[]>([])
const nowInput = ref(DEFAULT_NOW_ITEMS.join('\n'))
const offlineTagsInput = ref(DEFAULT_OFFLINE_TAGS.join(', '))

const profileQuery = useQuery({
  queryKey: ['blog-profile'],
  queryFn: getAdminProfile,
})

watch(
  () => profileQuery.data.value,
  (data) => {
    if (!data) return
    const nowItems = Array.isArray(data.nowItems) ? data.nowItems : DEFAULT_NOW_ITEMS
    const principles = Array.isArray(data.principles) ? data.principles : DEFAULT_PRINCIPLES
    const ecosystemItems = Array.isArray(data.ecosystemItems)
      ? data.ecosystemItems
      : DEFAULT_ECOSYSTEM_ITEMS
    const offlineTags = Array.isArray(data.offlineTags) ? data.offlineTags : DEFAULT_OFFLINE_TAGS
    Object.assign(form, {
      ...data,
      aboutStatus: data.aboutStatus ?? DEFAULT_ABOUT_STATUS,
      aboutTagline: data.aboutTagline ?? DEFAULT_ABOUT_TAGLINE,
      nowUpdatedAt: data.nowUpdatedAt ?? DEFAULT_NOW_UPDATED_AT,
      nowItems: [...nowItems],
      principles: principles.map((item) => ({ ...item })),
      ecosystemItems: ecosystemItems.map((item) => ({ ...item })),
      offlineTags: [...offlineTags],
      offlineNote: data.offlineNote ?? DEFAULT_OFFLINE_NOTE,
      avatarUrl: data.avatarUrl ?? '',
      miniappQrUrl: data.miniappQrUrl ?? '',
      miniappQrLabel: data.miniappQrLabel || '小程序',
      wechatQrUrl: data.wechatQrUrl ?? '',
      wechatQrLabel: data.wechatQrLabel || '微信公众号',
      metrics: data.metrics.map((m) => ({ ...m })),
      techStackGroups: data.techStackGroups.map((g) => ({ label: g.label, items: [...g.items] })),
      capabilityMatrix: data.capabilityMatrix.map((c) => ({ title: c.title, items: [...c.items] })),
      engineeringTimeline: data.engineeringTimeline.map((t) => ({ ...t })),
    })
    stackInputs.value = data.techStackGroups.map((g) => g.items.join(', '))
    nowInput.value = nowItems.join('\n')
    offlineTagsInput.value = offlineTags.join(', ')
  },
  { immediate: true },
)

const saveProfile = useMutation({
  mutationFn: () => {
    const payload: BlogProfileRecord = {
      ...form,
      aboutStatus: form.aboutStatus.trim(),
      aboutTagline: form.aboutTagline.trim(),
      nowUpdatedAt: form.nowUpdatedAt.trim(),
      nowItems: nowInput.value
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      principles: form.principles
        .map((item) => ({
          title: item.title.trim(),
          description: item.description.trim(),
        }))
        .filter((item) => item.title),
      ecosystemItems: form.ecosystemItems
        .map((item) => ({
          name: item.name.trim(),
          tag: item.tag.trim(),
          description: item.description.trim(),
          url: item.url.trim(),
        }))
        .filter((item) => item.name),
      offlineTags: offlineTagsInput.value
        .split(/[,，]/)
        .map((tag) => tag.trim())
        .filter(Boolean),
      offlineNote: form.offlineNote.trim(),
      avatarUrl: form.avatarUrl.trim(),
      miniappQrUrl: form.miniappQrUrl.trim(),
      miniappQrLabel: form.miniappQrLabel.trim() || '小程序',
      wechatQrUrl: form.wechatQrUrl.trim(),
      wechatQrLabel: form.wechatQrLabel.trim() || '微信公众号',
      metrics: form.metrics.filter((m) => m.value.trim() && m.label.trim()),
      techStackGroups: form.techStackGroups
        .map((g, idx) => ({
          label: g.label.trim(),
          items: (stackInputs.value[idx] ?? '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        }))
        .filter((g) => g.label),
      capabilityMatrix: form.capabilityMatrix.map((c) => ({
        title: c.title,
        items: [...c.items],
      })),
      engineeringTimeline: form.engineeringTimeline.filter(
        (t) => t.period.trim() && t.title.trim(),
      ),
    }
    return updateAdminProfile(payload)
  },
  onSuccess: async () => {
    error.value = ''
    await queryClient.invalidateQueries({ queryKey: ['blog-profile'] })
    toast.success('关于与名片配置已保存')
  },
  onError: (reason) => {
    error.value = errorMessage(reason)
  },
})

function addMetric() {
  form.metrics.push({ value: '', label: '' })
}

function addStackGroup() {
  form.techStackGroups.push({ label: '', items: [] })
  stackInputs.value.push('')
}

function removeStackGroup(idx: number) {
  form.techStackGroups.splice(idx, 1)
  stackInputs.value.splice(idx, 1)
}

function addTimeline() {
  form.engineeringTimeline.push({ period: '', title: '', description: '' })
}

function addPrinciple() {
  form.principles.push({ title: '', description: '' })
}

function addEcosystemItem() {
  form.ecosystemItems.push({ name: '', tag: '', description: '', url: '' })
}
</script>

<template>
  <div class="mx-auto max-w-4xl space-y-5 pb-12">
    <header class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold tracking-tight">关于与名片</h1>
        <p class="text-muted-foreground mt-1 text-sm">
          同一份配置同时驱动博客首页右侧名片（简介）和 /about 关于页面内容。
        </p>
      </div>
      <v-button
        variant="primary"
        :loading="saveProfile.isPending.value"
        :disabled="profileQuery.isPending.value"
        @click="saveProfile.mutate()"
      >
        保存配置
      </v-button>
    </header>

    <p v-if="error || profileQuery.isError.value" class="text-destructive text-sm">
      {{ error || errorMessage(profileQuery.error.value) }}
    </p>

    <v-card class="space-y-4 p-5">
      <h2 class="text-base font-semibold">基础名片（首页右侧 &amp; 关于页共用）</h2>
      <div class="grid gap-3 sm:grid-cols-3">
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          昵称
          <v-input v-model="form.author" />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          职位 / 角色
          <v-input v-model="form.role" />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          联系邮箱
          <v-input v-model="form.email" />
        </label>
      </div>
      <label class="flex flex-col gap-1.5 text-sm font-medium">
        首页名片简介
        <v-textarea v-model="form.bio" :rows="3" />
      </label>
      <label class="flex flex-col gap-1.5 text-sm font-medium">
        关于页副标题
        <v-textarea v-model="form.aboutIntro" :rows="2" />
      </label>
    </v-card>

    <v-card class="space-y-4 p-5">
      <div>
        <h2 class="text-base font-semibold">头像与微信二维码（首页右侧名片 &amp; 关于页共用）</h2>
        <p class="text-muted-foreground mt-1 text-xs">
          上传图片会优先同步至 vork-assets
          图床（未配置时回退至公开文件库），完成后点击右上角「保存配置」生效。
        </p>
      </div>
      <div class="grid gap-4 md:grid-cols-3">
        <profile-image-field
          v-model="form.avatarUrl"
          title="作者头像"
          hint="留空时使用默认枫叶标识"
          preview-shape="avatar"
          upload-label="上传头像"
          biz-id="avatar"
          :can-upload="canUpload"
        />
        <profile-image-field
          v-model="form.miniappQrUrl"
          title="小程序二维码"
          hint="建议正方形 PNG / JPG"
          preview-shape="qr"
          upload-label="上传二维码"
          biz-id="miniapp_qr"
          :can-upload="canUpload"
        >
          <template #extra>
            <label class="flex flex-col gap-1 text-xs font-medium">
              展示名称
              <v-input v-model="form.miniappQrLabel" placeholder="小程序" />
            </label>
          </template>
        </profile-image-field>
        <profile-image-field
          v-model="form.wechatQrUrl"
          title="微信公众号二维码"
          hint="建议正方形 PNG / JPG"
          preview-shape="qr"
          upload-label="上传二维码"
          biz-id="wechat_qr"
          :can-upload="canUpload"
        >
          <template #extra>
            <label class="flex flex-col gap-1 text-xs font-medium">
              展示名称
              <v-input v-model="form.wechatQrLabel" placeholder="微信公众号" />
            </label>
          </template>
        </profile-image-field>
      </div>
    </v-card>

    <v-card class="space-y-3 p-5">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-semibold">首页名片指标</h2>
        <v-button variant="outline" size="sm" @click="addMetric">+ 添加指标</v-button>
      </div>
      <div v-for="(metric, idx) in form.metrics" :key="idx" class="flex items-center gap-2">
        <v-input v-model="metric.value" class="w-40" placeholder="数值，如 139+" />
        <v-input v-model="metric.label" class="flex-1" placeholder="标签，如 vork-ui SVG" />
        <v-button variant="ghost" size="sm" @click="form.metrics.splice(idx, 1)">删除</v-button>
      </div>
    </v-card>

    <v-card class="space-y-3 p-5">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-semibold">首页名片技术栈分组</h2>
        <v-button variant="outline" size="sm" @click="addStackGroup">+ 添加分组</v-button>
      </div>
      <div
        v-for="(group, idx) in form.techStackGroups"
        :key="idx"
        class="grid gap-2 sm:grid-cols-[180px_1fr_auto]"
      >
        <v-input v-model="group.label" placeholder="分组名，如 Frontend" />
        <v-input v-model="stackInputs[idx]" placeholder="逗号分隔，如 Vue 3, TypeScript" />
        <v-button variant="ghost" size="sm" @click="removeStackGroup(idx)">删除</v-button>
      </div>
    </v-card>

    <v-card class="space-y-4 p-5">
      <div>
        <h2 class="text-base font-semibold">关于页 Bento · 宣言 / 此刻动态 / 代码之外</h2>
        <p class="text-muted-foreground mt-1 text-xs">
          驱动 /about 造物者画报的状态胶囊、开场宣言、NOW 动态与代码之外卡片。
        </p>
      </div>
      <div class="grid gap-3 sm:grid-cols-2">
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          状态胶囊文案
          <v-input v-model="form.aboutStatus" placeholder="如：正在打磨 vork 生态" />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          近况更新时间
          <v-input v-model="form.nowUpdatedAt" placeholder="如：2026-12" />
        </label>
      </div>
      <label class="flex flex-col gap-1.5 text-sm font-medium">
        个人宣言（Hero 大标题）
        <v-textarea
          v-model="form.aboutTagline"
          :rows="2"
          placeholder="如：喜欢把复杂工程做成顺手、克制、自己每天都想打开的工具。"
        />
      </label>
      <label class="flex flex-col gap-1.5 text-sm font-medium">
        最近在折腾（每行一条）
        <v-textarea v-model="nowInput" :rows="3" placeholder="每行一条近况动态" />
      </label>
      <label class="flex flex-col gap-1.5 text-sm font-medium">
        代码之外标签（逗号分隔）
        <v-input v-model="offlineTagsInput" placeholder="手冲咖啡, 扫街摄影, 效率工具, 独立游戏" />
      </label>
      <label class="flex flex-col gap-1.5 text-sm font-medium">
        代码之外补充说明
        <v-textarea v-model="form.offlineNote" :rows="2" />
      </label>
    </v-card>

    <v-card class="space-y-3 p-5">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-semibold">关于页 Bento · 我的工程观（原则）</h2>
        <v-button variant="outline" size="sm" @click="addPrinciple">+ 添加原则</v-button>
      </div>
      <div
        v-for="(item, idx) in form.principles"
        :key="idx"
        class="space-y-2 rounded-lg border p-3"
      >
        <div class="flex items-center gap-2">
          <v-input v-model="item.title" class="flex-1" placeholder="原则标题，如：零依赖优先" />
          <v-button variant="ghost" size="sm" @click="form.principles.splice(idx, 1)">
            删除
          </v-button>
        </div>
        <v-textarea v-model="item.description" :rows="2" placeholder="简短描述" />
      </div>
    </v-card>

    <v-card class="space-y-3 p-5">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-semibold">关于页 Bento · 正在维护的角落（生态卡片）</h2>
        <v-button variant="outline" size="sm" @click="addEcosystemItem">+ 添加角落</v-button>
      </div>
      <div
        v-for="(item, idx) in form.ecosystemItems"
        :key="idx"
        class="space-y-2 rounded-lg border p-3"
      >
        <div class="grid gap-2 sm:grid-cols-[1fr_140px_1fr_auto]">
          <v-input v-model="item.name" placeholder="名称，如：vork-ui" />
          <v-input v-model="item.tag" placeholder="标签，如：30+ 组件" />
          <v-input v-model="item.url" placeholder="站内路径或 https://..." />
          <v-button variant="ghost" size="sm" @click="form.ecosystemItems.splice(idx, 1)">
            删除
          </v-button>
        </div>
        <v-textarea v-model="item.description" :rows="2" placeholder="一句话介绍" />
      </div>
    </v-card>

    <v-card class="space-y-3 p-5">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-semibold">关于页工程经历与里程碑</h2>
        <v-button variant="outline" size="sm" @click="addTimeline">+ 添加经历</v-button>
      </div>
      <div
        v-for="(entry, idx) in form.engineeringTimeline"
        :key="idx"
        class="space-y-2 rounded-lg border p-3"
      >
        <div class="flex items-center gap-2">
          <v-input v-model="entry.period" class="w-44" placeholder="时间段，如 2026 — 至今" />
          <v-input v-model="entry.title" class="flex-1" placeholder="标题" />
          <v-button variant="ghost" size="sm" @click="form.engineeringTimeline.splice(idx, 1)">
            删除
          </v-button>
        </div>
        <v-textarea v-model="entry.description" :rows="2" placeholder="描述" />
      </div>
    </v-card>
  </div>
</template>

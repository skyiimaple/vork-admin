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

const form = reactive<BlogProfileRecord>({
  author: 'Maple',
  role: '全栈工程师 · AI Agent',
  email: '',
  bio: '',
  aboutIntro: '',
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
const capabilityInputs = ref<string[]>([])

const profileQuery = useQuery({
  queryKey: ['blog-profile'],
  queryFn: getAdminProfile,
})

watch(
  () => profileQuery.data.value,
  (data) => {
    if (!data) return
    Object.assign(form, {
      ...data,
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
    capabilityInputs.value = data.capabilityMatrix.map((c) => c.items.join('\n'))
  },
  { immediate: true },
)

const saveProfile = useMutation({
  mutationFn: () => {
    const payload: BlogProfileRecord = {
      ...form,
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
      capabilityMatrix: form.capabilityMatrix
        .map((c, idx) => ({
          title: c.title.trim(),
          items: (capabilityInputs.value[idx] ?? '')
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
        }))
        .filter((c) => c.title),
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

function addCapability() {
  form.capabilityMatrix.push({ title: '', items: [] })
  capabilityInputs.value.push('')
}

function removeCapability(idx: number) {
  form.capabilityMatrix.splice(idx, 1)
  capabilityInputs.value.splice(idx, 1)
}

function addTimeline() {
  form.engineeringTimeline.push({ period: '', title: '', description: '' })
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
      <div class="grid gap-3 sm:grid-cols-2">
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          GitHub 地址
          <v-input v-model="form.githubUrl" />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          工具箱地址
          <v-input v-model="form.toolboxUrl" />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          MotionSVG 地址
          <v-input v-model="form.svgUrl" />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          vork-ui 文档地址
          <v-input v-model="form.uiUrl" />
        </label>
      </div>
    </v-card>

    <v-card class="space-y-4 p-5">
      <div>
        <h2 class="text-base font-semibold">头像与微信二维码（首页右侧名片展示）</h2>
        <p class="text-muted-foreground mt-1 text-xs">
          上传图片会自动存入公开文件库（分组 blog-profile），完成后点击右上角「保存配置」生效。
        </p>
      </div>
      <div class="grid gap-4 md:grid-cols-3">
        <profile-image-field
          v-model="form.avatarUrl"
          title="作者头像"
          hint="留空时使用默认枫叶标识"
          preview-shape="avatar"
          upload-label="上传头像"
          :can-upload="canUpload"
        />
        <profile-image-field
          v-model="form.miniappQrUrl"
          title="小程序二维码"
          hint="建议正方形 PNG / JPG"
          preview-shape="qr"
          upload-label="上传二维码"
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

    <v-card class="space-y-3 p-5">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-semibold">关于页核心能力矩阵</h2>
        <v-button variant="outline" size="sm" @click="addCapability">+ 添加能力块</v-button>
      </div>
      <div
        v-for="(block, idx) in form.capabilityMatrix"
        :key="idx"
        class="space-y-2 rounded-lg border p-3"
      >
        <div class="flex items-center gap-2">
          <v-input v-model="block.title" class="flex-1" placeholder="能力块标题" />
          <v-button variant="ghost" size="sm" @click="removeCapability(idx)">删除</v-button>
        </div>
        <v-textarea v-model="capabilityInputs[idx]" :rows="3" placeholder="每行一条能力描述" />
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

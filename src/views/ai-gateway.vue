<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, reactive, ref, watch } from 'vue'
import {
  VBadge,
  VButton,
  VCard,
  VCheckbox,
  VCodeBlock,
  VEmptyState,
  VFilterPills,
  VIcon,
  VInput,
  VPagination,
  VProgressBar,
  VSegmented,
  VSwitch,
  VTextClamp,
  VTextarea,
  useToast,
} from 'vork-ui'
import {
  AI_PLATFORM_PRESETS,
  type AiAccessTokenRecord,
  type AiAccountRecord,
  type AiPlatformPreset,
  type AiPlatformRecord,
  type AiProtocol,
  createAccount,
  createAdminVorkClient,
  createPlatform,
  createToken,
  deleteAccount,
  deletePlatform,
  deleteToken,
  getAiAlerts,
  listAccounts,
  listLogs,
  listPlatforms,
  listTokens,
  testAccount,
  updateAccount,
  updatePlatform,
  updateToken,
} from '@/api/ai-gateway'
import { errorMessage } from '@/api/client'
import ConfirmationDialog from '@/components/confirmation-dialog.vue'
import FormDialog from '@/components/form-dialog.vue'
import FormSelect from '@/components/form-select.vue'
import { useConfirmation } from '@/composables/use-confirmation'
import { formatShanghai } from '@/utils/time'

type ActiveTab = 'platforms' | 'tokens' | 'logs' | 'playground'

const toast = useToast()
const queryClient = useQueryClient()
const { confirmation, requestConfirmation, resolveConfirmation } = useConfirmation()

const activeTab = ref<ActiveTab>('platforms')
const error = ref('')

// Queries
const alertsQuery = useQuery({
  queryKey: ['ai', 'alerts'],
  queryFn: getAiAlerts,
})

const platformsQuery = useQuery({
  queryKey: ['ai', 'platforms'],
  queryFn: listPlatforms,
})

const accountsQuery = useQuery({
  queryKey: ['ai', 'accounts'],
  queryFn: () => listAccounts(),
})

const tokensQuery = useQuery({
  queryKey: ['ai', 'tokens'],
  queryFn: listTokens,
  enabled: computed(() => activeTab.value === 'tokens'),
})

const logFilters = reactive({
  platformCode: 'ALL',
  status: 'ALL',
  pageIndex: 1,
  pageSize: 20,
})

const logsQuery = useQuery({
  queryKey: computed(() => [
    'ai',
    'logs',
    logFilters.platformCode,
    logFilters.status,
    logFilters.pageIndex,
    logFilters.pageSize,
  ]),
  enabled: computed(() => activeTab.value === 'logs'),
  queryFn: () =>
    listLogs({
      platformCode: logFilters.platformCode === 'ALL' ? undefined : logFilters.platformCode,
      status: logFilters.status === 'ALL' ? undefined : logFilters.status,
      pageIndex: logFilters.pageIndex,
      pageSize: logFilters.pageSize,
    }),
})

const platforms = computed(() => platformsQuery.data.value ?? [])
const accounts = computed(() => accountsQuery.data.value ?? [])
const tokens = computed(() => tokensQuery.data.value ?? [])

const tabOptions = computed(() => [
  { label: '平台与账号', value: 'platforms', count: platforms.value.length, icon: 'cpu' },
  { label: 'API 令牌', value: 'tokens', icon: 'key-round' },
  { label: '调用日志', value: 'logs', icon: 'activity' },
  { label: '在线 Playground', value: 'playground', icon: 'sparkles' },
])

// Account filtering
const accountPlatformFilter = ref<string>('ALL')
const accountFilterOptions = computed(() => [
  { label: '全部平台', value: 'ALL', count: accounts.value.length },
  ...platforms.value.map((p) => ({
    label: `${p.name} (${p.code})`,
    value: p.code,
    count: accounts.value.filter((a) => Number(a.platformId) === Number(p.id)).length,
  })),
])

const filteredAccounts = computed(() => {
  if (accountPlatformFilter.value === 'ALL') return accounts.value
  return accounts.value.filter((a) => a.platformCode === accountPlatformFilter.value)
})

const protocolBadge: Record<AiProtocol, string> = {
  openai_compatible: 'OpenAI 兼容',
  anthropic: 'Anthropic',
  gemini: 'Gemini',
}

async function invalidateAiAll() {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['ai', 'platforms'] }),
    queryClient.invalidateQueries({ queryKey: ['ai', 'accounts'] }),
    queryClient.invalidateQueries({ queryKey: ['ai', 'alerts'] }),
    queryClient.invalidateQueries({ queryKey: ['ai', 'tokens'] }),
  ])
}

// --- Platform Dialog ---
const platformModalOpen = ref(false)
const editingPlatform = ref<AiPlatformRecord | null>(null)
const platformForm = reactive({
  code: '',
  name: '',
  protocol: 'openai_compatible' as AiProtocol,
  baseUrl: 'https://api.openai.com/v1',
  defaultModel: 'gpt-4o-mini',
  modelsText: 'gpt-4o-mini, gpt-4o',
  enabled: true,
  description: '',
})

function openPlatformModal(platform: AiPlatformRecord | null) {
  editingPlatform.value = platform
  platformForm.code = platform?.code ?? ''
  platformForm.name = platform?.name ?? ''
  platformForm.protocol = platform?.protocol ?? 'openai_compatible'
  platformForm.baseUrl = platform?.baseUrl ?? 'https://api.openai.com/v1'
  platformForm.defaultModel = platform?.defaultModel ?? 'gpt-4o-mini'
  platformForm.modelsText = platform?.models.join(', ') ?? 'gpt-4o-mini'
  platformForm.enabled = platform?.enabled ?? true
  platformForm.description = platform?.description ?? ''
  platformModalOpen.value = true
}

function applyPreset(preset: AiPlatformPreset) {
  if (!editingPlatform.value) {
    platformForm.code = preset.code
  }
  platformForm.name = preset.name
  platformForm.protocol = preset.protocol
  platformForm.baseUrl = preset.baseUrl
  platformForm.defaultModel = preset.defaultModel
  platformForm.modelsText = preset.models.join(', ')
}

const savePlatformMutation = useMutation({
  mutationFn: async () => {
    const models = platformForm.modelsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    if (!models.includes(platformForm.defaultModel.trim()) && platformForm.defaultModel.trim()) {
      models.unshift(platformForm.defaultModel.trim())
    }
    if (editingPlatform.value) {
      return updatePlatform(editingPlatform.value.id, {
        name: platformForm.name.trim(),
        protocol: platformForm.protocol,
        baseUrl: platformForm.baseUrl.trim(),
        defaultModel: platformForm.defaultModel.trim(),
        models,
        enabled: platformForm.enabled,
        description: platformForm.description.trim() || null,
      })
    }
    return createPlatform({
      code: platformForm.code.trim().toLowerCase(),
      name: platformForm.name.trim(),
      protocol: platformForm.protocol,
      baseUrl: platformForm.baseUrl.trim(),
      defaultModel: platformForm.defaultModel.trim(),
      models,
      enabled: platformForm.enabled,
      description: platformForm.description.trim() || undefined,
    })
  },
  onSuccess: async () => {
    platformModalOpen.value = false
    error.value = ''
    toast.success(editingPlatform.value ? '平台配置已更新' : 'AI 平台已创建')
    await invalidateAiAll()
  },
  onError: (reason) => {
    toast.error(errorMessage(reason))
  },
})

async function removePlatformItem(platform: AiPlatformRecord) {
  if (
    !(await requestConfirmation(
      `删除平台「${platform.name}」(${platform.code})？关联账号也会被移除。`,
    ))
  ) {
    return
  }
  try {
    await deletePlatform(platform.id)
    toast.success('平台已删除')
    await invalidateAiAll()
  } catch (reason) {
    toast.error(errorMessage(reason))
  }
}

// --- Account Dialog ---
const accountModalOpen = ref(false)
const editingAccount = ref<AiAccountRecord | null>(null)
const testingAccountId = ref<number | null>(null)
const accountForm = reactive({
  platformId: 0,
  accountCode: '',
  displayName: '',
  apiKey: '',
  baseUrlOverride: '',
  defaultModelOverride: '',
  rpmLimit: 60,
  dailyTokenLimit: 0,
  alertThresholdPct: 80,
  priority: 100,
  enabled: true,
})

function openAccountModal(account: AiAccountRecord | null, presetPlatformId?: number) {
  editingAccount.value = account
  accountForm.platformId = account?.platformId ?? presetPlatformId ?? platforms.value[0]?.id ?? 0
  accountForm.accountCode = account?.accountCode ?? ''
  accountForm.displayName = account?.displayName ?? ''
  accountForm.apiKey = ''
  accountForm.baseUrlOverride = account?.baseUrlOverride ?? ''
  accountForm.defaultModelOverride = account?.defaultModelOverride ?? ''
  accountForm.rpmLimit = account?.rpmLimit ?? 60
  accountForm.dailyTokenLimit = account?.dailyTokenLimit ?? 0
  accountForm.alertThresholdPct = account?.alertThresholdPct ?? 80
  accountForm.priority = account?.priority ?? 100
  accountForm.enabled = account?.enabled ?? true
  accountModalOpen.value = true
}

const saveAccountMutation = useMutation({
  mutationFn: async () => {
    if (editingAccount.value) {
      return updateAccount(editingAccount.value.id, {
        displayName: accountForm.displayName.trim(),
        ...(accountForm.apiKey.trim() ? { apiKey: accountForm.apiKey.trim() } : {}),
        baseUrlOverride: accountForm.baseUrlOverride.trim() || null,
        defaultModelOverride: accountForm.defaultModelOverride.trim() || null,
        rpmLimit: Number(accountForm.rpmLimit) || 60,
        dailyTokenLimit: Math.max(0, Number(accountForm.dailyTokenLimit) || 0),
        alertThresholdPct: Math.min(100, Math.max(1, Number(accountForm.alertThresholdPct) || 80)),
        priority: Number(accountForm.priority) || 100,
        enabled: accountForm.enabled,
      })
    }
    return createAccount({
      platformId: accountForm.platformId,
      accountCode: accountForm.accountCode.trim().toLowerCase(),
      displayName: accountForm.displayName.trim(),
      apiKey: accountForm.apiKey.trim(),
      baseUrlOverride: accountForm.baseUrlOverride.trim() || null,
      defaultModelOverride: accountForm.defaultModelOverride.trim() || null,
      rpmLimit: Number(accountForm.rpmLimit) || 60,
      dailyTokenLimit: Math.max(0, Number(accountForm.dailyTokenLimit) || 0),
      alertThresholdPct: Math.min(100, Math.max(1, Number(accountForm.alertThresholdPct) || 80)),
      priority: Number(accountForm.priority) || 100,
      enabled: accountForm.enabled,
    })
  },
  onSuccess: async () => {
    accountModalOpen.value = false
    toast.success(editingAccount.value ? '账号配置已更新' : 'AI 账号已添加')
    await invalidateAiAll()
  },
  onError: (reason) => {
    toast.error(errorMessage(reason))
  },
})

async function runAccountTest(account: AiAccountRecord) {
  testingAccountId.value = account.id
  try {
    const res = await testAccount(account.id)
    toast.success(`测试成功 (${res.latencyMs}ms) · 模型 ${res.model}`)
    await queryClient.invalidateQueries({ queryKey: ['ai', 'accounts'] })
  } catch (reason) {
    toast.error(errorMessage(reason))
    await queryClient.invalidateQueries({ queryKey: ['ai', 'accounts'] })
  } finally {
    testingAccountId.value = null
  }
}

async function removeAccountItem(account: AiAccountRecord) {
  if (
    !(await requestConfirmation(`删除账号「${account.displayName}」(${account.accountCode})？`))
  ) {
    return
  }
  try {
    await deleteAccount(account.id)
    toast.success('账号已删除')
    await invalidateAiAll()
  } catch (reason) {
    toast.error(errorMessage(reason))
  }
}

// --- Token Dialog ---
const tokenModalOpen = ref(false)
const revealedToken = ref('')
const tokenForm = reactive({
  name: '',
  allowedPlatforms: [] as string[],
  dailyTokenLimit: 0,
  enabled: true,
})

function openTokenModal() {
  tokenForm.name = ''
  tokenForm.allowedPlatforms = []
  tokenForm.dailyTokenLimit = 0
  tokenForm.enabled = true
  tokenModalOpen.value = true
}

function toggleTokenPlatform(code: string) {
  tokenForm.allowedPlatforms = tokenForm.allowedPlatforms.includes(code)
    ? tokenForm.allowedPlatforms.filter((c) => c !== code)
    : [...tokenForm.allowedPlatforms, code]
}

const createTokenMutation = useMutation({
  mutationFn: () =>
    createToken({
      name: tokenForm.name.trim(),
      allowedPlatforms: tokenForm.allowedPlatforms,
      dailyTokenLimit: Math.max(0, Number(tokenForm.dailyTokenLimit) || 0),
      enabled: tokenForm.enabled,
    }),
  onSuccess: async (created) => {
    tokenModalOpen.value = false
    revealedToken.value = created.plainToken ?? ''
    toast.success('API 访问令牌已签发，请立即复制保存')
    await queryClient.invalidateQueries({ queryKey: ['ai', 'tokens'] })
  },
  onError: (reason) => {
    toast.error(errorMessage(reason))
  },
})

async function toggleTokenEnabled(token: AiAccessTokenRecord) {
  try {
    await updateToken(token.id, { enabled: !token.enabled })
    await queryClient.invalidateQueries({ queryKey: ['ai', 'tokens'] })
    toast.info(token.enabled ? '令牌已禁用' : '令牌已启用')
  } catch (reason) {
    toast.error(errorMessage(reason))
  }
}

async function removeTokenItem(token: AiAccessTokenRecord) {
  if (!(await requestConfirmation(`吊销并删除令牌「${token.name}」？`))) return
  try {
    await deleteToken(token.id)
    toast.success('令牌已吊销')
    await queryClient.invalidateQueries({ queryKey: ['ai', 'tokens'] })
  } catch (reason) {
    toast.error(errorMessage(reason))
  }
}

const sdkSnippet = `import { createVorkClient } from '@telosia/vork-sdk'

const vork = createVorkClient({
  baseUrl: '${typeof window !== 'undefined' ? window.location.origin : 'https://api.example.com'}/api/v1',
  getToken: () => process.env.VORK_AI_TOKEN, // vk_live_...
})

const res = await vork.ai.invoke({
  platformCode: 'openai',
  accountCode: 'main',
  messages: [{ role: 'user', content: '你好，请用一句话介绍 Vork' }],
})`

// --- Playground ---
const playground = reactive({
  platformCode: '',
  accountCode: '',
  model: '',
  systemPrompt: '你是 Vork AI 助手，回答简洁准确。',
  prompt: '请用三点概括为什么需要多平台统一 AI 网关。',
  stream: true,
})

const playgroundRunning = ref(false)
const playgroundOutput = ref('')
const playgroundError = ref('')
const playgroundStats = ref<{
  model: string
  latencyMs?: number
  totalTokens?: number
  warning?: string
} | null>(null)
let playgroundAbort: AbortController | null = null

const playgroundPlatformOptions = computed(() =>
  platforms.value
    .filter((p) => p.enabled)
    .map((p) => ({ label: `${p.name} (${p.code})`, value: p.code })),
)

const playgroundAccountOptions = computed(() => {
  const plat = platforms.value.find((p) => p.code === playground.platformCode)
  if (!plat) return []
  return accounts.value
    .filter((a) => Number(a.platformId) === Number(plat.id) && a.enabled)
    .map((a) => ({ label: `${a.displayName} (${a.accountCode})`, value: a.accountCode }))
})

watch(
  platforms,
  (list) => {
    if (!playground.platformCode && list.length) {
      const first = list.find((p) => p.enabled) ?? list[0]
      if (first) playground.platformCode = first.code
    }
  },
  { immediate: true },
)

watch(
  () => [playground.platformCode, accounts.value] as const,
  () => {
    const opts = playgroundAccountOptions.value
    if (opts.length && !opts.some((o) => o.value === playground.accountCode)) {
      playground.accountCode = opts[0]?.value ?? ''
    }
  },
  { immediate: true },
)

async function runPlayground() {
  if (!playground.platformCode || !playground.prompt.trim()) {
    toast.warning('请选择平台并输入 Prompt')
    return
  }
  playgroundRunning.value = true
  playgroundOutput.value = ''
  playgroundError.value = ''
  playgroundStats.value = null
  const client = createAdminVorkClient()
  const started = Date.now()

  try {
    const req = {
      platformCode: playground.platformCode,
      ...(playground.accountCode ? { accountCode: playground.accountCode } : {}),
      ...(playground.model.trim() ? { model: playground.model.trim() } : {}),
      ...(playground.systemPrompt.trim() ? { systemPrompt: playground.systemPrompt.trim() } : {}),
      messages: [{ role: 'user' as const, content: playground.prompt }],
      callerApp: 'admin-playground',
    }
    if (playground.stream) {
      playgroundAbort = new AbortController()
      let streamedTokens: number | undefined
      for await (const event of client.ai.stream(req, playgroundAbort.signal)) {
        if (event.type === 'delta') {
          playgroundOutput.value += event.text
        } else if (event.type === 'usage') {
          streamedTokens = event.usage.totalTokens
        } else if (event.type === 'done') {
          playgroundStats.value = {
            model: event.model,
            latencyMs: event.latencyMs || Date.now() - started,
            totalTokens: streamedTokens,
            warning: event.quotaWarning
              ? `配额预警：已用 ${event.quotaWarning.percent}%`
              : undefined,
          }
        }
      }
    } else {
      const res = await client.ai.invoke(req)
      playgroundOutput.value = res.content
      playgroundStats.value = {
        model: res.model,
        latencyMs: res.latencyMs,
        totalTokens: res.usage.totalTokens,
        warning: res.quotaWarning ? `配额预警：已用 ${res.quotaWarning.percent}%` : undefined,
      }
    }
    await invalidateAiAll()
  } catch (reason) {
    if (reason instanceof DOMException && reason.name === 'AbortError') {
      toast.info('已中止流式输出')
    } else {
      playgroundError.value = errorMessage(reason)
    }
  } finally {
    playgroundRunning.value = false
    playgroundAbort = null
  }
}

function abortPlayground() {
  playgroundAbort?.abort()
}

const logPlatformFilterOptions = computed(() => [
  { label: '全部平台', value: 'ALL' },
  ...platforms.value.map((p) => ({ label: p.code, value: p.code })),
])

const logStatusFilterOptions = [
  { label: '全部状态', value: 'ALL' },
  { label: '成功', value: 'success' },
  { label: '失败', value: 'error' },
  { label: '配额拦截', value: 'quota_blocked' },
]

function updateLogFilter(
  key: 'platformCode' | 'status',
  value: string | number | readonly (string | number)[],
) {
  const single = Array.isArray(value) ? (value[0] ?? 'ALL') : value
  logFilters[key] = String(single)
  logFilters.pageIndex = 1
}

async function copyText(value: string, label: string) {
  try {
    await navigator.clipboard.writeText(value)
    toast.success(`${label}已复制`)
  } catch {
    toast.error('复制失败，请手动选中复制')
  }
}
</script>

<template>
  <div class="min-w-0 space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold tracking-tight">AI 平台中心</h1>
        <p class="text-muted-foreground mt-1 text-sm">
          统一配置上游 AI 平台、加密管理账号 Key、签发调用令牌并通过 platformCode + accountCode
          调度。
        </p>
      </div>
      <v-segmented
        :model-value="activeTab"
        :options="tabOptions"
        @update:model-value="activeTab = String($event) as ActiveTab"
      />
    </div>

    <div
      v-if="alertsQuery.data.value && alertsQuery.data.value.alertCount > 0"
      class="bg-card flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3"
      style="border-color: var(--vk-warning)"
      role="status"
    >
      <div class="flex items-center gap-2 text-sm">
        <v-icon name="alert-beacon" :size="18" />
        <span>
          <strong>{{ alertsQuery.data.value.alertCount }}</strong> 个 AI 账号已触发每日 Token
          配额预警 （今日总计 {{ alertsQuery.data.value.todayCalls }} 次调用 /
          {{ alertsQuery.data.value.todayTokens.toLocaleString('zh-CN') }} Tokens）
        </span>
      </div>
      <v-button variant="outline" size="sm" @click="activeTab = 'platforms'">检查账号配额</v-button>
    </div>

    <p v-if="error" class="text-destructive text-sm" role="alert">{{ error }}</p>

    <!-- Tab 1: Platforms & Accounts -->
    <template v-if="activeTab === 'platforms'">
      <section class="space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-base font-semibold">AI 平台配置</h2>
            <p class="text-muted-foreground text-xs">
              支持 OpenAI 兼容协议、Anthropic、Gemini，通过平台编码（code）对外暴露。
            </p>
          </div>
          <v-button variant="primary" size="sm" icon="plus" @click="openPlatformModal(null)">
            新增平台
          </v-button>
        </div>

        <v-empty-state
          v-if="!platformsQuery.isPending.value && !platforms.length"
          icon="cpu"
          title="尚未配置 AI 平台"
          description="从预设模板快速创建一个平台（如 OpenAI、Anthropic、Gemini 或 DeepSeek），再挂载账号 Key。"
        >
          <template #action>
            <v-button variant="primary" size="sm" icon="plus" @click="openPlatformModal(null)">
              创建第一个平台
            </v-button>
          </template>
        </v-empty-state>

        <div v-else class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <v-card v-for="plat in platforms" :key="plat.id" hoverable>
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-semibold">{{ plat.name }}</span>
                  <v-badge variant="info">{{ protocolBadge[plat.protocol] }}</v-badge>
                  <v-badge :variant="plat.enabled ? 'success' : 'neutral'" dot>
                    {{ plat.enabled ? '启用' : '停用' }}
                  </v-badge>
                </div>
                <p class="text-muted-foreground mt-1 font-mono text-xs">
                  code: <strong>{{ plat.code }}</strong> · {{ plat.defaultModel }}
                </p>
              </div>
            </div>

            <p class="text-muted-foreground mt-2 truncate font-mono text-xs" :title="plat.baseUrl">
              {{ plat.baseUrl }}
            </p>

            <div class="mt-3 flex flex-wrap gap-1.5">
              <v-badge v-for="m in plat.models.slice(0, 4)" :key="m" variant="neutral">{{
                m
              }}</v-badge>
            </div>

            <template #footer>
              <div class="flex flex-wrap items-center justify-between gap-2">
                <v-button
                  variant="ghost"
                  size="sm"
                  icon="plus"
                  @click="openAccountModal(null, plat.id)"
                >
                  添加账号
                </v-button>
                <div class="flex items-center gap-1.5">
                  <v-button
                    variant="outline"
                    size="sm"
                    icon="pencil"
                    @click="openPlatformModal(plat)"
                  >
                    编辑
                  </v-button>
                  <v-button
                    variant="ghost"
                    size="sm"
                    icon="trash-2"
                    @click="removePlatformItem(plat)"
                  />
                </div>
              </div>
            </template>
          </v-card>
        </div>
      </section>

      <section class="space-y-3 pt-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-base font-semibold">平台账号与 Key 管理</h2>
            <p class="text-muted-foreground text-xs">
              Key 服务端使用 AES-256-GCM 加密落库，界面仅脱敏展示；支持每日 Token 限额与预警阈值。
            </p>
          </div>
          <v-button
            variant="primary"
            size="sm"
            icon="plus"
            :disabled="!platforms.length"
            @click="openAccountModal(null)"
          >
            新增账号
          </v-button>
        </div>

        <v-filter-pills
          v-if="platforms.length"
          :model-value="accountPlatformFilter"
          :options="accountFilterOptions"
          @update:model-value="accountPlatformFilter = String($event)"
        />

        <v-empty-state
          v-if="!accountsQuery.isPending.value && !filteredAccounts.length"
          icon="key-round"
          title="暂无账号配置"
          description="为已创建的 AI 平台添加一个账号及 API Key，即可通过 platformCode + accountCode 调用。"
        >
          <template v-if="platforms.length" #action>
            <v-button variant="primary" size="sm" icon="plus" @click="openAccountModal(null)">
              新增账号
            </v-button>
          </template>
        </v-empty-state>

        <div v-else class="grid gap-3 md:grid-cols-2">
          <v-card v-for="acc in filteredAccounts" :key="acc.id">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-semibold">{{ acc.displayName }}</span>
                  <v-badge variant="neutral">
                    {{ acc.platformCode }} / {{ acc.accountCode }}
                  </v-badge>
                  <v-badge :variant="acc.enabled ? 'success' : 'neutral'" dot>
                    {{ acc.enabled ? '启用' : '停用' }}
                  </v-badge>
                  <v-badge
                    v-if="acc.alertState !== 'normal'"
                    :variant="acc.alertState === 'exceeded' ? 'danger' : 'warning'"
                  >
                    {{ acc.alertState === 'exceeded' ? '已超限' : '配额预警' }}
                  </v-badge>
                </div>
                <p class="text-muted-foreground mt-1 font-mono text-xs">
                  Key: {{ acc.apiKeyMask }} · RPM 上限 {{ acc.rpmLimit }} · 优先级
                  {{ acc.priority }}
                </p>
              </div>
              <v-badge
                v-if="acc.lastTestStatus"
                :variant="acc.lastTestStatus === 'ok' ? 'success' : 'danger'"
              >
                {{ acc.lastTestStatus === 'ok' ? '连通正常' : '上次失败' }}
              </v-badge>
            </div>

            <div class="mt-3 space-y-1.5 text-xs">
              <div class="flex items-center justify-between">
                <span class="text-muted-foreground">今日 Token 用量</span>
                <span class="font-mono tabular-nums">
                  {{ acc.usedTodayTokens.toLocaleString('zh-CN') }} /
                  {{
                    acc.dailyTokenLimit > 0 ? acc.dailyTokenLimit.toLocaleString('zh-CN') : '不限额'
                  }}
                </span>
              </div>
              <v-progress-bar
                v-if="acc.dailyTokenLimit > 0"
                :value="acc.usedTodayTokens"
                :max="acc.dailyTokenLimit"
                :warning-at="acc.alertThresholdPct"
                :danger-at="100"
                size="sm"
                show-label
              />
              <p
                v-if="acc.lastError"
                class="text-destructive truncate text-xs"
                :title="acc.lastError"
              >
                最近错误：{{ acc.lastError }}
              </p>
            </div>

            <template #footer>
              <div class="flex flex-wrap items-center justify-between gap-2">
                <v-button
                  variant="outline"
                  size="sm"
                  icon="activity"
                  :loading="testingAccountId === acc.id"
                  @click="runAccountTest(acc)"
                >
                  连通性测试
                </v-button>
                <div class="flex items-center gap-1.5">
                  <v-button
                    variant="outline"
                    size="sm"
                    icon="pencil"
                    @click="openAccountModal(acc)"
                  >
                    编辑
                  </v-button>
                  <v-button
                    variant="ghost"
                    size="sm"
                    icon="trash-2"
                    @click="removeAccountItem(acc)"
                  />
                </div>
              </div>
            </template>
          </v-card>
        </div>
      </section>
    </template>

    <!-- Tab 2: API Access Tokens -->
    <template v-else-if="activeTab === 'tokens'">
      <section class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-base font-semibold">对外 API 访问令牌</h2>
            <p class="text-muted-foreground text-xs">
              供外部应用或脚本通过
              <code class="font-mono">Authorization: Bearer vk_live_...</code> 调用 AI 网关。
            </p>
          </div>
          <v-button variant="primary" size="sm" icon="plus" @click="openTokenModal">
            签发新令牌
          </v-button>
        </div>

        <v-card v-if="revealedToken" title="请立即保存新签发的令牌">
          <p class="text-muted-foreground mb-2 text-xs">
            出于安全考虑，完整明文仅展示这一次；离开页面后只能查看前缀与使用情况。
          </p>
          <div class="flex flex-wrap items-center gap-2">
            <code class="bg-muted flex-1 rounded px-3 py-2 font-mono text-xs break-all">
              {{ revealedToken }}
            </code>
            <v-button
              variant="primary"
              size="sm"
              icon="copy"
              @click="copyText(revealedToken, 'API 令牌')"
            >
              复制令牌
            </v-button>
            <v-button variant="ghost" size="sm" @click="revealedToken = ''">已知悉并关闭</v-button>
          </div>
        </v-card>

        <div class="grid gap-3 md:grid-cols-2">
          <v-card v-for="tk in tokens" :key="tk.id">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="font-semibold">{{ tk.name }}</span>
                  <v-badge :variant="tk.enabled ? 'success' : 'neutral'" dot>
                    {{ tk.enabled ? '启用' : '已禁用' }}
                  </v-badge>
                </div>
                <p class="text-muted-foreground mt-1 font-mono text-xs">
                  前缀: {{ tk.tokenPrefix }} · 今日
                  {{ tk.usedTodayTokens.toLocaleString('zh-CN') }} /
                  {{
                    tk.dailyTokenLimit > 0 ? tk.dailyTokenLimit.toLocaleString('zh-CN') : '不限额'
                  }}
                </p>
                <div class="mt-2 flex flex-wrap gap-1">
                  <v-badge v-if="!tk.allowedPlatforms.length" variant="info">全部平台</v-badge>
                  <v-badge v-for="code in tk.allowedPlatforms" :key="code" variant="neutral">
                    {{ code }}
                  </v-badge>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <v-switch
                  :model-value="tk.enabled"
                  size="sm"
                  @update:model-value="toggleTokenEnabled(tk)"
                />
                <v-button variant="ghost" size="sm" icon="trash-2" @click="removeTokenItem(tk)" />
              </div>
            </div>
          </v-card>
        </div>

        <v-code-block
          :code="sdkSnippet"
          language="ts"
          title="Node / 第三方应用调用示例 (@telosia/vork-sdk)"
        />
      </section>
    </template>

    <!-- Tab 3: Call Logs -->
    <template v-else-if="activeTab === 'logs'">
      <section class="space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <v-filter-pills
            :model-value="logFilters.platformCode"
            :options="logPlatformFilterOptions"
            @update:model-value="updateLogFilter('platformCode', $event)"
          />
          <v-filter-pills
            :model-value="logFilters.status"
            :options="logStatusFilterOptions"
            @update:model-value="updateLogFilter('status', $event)"
          />
        </div>

        <div class="list-surface">
          <div class="overflow-x-auto">
            <table class="data-table w-full border-collapse">
              <thead>
                <tr>
                  <th class="text-muted-foreground border-b px-3 py-2.5 text-left text-xs">时间</th>
                  <th class="text-muted-foreground border-b px-3 py-2.5 text-left text-xs">
                    平台 / 账号
                  </th>
                  <th class="text-muted-foreground border-b px-3 py-2.5 text-left text-xs">模型</th>
                  <th class="text-muted-foreground border-b px-3 py-2.5 text-left text-xs">
                    鉴权 / 来源
                  </th>
                  <th class="text-muted-foreground border-b px-3 py-2.5 text-left text-xs">
                    Tokens
                  </th>
                  <th class="text-muted-foreground border-b px-3 py-2.5 text-left text-xs">耗时</th>
                  <th class="text-muted-foreground border-b px-3 py-2.5 text-left text-xs">状态</th>
                  <th class="text-muted-foreground border-b px-3 py-2.5 text-left text-xs">详情</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="!logsQuery.data.value?.list.length">
                  <td colspan="8" class="text-muted-foreground px-3 py-8 text-center text-sm">
                    {{ logsQuery.isPending.value ? '正在加载调用日志…' : '暂无调用记录' }}
                  </td>
                </tr>
                <tr v-for="log in logsQuery.data.value?.list ?? []" :key="log.id">
                  <td class="border-b px-3 py-2.5 text-xs whitespace-nowrap">
                    {{ formatShanghai(log.createdAt) }}
                  </td>
                  <td class="border-b px-3 py-2.5 font-mono text-xs whitespace-nowrap">
                    {{ log.platformCode }} / {{ log.accountCode }}
                  </td>
                  <td class="border-b px-3 py-2.5 font-mono text-xs">{{ log.model }}</td>
                  <td class="border-b px-3 py-2.5 text-xs">
                    {{ log.authType === 'api_token' ? 'API Token' : 'JWT' }}
                    <span v-if="log.callerApp" class="text-muted-foreground">
                      · {{ log.callerApp }}
                    </span>
                  </td>
                  <td class="border-b px-3 py-2.5 font-mono text-xs tabular-nums">
                    {{ log.totalTokens }}
                    <span class="text-muted-foreground">
                      ({{ log.promptTokens }}+{{ log.completionTokens }})
                    </span>
                  </td>
                  <td class="border-b px-3 py-2.5 font-mono text-xs tabular-nums">
                    {{ log.latencyMs }}ms
                  </td>
                  <td class="border-b px-3 py-2.5">
                    <v-badge
                      :variant="
                        log.status === 'success'
                          ? 'success'
                          : log.status === 'quota_blocked'
                            ? 'warning'
                            : 'danger'
                      "
                    >
                      {{
                        log.status === 'success'
                          ? '成功'
                          : log.status === 'quota_blocked'
                            ? '配额拦截'
                            : '失败'
                      }}
                    </v-badge>
                  </td>
                  <td class="max-w-[240px] border-b px-3 py-2.5 text-xs">
                    <v-text-clamp
                      v-if="log.errorMessage"
                      :text="log.errorMessage"
                      :lines="1"
                      mode="popover"
                      copyable
                    />
                    <span v-else class="text-muted-foreground">—</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="border-t px-4 py-2.5">
            <v-pagination
              :page-index="logFilters.pageIndex"
              :page-size="logFilters.pageSize"
              :total="logsQuery.data.value?.total ?? 0"
              @update:page-index="logFilters.pageIndex = $event"
              @update:page-size="logFilters.pageSize = $event"
            />
          </div>
        </div>
      </section>
    </template>

    <!-- Tab 4: Online Playground -->
    <template v-else>
      <div class="grid gap-4 lg:grid-cols-2">
        <v-card title="请求参数">
          <div class="space-y-3">
            <div class="grid gap-3 sm:grid-cols-2">
              <label class="flex flex-col gap-1.5 text-sm font-medium">
                平台 Code
                <form-select
                  v-model="playground.platformCode"
                  :options="playgroundPlatformOptions"
                  placeholder="选择已启用平台"
                />
              </label>
              <label class="flex flex-col gap-1.5 text-sm font-medium">
                账号 Code
                <form-select
                  v-model="playground.accountCode"
                  :options="playgroundAccountOptions"
                  placeholder="默认按优先级自动路由"
                />
              </label>
            </div>
            <label class="flex flex-col gap-1.5 text-sm font-medium">
              覆盖模型（可选）
              <v-input v-model="playground.model" placeholder="留空则使用平台/账号默认模型" />
            </label>
            <label class="flex flex-col gap-1.5 text-sm font-medium">
              System Prompt
              <v-textarea v-model="playground.systemPrompt" :rows="2" />
            </label>
            <label class="flex flex-col gap-1.5 text-sm font-medium">
              用户输入
              <v-textarea v-model="playground.prompt" :rows="4" placeholder="输入测试问题…" />
            </label>
            <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
              <v-switch v-model="playground.stream" label="流式 SSE 输出" />
              <div class="flex items-center gap-2">
                <v-button
                  v-if="playgroundRunning"
                  variant="danger"
                  size="sm"
                  @click="abortPlayground"
                >
                  停止生成
                </v-button>
                <v-button
                  variant="primary"
                  size="sm"
                  icon="play"
                  :loading="playgroundRunning"
                  @click="runPlayground"
                >
                  发送测试请求
                </v-button>
              </div>
            </div>
          </div>
        </v-card>

        <v-card title="响应结果">
          <div class="space-y-3">
            <div v-if="playgroundStats" class="flex flex-wrap gap-2">
              <v-badge variant="info">模型: {{ playgroundStats.model }}</v-badge>
              <v-badge v-if="playgroundStats.latencyMs" variant="neutral">
                耗时: {{ playgroundStats.latencyMs }}ms
              </v-badge>
              <v-badge v-if="playgroundStats.totalTokens" variant="success">
                Tokens: {{ playgroundStats.totalTokens }}
              </v-badge>
              <v-badge v-if="playgroundStats.warning" variant="warning">
                {{ playgroundStats.warning }}
              </v-badge>
            </div>
            <p v-if="playgroundError" class="text-destructive text-sm" role="alert">
              {{ playgroundError }}
            </p>
            <div
              class="bg-muted/50 min-h-[240px] rounded-lg border p-3.5 text-sm leading-relaxed whitespace-pre-wrap"
            >
              {{
                playgroundOutput ||
                (playgroundRunning
                  ? '正在等待上游模型响应…'
                  : '点击“发送测试请求”验证统一接口调用。')
              }}
            </div>
          </div>
        </v-card>
      </div>
    </template>

    <!-- Modals -->
    <form-dialog
      :open="platformModalOpen"
      :title="editingPlatform ? '编辑 AI 平台' : '新增 AI 平台'"
      description="平台 Code 一旦创建将作为统一调用标识。"
      wide
      @update:open="platformModalOpen = $event"
    >
      <div v-if="!editingPlatform" class="space-y-1.5">
        <span class="text-muted-foreground text-xs">快捷预设</span>
        <div class="flex flex-wrap gap-1.5">
          <v-button
            v-for="preset in AI_PLATFORM_PRESETS"
            :key="preset.id"
            variant="outline"
            size="sm"
            @click="applyPreset(preset)"
          >
            {{ preset.label }}
          </v-button>
        </div>
      </div>

      <div class="grid gap-3 sm:grid-cols-2">
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          平台 Code
          <v-input
            v-model="platformForm.code"
            :disabled="Boolean(editingPlatform)"
            placeholder="例如 openai / deepseek"
            mono
          />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          平台名称
          <v-input v-model="platformForm.name" placeholder="例如 OpenAI" />
        </label>
      </div>

      <div class="grid gap-3 sm:grid-cols-2">
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          协议类型
          <form-select
            v-model="platformForm.protocol"
            :options="[
              { label: 'OpenAI 兼容 (chat/completions)', value: 'openai_compatible' },
              { label: 'Anthropic (v1/messages)', value: 'anthropic' },
              { label: 'Google Gemini (generateContent)', value: 'gemini' },
            ]"
          />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          默认模型
          <v-input v-model="platformForm.defaultModel" placeholder="gpt-4o-mini" mono />
        </label>
      </div>

      <label class="flex flex-col gap-1.5 text-sm font-medium">
        Base URL
        <v-input v-model="platformForm.baseUrl" placeholder="https://api.openai.com/v1" mono />
      </label>

      <label class="flex flex-col gap-1.5 text-sm font-medium">
        支持模型列表（逗号分隔）
        <v-input v-model="platformForm.modelsText" placeholder="gpt-4o-mini, gpt-4o" mono />
      </label>

      <label class="flex flex-col gap-1.5 text-sm font-medium">
        备注说明
        <v-input v-model="platformForm.description" placeholder="可选" />
      </label>

      <v-switch v-model="platformForm.enabled" label="启用此平台" />

      <template #cancel>
        <v-button variant="outline">取消</v-button>
      </template>
      <template #submit>
        <v-button
          variant="primary"
          :loading="savePlatformMutation.isPending.value"
          @click="savePlatformMutation.mutate()"
        >
          {{ editingPlatform ? '保存平台' : '创建平台' }}
        </v-button>
      </template>
    </form-dialog>

    <form-dialog
      :open="accountModalOpen"
      :title="editingAccount ? '编辑 AI 账号' : '新增 AI 账号'"
      description="同一个平台可配置多个账号 Key，并设置独立的每日限额与预警阈值。"
      wide
      @update:open="accountModalOpen = $event"
    >
      <label class="flex flex-col gap-1.5 text-sm font-medium">
        所属平台
        <form-select
          v-model="accountForm.platformId"
          :disabled="Boolean(editingAccount)"
          :options="platforms.map((p) => ({ label: `${p.name} (${p.code})`, value: p.id }))"
        />
      </label>

      <div class="grid gap-3 sm:grid-cols-2">
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          账号 Code
          <v-input
            v-model="accountForm.accountCode"
            :disabled="Boolean(editingAccount)"
            placeholder="例如 main / backup"
            mono
          />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          显示名称
          <v-input v-model="accountForm.displayName" placeholder="主账号 Key" />
        </label>
      </div>

      <label class="flex flex-col gap-1.5 text-sm font-medium">
        API Key
        <v-input
          v-model="accountForm.apiKey"
          type="password"
          :placeholder="editingAccount ? '留空则保留原加密 Key' : '输入上游平台 API Key'"
          mono
        />
      </label>

      <div class="grid gap-3 sm:grid-cols-2">
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          覆盖 Base URL（可选）
          <v-input v-model="accountForm.baseUrlOverride" placeholder="留空继承平台地址" mono />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          覆盖默认模型（可选）
          <v-input v-model="accountForm.defaultModelOverride" placeholder="留空继承平台模型" mono />
        </label>
      </div>

      <div class="grid gap-3 sm:grid-cols-4">
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          RPM 上限
          <v-input
            :model-value="accountForm.rpmLimit"
            type="number"
            @update:model-value="accountForm.rpmLimit = Number($event) || 0"
          />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          每日 Token 限额
          <v-input
            :model-value="accountForm.dailyTokenLimit"
            type="number"
            @update:model-value="accountForm.dailyTokenLimit = Number($event) || 0"
          />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          预警阈值 (%)
          <v-input
            :model-value="accountForm.alertThresholdPct"
            type="number"
            @update:model-value="accountForm.alertThresholdPct = Number($event) || 80"
          />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-medium">
          路由优先级
          <v-input
            :model-value="accountForm.priority"
            type="number"
            @update:model-value="accountForm.priority = Number($event) || 100"
          />
        </label>
      </div>

      <v-switch v-model="accountForm.enabled" label="启用此账号" />

      <template #cancel>
        <v-button variant="outline">取消</v-button>
      </template>
      <template #submit>
        <v-button
          variant="primary"
          :loading="saveAccountMutation.isPending.value"
          @click="saveAccountMutation.mutate()"
        >
          {{ editingAccount ? '保存账号' : '创建账号' }}
        </v-button>
      </template>
    </form-dialog>

    <form-dialog
      :open="tokenModalOpen"
      title="签发 API 访问令牌"
      description="令牌用于第三方项目或服务端脚本通过统一接口调用 AI。"
      @update:open="tokenModalOpen = $event"
    >
      <label class="flex flex-col gap-1.5 text-sm font-medium">
        令牌名称
        <v-input v-model="tokenForm.name" placeholder="例如 Blog 摘要服务" />
      </label>

      <div class="space-y-1.5 text-sm font-medium">
        <span>允许访问的平台（不选则允许全部平台）</span>
        <div class="grid grid-cols-2 gap-2 font-normal">
          <v-checkbox
            v-for="plat in platforms"
            :key="plat.code"
            :model-value="tokenForm.allowedPlatforms.includes(plat.code)"
            :label="`${plat.name} (${plat.code})`"
            @update:model-value="toggleTokenPlatform(plat.code)"
          />
        </div>
      </div>

      <label class="flex flex-col gap-1.5 text-sm font-medium">
        每日 Token 限额（0 为不限）
        <v-input
          :model-value="tokenForm.dailyTokenLimit"
          type="number"
          @update:model-value="tokenForm.dailyTokenLimit = Number($event) || 0"
        />
      </label>

      <v-switch v-model="tokenForm.enabled" label="立即启用" />

      <template #cancel>
        <v-button variant="outline">取消</v-button>
      </template>
      <template #submit>
        <v-button
          variant="primary"
          :loading="createTokenMutation.isPending.value"
          @click="createTokenMutation.mutate()"
        >
          生成令牌
        </v-button>
      </template>
    </form-dialog>

    <confirmation-dialog :state="confirmation" @resolve="resolveConfirmation" />
  </div>
</template>

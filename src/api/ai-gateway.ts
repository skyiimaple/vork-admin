import { api, apiBase, readToken } from './client'
import type { MediaSvgDetail, MediaSvgSummary } from './media-svgs'

export type AiProtocol = 'openai_compatible' | 'anthropic' | 'gemini'

export interface AiChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface AiUsage {
  promptTokens: number
  completionTokens: number
  totalTokens: number
}

export interface AiQuotaWarning {
  usedTokens: number
  dailyLimit: number
  percent: number
}

export interface AiInvokeRequest {
  platformCode: string
  accountCode?: string
  model?: string
  systemPrompt?: string
  messages: AiChatMessage[]
  temperature?: number
  maxTokens?: number
  responseFormat?: 'text' | 'json'
  callerApp?: string
}

export interface AiInvokeResponse {
  content: string
  platformCode: string
  accountCode: string
  model: string
  usage: AiUsage
  latencyMs: number
  quotaWarning?: AiQuotaWarning
}

export type AiStreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'usage'; usage: AiUsage }
  | { type: 'done'; model: string; latencyMs: number; quotaWarning?: AiQuotaWarning }
  | { type: 'error'; message: string }

export interface AiCatalogAccount {
  accountCode: string
  displayName: string
  defaultModel: string | null
  priority: number
}

export interface AiCatalogPlatform {
  code: string
  name: string
  protocol: AiProtocol
  defaultModel: string
  models: string[]
  accounts: AiCatalogAccount[]
}

export interface AiPlatformRecord {
  id: number
  code: string
  name: string
  protocol: AiProtocol
  baseUrl: string
  defaultModel: string
  models: string[]
  extraHeaders: Record<string, string>
  enabled: boolean
  description: string | null
  createdAt: string
  updatedAt: string
}

export interface AiAccountRecord {
  id: number
  platformId: number
  platformCode: string | null
  platformName: string | null
  accountCode: string
  displayName: string
  apiKeyMask: string
  baseUrlOverride: string | null
  defaultModelOverride: string | null
  rpmLimit: number
  dailyTokenLimit: number
  alertThresholdPct: number
  usedTodayTokens: number
  usagePercent: number
  alertState: 'normal' | 'warning' | 'exceeded'
  priority: number
  enabled: boolean
  lastTestedAt: string | null
  lastTestStatus: string | null
  lastError: string | null
  createdAt: string
  updatedAt: string
}

export interface AiAccessTokenRecord {
  id: number
  name: string
  tokenPrefix: string
  allowedPlatforms: string[]
  dailyTokenLimit: number
  usedTodayTokens: number
  enabled: boolean
  expiresAt: string | null
  lastUsedAt: string | null
  createdAt: string
  updatedAt: string
  plainToken?: string
}

export interface AiCallLogRecord {
  id: number
  platformCode: string
  accountCode: string
  model: string
  authType: 'jwt' | 'api_token'
  callerApp: string | null
  promptTokens: number
  completionTokens: number
  totalTokens: number
  latencyMs: number
  status: 'success' | 'error' | 'quota_blocked'
  errorMessage: string | null
  createdAt: string
}

export interface AiCallLogPage {
  list: AiCallLogRecord[]
  pageIndex: number
  pageSize: number
  total: number
}

export interface AiAlertsSummary {
  todayCalls: number
  todayTokens: number
  alertCount: number
  alerts: AiAccountRecord[]
}

export interface AiAccountTestResult {
  ok: boolean
  latencyMs: number
  model: string
  preview: string
}

export interface AiPlatformPreset {
  id: string
  label: string
  code: string
  name: string
  protocol: AiProtocol
  baseUrl: string
  defaultModel: string
  models: string[]
}

export const AI_PLATFORM_PRESETS: readonly AiPlatformPreset[] = [
  {
    id: 'openai',
    label: 'OpenAI',
    code: 'openai',
    name: 'OpenAI',
    protocol: 'openai_compatible',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-6.1-sol',
    models: ['gpt-6.1-sol', 'gpt-6-astra', 'gpt-6-luna'],
  },
  {
    id: 'anthropic',
    label: 'Anthropic',
    code: 'anthropic',
    name: 'Anthropic Claude',
    protocol: 'anthropic',
    baseUrl: 'https://api.anthropic.com',
    defaultModel: 'claude-sonnet-5-6',
    models: ['claude-sonnet-5-6', 'claude-opus-5-6', 'claude-haiku-5-5'],
  },
  {
    id: 'gemini',
    label: 'Gemini',
    code: 'gemini',
    name: 'Google Gemini',
    protocol: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-4-hydrogen',
    models: ['gemini-4-hydrogen', 'gemini-4-neon', 'gemini-3.8-flash'],
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    code: 'deepseek',
    name: 'DeepSeek',
    protocol: 'openai_compatible',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-flash',
    models: ['deepseek-flash', 'deepseek-v4-pro', 'deepseek-chat', 'deepseek-reasoner'],
  },
  {
    id: 'kimi',
    label: 'Kimi',
    code: 'kimi',
    name: 'Kimi (Moonshot)',
    protocol: 'openai_compatible',
    baseUrl: 'https://api.moonshot.cn/v1',
    defaultModel: 'kimi-k3.1-pro',
    models: ['kimi-k3.1-pro', 'kimi-k3.1-pro-highspeed', 'kimi-k3'],
  },
  {
    id: 'glm',
    label: 'GLM',
    code: 'glm',
    name: 'GLM (智谱清言)',
    protocol: 'openai_compatible',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    defaultModel: 'glm-5.4',
    models: ['glm-5.4', 'glm-5.3', 'glm-5.3-flash'],
  },
  {
    id: 'qwen',
    label: 'Qwen',
    code: 'qwen',
    name: 'Qwen (通义千问)',
    protocol: 'openai_compatible',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen3.7-plus',
    models: ['qwen3.7-plus', 'qwen4-max', 'qwen3.7-flash'],
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    code: 'openrouter',
    name: 'OpenRouter',
    protocol: 'openai_compatible',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-6.1-sol',
    models: ['openai/gpt-6.1-sol', 'anthropic/claude-sonnet-5-6', 'google/gemini-4-hydrogen'],
  },
  {
    id: 'custom',
    label: '自定义 OpenAI 兼容',
    code: 'custom-ai',
    name: 'Custom Compatible',
    protocol: 'openai_compatible',
    baseUrl: 'https://api.example.com/v1',
    defaultModel: 'gpt-6.1-sol',
    models: ['gpt-6.1-sol'],
  },
]

async function* streamAi(
  req: AiInvokeRequest,
  signal?: AbortSignal,
): AsyncGenerator<AiStreamEvent> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'text/event-stream',
  }
  const token = readToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(`${apiBase()}/api/v1/ai/stream`, {
    method: 'POST',
    headers,
    body: JSON.stringify(req),
    signal,
  })
  if (!response.ok || !response.body) {
    const errBody = (await response.json().catch(() => null)) as { message?: string } | null
    throw new Error(errBody?.message || `AI 流式请求失败 (${response.status})`)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const chunks = buffer.split(/\r?\n\r?\n/)
      buffer = chunks.pop() ?? ''
      for (const chunk of chunks) {
        const lines = chunk.split(/\r?\n/)
        const dataLines = lines
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice(5).trim())
        if (!dataLines.length) continue
        const raw = dataLines.join('\n')
        if (raw === '[DONE]') return
        let parsed: AiStreamEvent
        try {
          parsed = JSON.parse(raw) as AiStreamEvent
        } catch {
          continue
        }
        if (parsed.type === 'error') throw new Error(parsed.message || 'AI 流式响应错误')
        yield parsed
      }
    }
  } finally {
    reader.releaseLock()
  }
}

export function createAdminVorkClient() {
  return {
    media: {
      listSvgs(category?: string) {
        const qs = category ? `?category=${encodeURIComponent(category)}` : ''
        return api<MediaSvgSummary[]>(`/api/v1/media/svgs${qs}`)
      },
      getSvg(code: string) {
        return api<MediaSvgDetail>(`/api/v1/media/svgs/${encodeURIComponent(code)}`)
      },
    },
    ai: {
      catalog() {
        return api<AiCatalogPlatform[]>('/api/v1/ai/catalog')
      },
      invoke(req: AiInvokeRequest) {
        return api<AiInvokeResponse>('/api/v1/ai/invoke', {
          method: 'POST',
          body: JSON.stringify(req),
        })
      },
      stream: streamAi,
    },
  }
}

export function listPlatforms() {
  return api<AiPlatformRecord[]>('/api/v1/admin/ai/platforms')
}

export function createPlatform(payload: {
  code: string
  name: string
  protocol: AiProtocol
  baseUrl: string
  defaultModel: string
  models: string[]
  enabled: boolean
  description?: string
}) {
  return api<AiPlatformRecord>('/api/v1/admin/ai/platforms', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updatePlatform(
  id: number,
  payload: Partial<{
    name: string
    protocol: AiProtocol
    baseUrl: string
    defaultModel: string
    models: string[]
    enabled: boolean
    description: string | null
  }>,
) {
  return api<AiPlatformRecord>(`/api/v1/admin/ai/platforms/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function deletePlatform(id: number) {
  return api<null>(`/api/v1/admin/ai/platforms/${id}`, { method: 'DELETE' })
}

export function listAccounts(platformId?: number) {
  const qs = platformId ? `?platformId=${platformId}` : ''
  return api<AiAccountRecord[]>(`/api/v1/admin/ai/accounts${qs}`)
}

export function createAccount(payload: {
  platformId: number
  accountCode: string
  displayName: string
  apiKey: string
  baseUrlOverride?: string | null
  defaultModelOverride?: string | null
  rpmLimit: number
  dailyTokenLimit: number
  alertThresholdPct: number
  priority: number
  enabled: boolean
}) {
  return api<AiAccountRecord>('/api/v1/admin/ai/accounts', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateAccount(
  id: number,
  payload: Partial<{
    displayName: string
    apiKey: string
    baseUrlOverride: string | null
    defaultModelOverride: string | null
    rpmLimit: number
    dailyTokenLimit: number
    alertThresholdPct: number
    priority: number
    enabled: boolean
  }>,
) {
  return api<AiAccountRecord>(`/api/v1/admin/ai/accounts/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function deleteAccount(id: number) {
  return api<null>(`/api/v1/admin/ai/accounts/${id}`, { method: 'DELETE' })
}

export function testAccount(id: number) {
  return api<AiAccountTestResult>(`/api/v1/admin/ai/accounts/${id}/test`, { method: 'POST' })
}

export function listTokens() {
  return api<AiAccessTokenRecord[]>('/api/v1/admin/ai/tokens')
}

export function createToken(payload: {
  name: string
  allowedPlatforms: string[]
  dailyTokenLimit: number
  enabled: boolean
}) {
  return api<AiAccessTokenRecord>('/api/v1/admin/ai/tokens', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateToken(
  id: number,
  payload: Partial<{
    name: string
    allowedPlatforms: string[]
    dailyTokenLimit: number
    enabled: boolean
  }>,
) {
  return api<AiAccessTokenRecord>(`/api/v1/admin/ai/tokens/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function deleteToken(id: number) {
  return api<null>(`/api/v1/admin/ai/tokens/${id}`, { method: 'DELETE' })
}

export function listLogs(params: {
  platformCode?: string
  accountCode?: string
  status?: string
  pageIndex?: number
  pageSize?: number
}) {
  const qs = new URLSearchParams()
  if (params.platformCode) qs.set('platformCode', params.platformCode)
  if (params.accountCode) qs.set('accountCode', params.accountCode)
  if (params.status) qs.set('status', params.status)
  if (params.pageIndex) qs.set('pageIndex', String(params.pageIndex))
  if (params.pageSize) qs.set('pageSize', String(params.pageSize))
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return api<AiCallLogPage>(`/api/v1/admin/ai/logs${suffix}`)
}

export function getAiAlerts() {
  return api<AiAlertsSummary>('/api/v1/admin/ai/alerts')
}

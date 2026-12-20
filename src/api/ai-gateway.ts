import { createVorkClient } from '@telosia/vork-sdk'
import type { AiProtocol } from '@telosia/vork-sdk'
import { api, apiBase, readToken } from './client'

export type { AiProtocol }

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
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4o', 'o3-mini'],
  },
  {
    id: 'anthropic',
    label: 'Anthropic',
    code: 'anthropic',
    name: 'Anthropic Claude',
    protocol: 'anthropic',
    baseUrl: 'https://api.anthropic.com',
    defaultModel: 'claude-3-5-sonnet-latest',
    models: ['claude-3-5-sonnet-latest', 'claude-3-5-haiku-latest'],
  },
  {
    id: 'gemini',
    label: 'Gemini',
    code: 'gemini',
    name: 'Google Gemini',
    protocol: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-2.5-flash',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro'],
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    code: 'deepseek',
    name: 'DeepSeek',
    protocol: 'openai_compatible',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    models: ['deepseek-chat', 'deepseek-reasoner'],
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    code: 'openrouter',
    name: 'OpenRouter',
    protocol: 'openai_compatible',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
    models: ['openai/gpt-4o-mini', 'anthropic/claude-3.5-sonnet'],
  },
  {
    id: 'custom',
    label: '自定义 OpenAI 兼容',
    code: 'custom-ai',
    name: 'Custom Compatible',
    protocol: 'openai_compatible',
    baseUrl: 'https://api.example.com/v1',
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini'],
  },
]

export function createAdminVorkClient() {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://127.0.0.1:3000'
  const base = apiBase() || origin
  return createVorkClient({
    baseUrl: `${base}/api/v1`,
    getToken: readToken,
  })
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

import { collectPages, type Envelope, type Page } from './response'

const TOKEN_KEY = 'manage-token'

export function apiBase() {
  return (import.meta.env.VITE_BLOG_API_BASE ?? '').replace(/\/$/, '')
}

export function readToken() {
  return localStorage.getItem(TOKEN_KEY) ?? ''
}

export function writeToken(token: string) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message)
  }
}

export function errorMessage(reason: unknown) {
  return reason instanceof Error ? reason.message : '请求失败'
}

function isFormData(body: BodyInit | null | undefined): body is FormData {
  return typeof FormData !== 'undefined' && body instanceof FormData
}

async function authorizedFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  const token = readToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  try {
    return await fetch(`${apiBase()}${path}`, { ...init, headers })
  } catch {
    throw new ApiError('连不上 API 服务，请检查网络及服务地址。', 0, 'NETWORK')
  }
}

async function throwApiError(
  path: string,
  response: Response,
  fallback = '请求失败',
): Promise<never> {
  const result = (await response.json().catch(() => ({}))) as Envelope<unknown>
  if (response.status === 401 && !path.endsWith('/api/v1/auth/login')) writeToken('')
  throw new ApiError(result.message || fallback, response.status, String(result.code ?? 'ERROR'))
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.body != null && !isFormData(init.body) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const response = await authorizedFetch(path, { ...init, headers })
  if (response.status === 204) return undefined as T
  const result = (await response.json().catch(() => ({}))) as Envelope<T>
  if (!response.ok || result.success !== true) {
    if (response.status === 401 && !path.endsWith('/api/v1/auth/login')) writeToken('')
    throw new ApiError(
      result.message || '请求失败',
      response.status,
      String(result.code ?? 'ERROR'),
    )
  }
  return result.data
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const collection = /^\/api\/v1\/admin\/(users|roles|permissions|menus)$/.exec(path)?.[1]
  if (collection && (!init.method || init.method.toUpperCase() === 'GET')) {
    const list = await collectPages<unknown>((pageIndex, pageSize) =>
      request<Page<unknown>>(`${path}?pageIndex=${pageIndex}&pageSize=${pageSize}`, init),
    )
    return { [collection]: list } as T
  }
  return request<T>(path, init)
}

export async function apiForm<T>(path: string, body: FormData): Promise<T> {
  return request<T>(path, { method: 'POST', body })
}

export async function apiBlob(
  path: string,
): Promise<{ blob: Blob; contentType: string; filename: string | null }> {
  const headers = new Headers()
  headers.set('Accept', '*/*')
  const response = await authorizedFetch(path, { headers })
  if (!response.ok) await throwApiError(path, response, '无法读取文件内容')
  const blob = await response.blob()
  const disposition = response.headers.get('Content-Disposition') ?? ''
  const utfName = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1]
  const asciiName = /filename="([^"]+)"/i.exec(disposition)?.[1]
  return {
    blob,
    contentType: response.headers.get('Content-Type') || blob.type || 'application/octet-stream',
    filename: utfName ? decodeURIComponent(utfName) : (asciiName ?? null),
  }
}

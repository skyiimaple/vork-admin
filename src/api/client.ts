import axios, { type AxiosResponse, type Method } from 'axios'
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

function normalizeHeaders(input?: HeadersInit): Record<string, string> {
  const result: Record<string, string> = {}
  if (!input) return result
  if (input instanceof Headers) {
    input.forEach((value, key) => {
      result[key] = value
    })
    return result
  }
  if (Array.isArray(input)) {
    for (const [key, value] of input) {
      result[key] = value
    }
    return result
  }
  return { ...input }
}

function hasHeader(headers: Record<string, string>, name: string): boolean {
  const lower = name.toLowerCase()
  return Object.keys(headers).some((key) => key.toLowerCase() === lower)
}

function readHeader(headers: Record<string, unknown> | undefined, name: string): string {
  if (!headers) return ''
  const lower = name.toLowerCase()
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === lower && value != null) return String(value)
  }
  return ''
}

async function parseErrorEnvelope(data: unknown): Promise<Partial<Envelope<unknown>>> {
  if (data instanceof Blob) {
    try {
      const text = await data.text()
      const parsed: unknown = JSON.parse(text)
      if (parsed && typeof parsed === 'object') return parsed as Partial<Envelope<unknown>>
    } catch {
      return {}
    }
  }
  if (data && typeof data === 'object') return data as Partial<Envelope<unknown>>
  return {}
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = normalizeHeaders(init.headers)
  if (!hasHeader(headers, 'Accept')) headers.Accept = 'application/json'
  if (init.body != null && !isFormData(init.body) && !hasHeader(headers, 'Content-Type')) {
    headers['Content-Type'] = 'application/json'
  }
  const token = readToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let response: AxiosResponse<Envelope<T>>
  try {
    response = await axios.request<Envelope<T>>({
      url: `${apiBase()}${path}`,
      method: (init.method ?? 'GET').toUpperCase() as Method,
      headers,
      data: init.body ?? undefined,
      signal: init.signal ?? undefined,
      validateStatus: () => true,
    })
  } catch {
    throw new ApiError('连不上 API 服务，请检查网络及服务地址。', 0, 'NETWORK')
  }

  if (response.status === 204) return undefined as T
  const result = (
    response.data && typeof response.data === 'object' ? response.data : {}
  ) as Partial<Envelope<T>>
  const ok = response.status >= 200 && response.status < 300
  if (!ok || result.success !== true) {
    if (response.status === 401 && !path.endsWith('/api/v1/auth/login')) writeToken('')
    throw new ApiError(
      result.message || '请求失败',
      response.status,
      String(result.code ?? 'ERROR'),
    )
  }
  return result.data as T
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
  const headers: Record<string, string> = { Accept: '*/*' }
  const token = readToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let response: AxiosResponse<Blob>
  try {
    response = await axios.request<Blob>({
      url: `${apiBase()}${path}`,
      method: 'GET',
      headers,
      responseType: 'blob',
      validateStatus: () => true,
    })
  } catch {
    throw new ApiError('连不上 API 服务，请检查网络及服务地址。', 0, 'NETWORK')
  }

  if (response.status < 200 || response.status >= 300) {
    const result = await parseErrorEnvelope(response.data)
    if (response.status === 401 && !path.endsWith('/api/v1/auth/login')) writeToken('')
    throw new ApiError(
      result.message || '无法读取文件内容',
      response.status,
      String(result.code ?? 'ERROR'),
    )
  }

  const blob =
    response.data instanceof Blob ? response.data : new Blob([response.data as BlobPart])
  const disposition = readHeader(response.headers as Record<string, unknown>, 'content-disposition')
  const utfName = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1]
  const asciiName = /filename="([^"]+)"/i.exec(disposition)?.[1]
  return {
    blob,
    contentType:
      readHeader(response.headers as Record<string, unknown>, 'content-type') ||
      blob.type ||
      'application/octet-stream',
    filename: utfName ? decodeURIComponent(utfName) : (asciiName ?? null),
  }
}

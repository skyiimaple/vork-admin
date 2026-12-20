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

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.body != null) headers.set('Content-Type', 'application/json')
  const token = readToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  let response: Response
  try {
    response = await fetch(`${apiBase()}${path}`, { ...init, headers })
  } catch {
    throw new ApiError('连不上 API 服务，请检查网络及服务地址。', 0, 'NETWORK')
  }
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
  const collection = /^\/api\/v1\/admin\/(posts|users|roles|permissions|menus)$/.exec(path)?.[1]
  if (collection && (!init.method || init.method.toUpperCase() === 'GET')) {
    const list = await collectPages<unknown>((pageIndex, pageSize) =>
      request<Page<unknown>>(`${path}?pageIndex=${pageIndex}&pageSize=${pageSize}`, init),
    )
    return { [collection]: list } as T
  }
  return request<T>(path, init)
}

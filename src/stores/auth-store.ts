import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api, readToken, writeToken } from '@/api/client'
import type { AuthResponse, SetupResponse, User } from '@/api/types'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(readToken())
  const user = ref<User | null>(null)
  const ready = ref(false)
  let pending: Promise<void> | null = null

  const isAdmin = computed(() => user.value?.role === 'ADMIN')

  function canAccessAdmin(account: User | null): boolean {
    if (!account) return false
    return account.role === 'ADMIN' || account.permissions.length > 0
  }

  function can(code: string) {
    if (!user.value) return false
    if (user.value.role === 'ADMIN') return true
    return user.value.permissions.includes(code)
  }

  async function restore() {
    if (ready.value) return
    if (!token.value) {
      ready.value = true
      return
    }
    if (!pending) {
      pending = api<User>('/api/v1/auth/me')
        .then((current) => {
          if (!canAccessAdmin(current)) {
            token.value = ''
            user.value = null
            writeToken('')
            return
          }
          user.value = current
        })
        .catch(() => {
          token.value = ''
          user.value = null
          writeToken('')
        })
        .finally(() => {
          ready.value = true
          pending = null
        })
    }
    await pending
  }

  async function login(username: string, password: string) {
    const result = await api<AuthResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    })
    if (!canAccessAdmin(result.user)) {
      token.value = ''
      user.value = null
      writeToken('')
      throw new Error('该账号仅限协作空间使用，无权登录管理后台')
    }
    token.value = result.token
    user.value = result.user
    ready.value = true
    writeToken(result.token)
  }

  async function register(username: string, password: string, displayName: string) {
    await api('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password, displayName }),
    })
    await login(username, password)
  }

  function logout() {
    token.value = ''
    user.value = null
    ready.value = true
    writeToken('')
  }

  async function setup() {
    return api<SetupResponse>('/api/v1/auth/setup')
  }

  return { token, user, ready, isAdmin, can, restore, login, register, logout, setup }
})

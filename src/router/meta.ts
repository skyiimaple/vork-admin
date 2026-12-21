import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    requiresAuth?: boolean
    group?: 'overview' | 'content' | 'blog' | 'system'
    permission?: string
    permissionAny?: string[]
    bleed?: boolean
  }
}

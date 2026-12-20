import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    requiresAuth?: boolean
    group?: 'overview' | 'content' | 'system'
    permission?: string
    permissionAny?: string[]
    bleed?: boolean
  }
}

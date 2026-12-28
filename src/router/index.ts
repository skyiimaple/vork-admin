import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth-store'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/login', component: () => import('@/views/login.vue'), meta: { title: '登录' } },
    {
      path: '/register',
      component: () => import('@/views/login.vue'),
      meta: { title: '注册管理员' },
    },
    {
      path: '/',
      component: () => import('@/components/admin-shell.vue'),
      meta: { requiresAuth: true },
      children: [
        { path: '', redirect: '/dashboard' },
        {
          path: 'dashboard',
          component: () => import('@/views/dashboard.vue'),
          meta: { title: '看板', group: 'overview', permission: 'dashboard:view' },
        },
        {
          path: 'analytics',
          component: () => import('@/views/analytics.vue'),
          meta: { title: '访问统计', group: 'overview', permission: 'analytics:read' },
        },
        {
          path: 'chats',
          component: () => import('@/views/chats.vue'),
          meta: { title: 'Chats', group: 'overview', permission: 'chat:view' },
        },
        {
          path: 'articles',
          component: () => import('@/views/articles.vue'),
          meta: { title: '文章', group: 'content', permission: 'article:list' },
        },
        {
          path: 'articles/new',
          component: () => import('@/views/article-editor.vue'),
          meta: {
            title: '新文章',
            group: 'content',
            permissionAny: ['article:write', 'article:publish'],
            bleed: true,
          },
        },
        {
          path: 'articles/:id/edit',
          component: () => import('@/views/article-editor.vue'),
          meta: {
            title: '编辑文章',
            group: 'content',
            permissionAny: ['article:write', 'article:publish'],
            bleed: true,
          },
        },
        {
          path: 'media-svgs',
          component: () => import('@/views/media-svgs.vue'),
          meta: { title: 'SVG 动图库', group: 'content', permission: 'media:manage' },
        },
        {
          path: 'miniapp-config',
          component: () => import('@/views/miniapp-config.vue'),
          meta: { title: '小程序配置', group: 'content', permission: 'miniapp:manage' },
        },
        {
          path: 'categories',
          component: () => import('@/views/categories.vue'),
          meta: {
            title: '文章分类',
            group: 'content',
            permissionAny: ['article:list', 'article:write'],
          },
        },
        {
          path: 'publish-tokens',
          component: () => import('@/views/publish-tokens.vue'),
          meta: { title: '发布令牌', group: 'content', permission: 'article:token' },
        },
        {
          path: 'article-audit-logs',
          component: () => import('@/views/article-audit-logs.vue'),
          meta: { title: '文章审计', group: 'blog', permission: 'article:list' },
        },
        {
          path: 'blog-comments',
          component: () => import('@/views/blog-comments.vue'),
          meta: { title: '评论管理', group: 'blog', permission: 'article:list' },
        },
        {
          path: 'blog-works',
          component: () => import('@/views/blog-works.vue'),
          meta: {
            title: '作品管理',
            group: 'blog',
            permissionAny: ['article:list', 'article:write'],
          },
        },
        {
          path: 'blog-bookmarks',
          component: () => import('@/views/blog-bookmarks.vue'),
          meta: {
            title: '开源书签',
            group: 'blog',
            permissionAny: ['article:list', 'article:write'],
          },
        },
        {
          path: 'blog-archives',
          component: () => import('@/views/blog-archives.vue'),
          meta: { title: '时间归档', group: 'blog', permission: 'article:list' },
        },
        {
          path: 'blog-profile',
          component: () => import('@/views/blog-profile.vue'),
          meta: {
            title: '关于与名片',
            group: 'blog',
            permissionAny: ['article:list', 'article:write'],
          },
        },
        {
          path: 'blog-navigation',
          component: () => import('@/views/blog-navigation.vue'),
          meta: {
            title: '导航与外链',
            group: 'blog',
            permissionAny: ['article:list', 'article:write'],
          },
        },
        {
          path: 'files',
          component: () => import('@/views/files.vue'),
          meta: { title: '文件库', group: 'blog', permission: 'file:list' },
        },
        {
          path: 'files/:id',
          component: () => import('@/views/file-preview.vue'),
          meta: { title: '文件预览', group: 'blog', permission: 'file:list' },
        },
        {
          path: 'ai-gateway',
          component: () => import('@/views/ai-gateway.vue'),
          meta: { title: 'AI 平台中心', group: 'system', permission: 'ai:manage' },
        },
        {
          path: 'users',
          component: () => import('@/views/users.vue'),
          meta: { title: '用户', group: 'system', permission: 'user:list' },
        },
        {
          path: 'roles',
          component: () => import('@/views/roles.vue'),
          meta: { title: '角色', group: 'system', permission: 'role:manage' },
        },
        {
          path: 'menus',
          component: () => import('@/views/menus.vue'),
          meta: { title: '菜单', group: 'system', permission: 'menu:manage' },
        },
        {
          path: 'permissions',
          component: () => import('@/views/permissions.vue'),
          meta: { title: '权限', group: 'system', permission: 'permission:manage' },
        },
        {
          path: 'account',
          component: () => import('@/views/account.vue'),
          meta: { title: '账户', group: 'system' },
        },
        {
          path: 'forbidden',
          component: () => import('@/views/forbidden.vue'),
          meta: { title: '没有权限' },
        },
        { path: 'posts', redirect: '/articles' },
        { path: 'posts/new', redirect: '/articles/new' },
        { path: 'posts/:id', redirect: (to) => `/articles/${String(to.params.id)}/edit` },
      ],
    },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.restore()
  if (to.path === '/register') {
    const setup = await auth.setup().catch(() => null)
    if (!setup?.registrationOpen) return { path: '/login' }
  }
  if (to.matched.some((record) => record.meta.requiresAuth) && !auth.token) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }
  if ((to.path === '/login' || to.path === '/register') && auth.token) return { path: '/dashboard' }
  const any = to.meta.permissionAny
  const one = to.meta.permission
  const allowed = Array.isArray(any)
    ? any.some((code) => auth.can(String(code)))
    : typeof one === 'string'
      ? auth.can(one)
      : true
  if (!allowed) return { path: '/forbidden' }
})

router.afterEach((to) => {
  document.title = `${String(to.meta.title || 'manage')} · vork manage`
})

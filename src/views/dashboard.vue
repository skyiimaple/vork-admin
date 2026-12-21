<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query'
import { computed } from 'vue'
import { VButton, VCard, VIcon, VStatCard } from 'vork-ui'
import { getAiAlerts } from '@/api/ai-gateway'
import { siteLabels, type AnalyticsSite, type AnalyticsSummary } from '@/api/analytics'
import { listAdminPosts } from '@/api/blog'
import { ApiError, api } from '@/api/client'
import type { RoleRecord, User } from '@/api/types'
import StatusBadge from '@/components/status-badge.vue'
import { useAuthStore } from '@/stores/auth-store'
import { formatShanghai } from '@/utils/time'

const auth = useAuthStore()

function quiet(error: unknown) {
  return error instanceof ApiError && (error.status === 401 || error.status === 403)
}

const analyticsQuery = useQuery({
  queryKey: ['analytics', 'summary', 1, 'all'],
  enabled: computed(() => auth.can('analytics:read')),
  queryFn: () => api<AnalyticsSummary>('/api/v1/admin/analytics/summary?days=1&site=all'),
  retry: false,
})
const postsQuery = useQuery({
  queryKey: ['posts', 'dashboard'],
  enabled: computed(() => auth.can('article:list')),
  queryFn: async () => {
    const [recentPage, publishedPage, draftPage] = await Promise.all([
      listAdminPosts({ pageIndex: 1, pageSize: 20 }),
      listAdminPosts({ pageIndex: 1, pageSize: 1, status: 'PUBLISHED' }),
      listAdminPosts({ pageIndex: 1, pageSize: 1, status: 'DRAFT' }),
    ])
    return {
      recent: [...recentPage.list]
        .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
        .slice(0, 5),
      total: recentPage.total,
      published: publishedPage.total,
      drafts: draftPage.total,
    }
  },
  retry: (count, error) => !quiet(error) && count < 1,
})
const usersQuery = useQuery({
  queryKey: ['users'],
  enabled: computed(() => auth.can('user:list') || auth.can('user:manage')),
  queryFn: () => api<{ users: User[] }>('/api/v1/admin/users'),
  retry: (count, error) => !quiet(error) && count < 1,
})
const rolesQuery = useQuery({
  queryKey: ['roles'],
  enabled: computed(() => auth.can('role:manage')),
  queryFn: () => api<{ roles: RoleRecord[] }>('/api/v1/admin/roles'),
  retry: (count, error) => !quiet(error) && count < 1,
})
const aiAlertsQuery = useQuery({
  queryKey: ['ai', 'alerts'],
  enabled: computed(() => auth.can('ai:manage')),
  queryFn: getAiAlerts,
  retry: (count, error) => !quiet(error) && count < 1,
})

const recent = computed(() => postsQuery.data.value?.recent ?? [])
const cards = computed(() => [
  { label: '文章总数', value: postsQuery.data.value ? String(postsQuery.data.value.total) : '—' },
  {
    label: '已发布',
    value: postsQuery.data.value ? String(postsQuery.data.value.published) : '—',
  },
  {
    label: '用户',
    value: usersQuery.data.value ? String(usersQuery.data.value.users.length) : '—',
  },
  {
    label: '角色',
    value: rolesQuery.data.value ? String(rolesQuery.data.value.roles.length) : '—',
  },
])
const dashboardStats = computed(() => {
  if (auth.can('analytics:read')) {
    return [
      {
        label: '今日访问人数',
        value: analyticsQuery.data.value?.metrics.visitors ?? '—',
        icon: 'users',
      },
      {
        label: '今日访问次数',
        value: analyticsQuery.data.value?.metrics.visits ?? '—',
        icon: 'chart-no-axes-combined',
      },
      {
        label: '今日浏览量 PV',
        value: analyticsQuery.data.value?.metrics.pageViews ?? '—',
        icon: 'eye',
      },
      {
        label: '今日回访人数',
        value: analyticsQuery.data.value?.metrics.returningVisitors ?? '—',
        icon: 'rotate-cw',
      },
    ]
  }
  return cards.value.map((card, index) => ({
    ...card,
    icon: ['file-text', 'send', 'users', 'shield'][index],
  }))
})
const siteRows = computed(() => {
  const rows = analyticsQuery.data.value?.sites ?? []
  const max = Math.max(1, ...rows.map((row) => row.visitors))
  return [...rows]
    .sort((a, b) => b.visitors - a.visitors)
    .map((row) => ({
      ...row,
      label: siteLabels[row.site as AnalyticsSite] || row.site,
      percent: Math.max(4, Math.round((row.visitors / max) * 100)),
    }))
})
const draftCount = computed(() => postsQuery.data.value?.drafts ?? 0)
const attentionItems = computed(() => {
  const items = (aiAlertsQuery.data.value?.alerts ?? []).slice(0, 3).map((alert) => ({
    icon: 'triangle-alert',
    title: `${alert.platformCode} / ${alert.accountCode} 配额预警`,
    detail: alert.alertState === 'exceeded' ? '已超过今日额度' : '接近日配额上限',
    route: '/ai-gateway',
  }))
  if (draftCount.value) {
    items.unshift({
      icon: 'file-text',
      title: `${draftCount.value} 篇文章待发布`,
      detail: '查看草稿并继续编辑',
      route: '/articles',
    })
  }
  return items.slice(0, 4)
})
const welcomeDate = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  timeZone: 'Asia/Shanghai',
}).format(new Date())
</script>

<template>
  <div class="dashboard-welcome">
    <div>
      <p class="dashboard-eyebrow">{{ welcomeDate }}</p>
      <h1>早上好，{{ auth.user?.displayName || auth.user?.username }} <span>☀️</span></h1>
      <p class="text-muted-foreground mt-1 text-xs">这是今天的业务概览，祝你工作顺利。</p>
    </div>
    <v-button
      v-if="auth.can('article:write') || auth.can('article:publish')"
      variant="primary"
      icon="plus"
      @click="$router.push('/articles/new')"
    >
      新建文章
    </v-button>
  </div>

  <section class="dashboard-stat-grid" aria-label="业务概览">
    <v-stat-card
      v-for="stat in dashboardStats"
      :key="stat.label"
      :label="stat.label"
      :value="stat.value"
      :icon="stat.icon"
      hint="今日实时数据"
    />
  </section>

  <section class="dashboard-grid">
    <v-card title="访问站点分布" subtitle="今日各站点访问人数">
      <template #actions>
        <router-link class="dashboard-card-link" to="/analytics">查看统计</router-link>
      </template>
      <p v-if="!auth.can('analytics:read')" class="dashboard-empty">当前账号没有访问统计权限。</p>
      <p v-else-if="analyticsQuery.isPending.value" class="dashboard-empty" role="status">
        正在加载访问数据…
      </p>
      <div v-else-if="analyticsQuery.isError.value" class="dashboard-empty" role="alert">
        <span>访问数据加载失败。</span>
        <v-button variant="ghost" size="sm" @click="analyticsQuery.refetch()">重试</v-button>
      </div>
      <div v-else-if="siteRows.length" class="site-breakdown">
        <div v-for="site in siteRows" :key="site.site" class="site-breakdown__row">
          <span>{{ site.label }}</span>
          <div class="site-breakdown__track" aria-hidden="true">
            <span :style="{ width: `${site.percent}%` }" />
          </div>
          <strong>{{ site.visitors.toLocaleString('zh-CN') }}</strong>
        </div>
        <p class="text-muted-foreground mt-3 text-[11px]">
          访客按匿名浏览器 ID 去重，统计日期为上海时间。
        </p>
      </div>
      <p v-else class="dashboard-empty">今日还没有站点访问数据。</p>
    </v-card>

    <v-card title="待处理事项" subtitle="需要跟进的内容与配额">
      <template #actions>
        <router-link class="dashboard-card-link" to="/articles">查看内容</router-link>
      </template>
      <p
        v-if="
          (auth.can('article:list') && postsQuery.isPending.value) ||
          (auth.can('ai:manage') && aiAlertsQuery.isPending.value)
        "
        class="dashboard-empty"
        role="status"
      >
        正在检查待处理事项…
      </p>
      <div v-else-if="attentionItems.length" class="dashboard-attention-list">
        <router-link
          v-for="item in attentionItems"
          :key="item.title"
          :to="item.route"
          class="dashboard-attention-row"
        >
          <span class="dashboard-attention-icon"><v-icon :name="item.icon" :size="15" /></span>
          <span class="dashboard-attention-copy">
            <strong>{{ item.title }}</strong>
            <small>{{ item.detail }}</small>
          </span>
          <v-icon name="chevron-right" :size="14" />
        </router-link>
      </div>
      <p v-else class="dashboard-empty">当前没有待处理事项。</p>
    </v-card>
  </section>

  <section class="dashboard-grid dashboard-grid--lower">
    <v-card title="最近更新" subtitle="按文章更新时间排序">
      <template #actions>
        <router-link class="dashboard-card-link" to="/articles">查看全部</router-link>
      </template>
      <p v-if="!auth.can('article:list')" class="dashboard-empty">当前账号没有文章查看权限。</p>
      <p v-else-if="postsQuery.isPending.value" class="dashboard-empty" role="status">
        正在加载文章…
      </p>
      <div v-else-if="postsQuery.isError.value" class="dashboard-empty" role="alert">
        <span>文章加载失败。</span>
        <v-button variant="ghost" size="sm" @click="postsQuery.refetch()">重试</v-button>
      </div>
      <div v-else-if="recent.length" class="dashboard-recent-list">
        <div v-for="post in recent" :key="post.id" class="dashboard-recent-row">
          <span class="dashboard-recent-icon"><v-icon name="file-text" :size="14" /></span>
          <div class="dashboard-recent-copy">
            <router-link
              v-if="auth.can('article:write') || auth.can('article:publish')"
              :to="`/articles/${post.id}/edit`"
              class="dashboard-recent-title"
            >
              {{ post.title }}
            </router-link>
            <strong v-else class="dashboard-recent-title">{{ post.title }}</strong>
            <small>{{ formatShanghai(post.updatedAt) }}</small>
          </div>
          <status-badge
            :label="post.status === 'PUBLISHED' ? '已发布' : '草稿'"
            :active="post.status === 'PUBLISHED'"
          />
        </div>
      </div>
      <div v-else class="dashboard-empty">
        <p>还没有文章，从第一篇草稿开始。</p>
        <router-link class="dashboard-card-link mt-2 inline-block" to="/articles"
          >去写一篇</router-link
        >
      </div>
    </v-card>

    <v-card title="系统概览" subtitle="内容、账号和 AI 网关">
      <template #actions>
        <router-link class="dashboard-card-link" to="/account">账户设置</router-link>
      </template>
      <div class="dashboard-system-stats">
        <div v-for="card in cards" :key="card.label" class="dashboard-system-stat">
          <span>{{ card.label }}</span>
          <strong>{{ card.value }}</strong>
        </div>
        <template v-if="auth.can('ai:manage')">
          <div class="dashboard-system-stat">
            <span>今日 AI 调用</span>
            <strong>{{ aiAlertsQuery.data.value?.todayCalls ?? '—' }}</strong>
          </div>
          <div class="dashboard-system-stat">
            <span>今日 Token 消耗</span>
            <strong>{{
              aiAlertsQuery.data.value?.todayTokens.toLocaleString('zh-CN') ?? '—'
            }}</strong>
          </div>
        </template>
      </div>
      <p class="dashboard-login-note">
        上次登录：{{
          auth.user?.previousLoginAt
            ? formatShanghai(auth.user.previousLoginAt)
            : auth.user?.lastLoginAt
              ? '首次登录'
              : '暂无登录记录'
        }}
        <span>仅记录成功登录，时间为上海时间。</span>
      </p>
    </v-card>
  </section>
</template>

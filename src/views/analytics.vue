<script setup lang="ts">
import type { ColumnDef } from '@tanstack/vue-table'
import { computed, h } from 'vue'
import { errorMessage } from '@/api/client'
import {
  regionLabel,
  siteLabels,
  type AnalyticsDays,
  type AnalyticsEvent,
  type AnalyticsSite,
  type AnalyticsVisitor,
} from '@/api/analytics'
import DataTable from '@/components/data-table.vue'
import PageAudience from '@/components/page-audience.vue'
import FormDialog from '@/components/form-dialog.vue'
import type { ListFeatures } from '@/components/list-features'
import ListFrame from '@/components/list-frame.vue'
import { VButton } from 'vork-ui'
import { useAnalytics } from '@/composables/use-analytics'
import { useClientTable } from '@/composables/use-client-table'
import { guestLabel, visitorLabel } from '@/utils/visitor-label'
import { formatShanghai } from '@/utils/time'

const {
  site,
  days,
  visitorPage,
  eventPage,
  visitorId,
  summary,
  visitors,
  detail,
  openVisitor,
  closeVisitor,
} = useAnalytics()
const dayOptions: { value: AnalyticsDays; label: string }[] = [
  { value: 1, label: '今日' },
  { value: 7, label: '近7天' },
  { value: 30, label: '近30天' },
  { value: 90, label: '近90天' },
]
const siteOptions = Object.entries(siteLabels) as [AnalyticsSite, string][]
const metricLabels = {
  visitors: '访问人数',
  visits: '访问次数',
  pageViews: '页面浏览量 PV',
  returningVisitors: '回访人数',
}
type VisitorRow = AnalyticsVisitor & { id: number }
type EventRow = AnalyticsEvent & { id: number }
const visitorRows = computed(() =>
  (visitors.data.value?.list ?? []).map((row, id) => ({ ...row, id })),
)
const eventRows = computed(() =>
  (detail.data.value?.events.list ?? []).map((row, id) => ({ ...row, id })),
)
const visitorColumns: ColumnDef<ListFeatures, VisitorRow>[] = [
  {
    id: 'visitor',
    header: '访客 / 登录账号 / 地区',
    cell: ({ row }) =>
      h('div', { class: 'min-w-0 space-y-1' }, [
        h(
          VButton,
          {
            variant: 'ghost',
            size: 'sm',
            class: 'max-w-full whitespace-normal break-all text-left',
            onClick: () => openVisitor(row.original.visitorId),
            'aria-label': `查看访客 ${row.original.visitorId} 的轨迹`,
          },
          () => visitorLabel(row.original.account, row.original.visitorId),
        ),
        h('p', { class: 'text-muted-foreground text-xs' }, regionLabel(row.original)),
        h(
          'p',
          { class: 'text-muted-foreground text-xs' },
          row.original.account ? '最近关联登录账号；各次访问身份见轨迹' : '未登录游客',
        ),
        h(
          'p',
          { class: 'text-xs' },
          `累计 ${row.original.visitCount} 次访问 · ${row.original.pageViewCount} PV`,
        ),
      ]),
  },
  {
    id: 'times',
    header: '访问时间（上海）',
    cell: ({ row }) =>
      h('dl', { class: 'space-y-1 text-xs' }, [
        h('div', `首次：${formatShanghai(row.original.firstSeenAt)}`),
        h('div', `最近：${formatShanghai(row.original.lastSeenAt)}`),
        h('div', `上次：${formatShanghai(row.original.previousVisitAt)}`),
      ]),
  },
]
const eventColumns: ColumnDef<ListFeatures, EventRow>[] = [
  {
    id: 'event',
    header: '页面轨迹',
    cell: ({ row }) =>
      h('div', { class: 'space-y-1 break-all text-sm' }, [
        h('p', { class: 'font-medium' }, row.original.title || row.original.path),
        h(
          'p',
          { class: 'text-muted-foreground text-xs' },
          `${siteLabels[row.original.site]} · ${row.original.path}`,
        ),
        h(
          'p',
          { class: 'text-xs' },
          visitorLabel(
            row.original.account,
            detail.data.value?.visitor.visitorId || visitorId.value,
          ),
        ),
        h('p', { class: 'text-xs' }, formatShanghai(row.original.occurredAt)),
        h('p', { class: 'text-muted-foreground text-xs' }, `访问 ID：${row.original.visitId}`),
      ]),
  },
]
const { table: visitorTable } = useClientTable(visitorRows, visitorColumns)
const { table: eventTable } = useClientTable(eventRows, eventColumns)
visitorTable.setPageSize(20)
eventTable.setPageSize(20)
const visitorPagination = computed(() => ({
  pageIndex: visitorPage.value,
  pageSize: 20,
  total: visitors.data.value?.total ?? 0,
}))
const eventPagination = computed(() => ({
  pageIndex: eventPage.value,
  pageSize: 20,
  total: detail.data.value?.events.total ?? 0,
}))
</script>

<template>
  <div class="min-w-0 space-y-6">
    <list-frame
      title="访问统计"
      description="按浏览器统计访问，登录账号由服务端验证 · 日期按上海自然日计算。"
    >
      <template #filters>
        <div role="group" aria-label="统计日期范围" class="flex flex-wrap gap-1">
          <v-button
            v-for="option in dayOptions"
            :key="option.value"
            size="sm"
            :variant="days === option.value ? 'primary' : 'outline'"
            :aria-pressed="days === option.value"
            @click="days = option.value"
            >{{ option.label }}</v-button
          >
        </div>
        <div role="group" aria-label="站点筛选" class="flex flex-wrap gap-1">
          <v-button
            v-for="[value, label] in siteOptions"
            :key="value"
            size="sm"
            :variant="site === value ? 'secondary' : 'ghost'"
            :aria-pressed="site === value"
            @click="site = value"
            >{{ label }}</v-button
          >
        </div>
      </template>
      <div class="space-y-5 p-4" :aria-busy="summary.isFetching.value">
        <p v-if="summary.isPending.value" role="status" class="text-muted-foreground py-6">
          正在加载概览…
        </p>
        <div
          v-else-if="summary.isError.value"
          role="alert"
          class="text-destructive flex flex-wrap items-center gap-3"
        >
          <p>概览加载失败：{{ errorMessage(summary.error.value) }}</p>
          <v-button variant="outline" size="sm" @click="summary.refetch()">重试概览</v-button>
        </div>
        <template v-else-if="summary.data.value">
          <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div v-for="(label, key) in metricLabels" :key="key" class="metric-card">
              <p class="text-muted-foreground text-sm">{{ label }}</p>
              <p class="mt-2 text-3xl font-semibold tabular-nums">
                {{ summary.data.value.metrics[key].toLocaleString('zh-CN') }}
              </p>
            </div>
          </div>
          <p class="text-muted-foreground text-xs">
            人数以匿名浏览器 ID 去重；回访人数为所选期间内发生回访的访客。
          </p>
          <div class="grid gap-5 lg:grid-cols-2">
            <section class="min-w-0 rounded-lg border p-4" aria-labelledby="popular-pages">
              <h2 id="popular-pages" class="font-semibold">热门页面</h2>
              <p v-if="!summary.data.value.pages.length" class="text-muted-foreground py-5 text-sm">
                所选期间暂无页面访问。
              </p>
              <ol class="mt-3 divide-y">
                <li
                  v-for="page in summary.data.value.pages"
                  :key="`${page.site}:${page.path}`"
                  class="min-w-0 py-3 text-sm"
                >
                  <div class="flex items-start justify-between gap-3">
                    <div class="min-w-0 break-all">
                      <p>{{ page.title || page.path }}</p>
                      <p class="text-muted-foreground mt-1 text-xs">
                        {{ siteLabels[page.site as AnalyticsSite] || page.site }} · {{ page.path }}
                      </p>
                    </div>
                    <span class="shrink-0 tabular-nums">{{ page.pageViews }} PV</span>
                  </div>
                  <page-audience
                    :site="page.site"
                    :path="page.path"
                    :days="days"
                    :initial="page.audience"
                  />
                </li>
              </ol>
            </section>
            <section class="min-w-0 rounded-lg border p-4" aria-labelledby="popular-regions">
              <h2 id="popular-regions" class="font-semibold">访问地区</h2>
              <p
                v-if="!summary.data.value.regions.length"
                class="text-muted-foreground py-5 text-sm"
              >
                所选期间暂无地区统计。
              </p>
              <ol class="mt-3 divide-y">
                <li
                  v-for="(region, index) in summary.data.value.regions"
                  :key="index"
                  class="flex flex-wrap justify-between gap-2 py-3 text-sm"
                >
                  <span class="break-all">{{ regionLabel(region) }}</span><span
                    class="text-muted-foreground tabular-nums"
                    >{{ region.visitors }} 人 · {{ region.pageViews }} PV</span
                  >
                </li>
              </ol>
            </section>
          </div>
        </template>
      </div>
    </list-frame>
    <list-frame
      title="访客记录"
      description="按最近访问排序。站点筛选适用于访客列表；日期范围仅用于概览，访问次数与 PV 为全站累计。"
    >
      <div :aria-busy="visitors.isFetching.value">
        <p v-if="visitors.isPending.value" role="status" class="text-muted-foreground px-4 py-8">
          正在加载访客…
        </p>
        <div
          v-else-if="visitors.isError.value"
          role="alert"
          class="text-destructive flex flex-wrap items-center gap-3 px-4 py-6"
        >
          <p>访客加载失败：{{ errorMessage(visitors.error.value) }}</p>
          <v-button variant="outline" size="sm" @click="visitors.refetch()">重试访客</v-button>
        </div>
        <data-table
          v-else
          :table="visitorTable"
          :remote="visitorPagination"
          empty="此站点暂无访客。"
          @page-change="visitorPage = $event"
        />
      </div>
    </list-frame>
    <form-dialog
      :open="Boolean(visitorId)"
      title="访客轨迹"
      description="每条事件展示当时的登录账号或游客编码。历史匿名事件不追溯关联账号；按访问 ID 区分会话。"
      wide
      @update:open="!$event && closeVisitor()"
    >
      <p class="text-muted-foreground text-xs" :title="visitorId">
        访客编码：{{ guestLabel(visitorId) }}
      </p>
      <div :aria-busy="detail.isFetching.value" class="min-w-0">
        <p v-if="detail.isPending.value" role="status" class="text-muted-foreground py-6">
          正在加载轨迹…
        </p>
        <div v-else-if="detail.isError.value" role="alert" class="text-destructive space-y-3">
          <p>轨迹加载失败：{{ errorMessage(detail.error.value) }}</p>
          <v-button variant="outline" size="sm" @click="detail.refetch()">重试轨迹</v-button>
        </div>
        <data-table
          v-else
          :table="eventTable"
          :remote="eventPagination"
          empty="此访客暂无页面事件。"
          @page-change="eventPage = $event"
        />
      </div>
      <template #cancel><v-button variant="outline">关闭</v-button></template>
    </form-dialog>
  </div>
</template>

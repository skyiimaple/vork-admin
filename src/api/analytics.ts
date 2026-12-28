export interface AnalyticsAccount {
  id: number
  username: string
  displayName: string
}
export type AnalyticsSite = 'all' | 'blog' | 'tool' | 'eat-what' | 'admin' | 'gravity-hearth'
export type AnalyticsDays = 1 | 7 | 30 | 90
export interface AnalyticsVisitor {
  account?: AnalyticsAccount | null
  visitorId: string
  firstSeenAt: string
  lastSeenAt: string
  previousVisitAt: string | null
  visitCount: number
  pageViewCount: number
  country: string | null
  region: string | null
  city: string | null
}
export interface AnalyticsPage<T> {
  list: T[]
  pageIndex: number
  pageSize: number
  total: number
}
export interface AnalyticsEvent {
  account?: AnalyticsAccount | null
  eventId: string
  site: Exclude<AnalyticsSite, 'all'>
  path: string
  title: string
  occurredAt: string
  visitId: string
}
export interface AnalyticsDetail {
  visitor: AnalyticsVisitor
  events: AnalyticsPage<AnalyticsEvent>
}
export interface PageAudienceRow {
  visitorId: string
  account: AnalyticsAccount | null
  country: string | null
  region: string | null
  city: string | null
  pageViews: number
}
export interface PageAudience {
  list: PageAudienceRow[]
  total: number
}
export interface AnalyticsSummary {
  metrics: { visitors: number; visits: number; pageViews: number; returningVisitors: number }
  sites: { site: string; visitors: number; visits: number; pageViews: number }[]
  pages: { site: string; path: string; title: string; pageViews: number; audience?: PageAudience }[]
  regions: {
    country: string | null
    region: string | null
    city: string | null
    visitors: number
    pageViews: number
  }[]
}
export const siteLabels: Record<AnalyticsSite, string> = {
  all: '全部站点',
  admin: '管理后台',
  blog: '博客',
  tool: '工具箱',
  'eat-what': '吃什么',
  'gravity-hearth': '重力壁炉',
}
export { formatRegion as regionLabel } from '@/utils/region-label'

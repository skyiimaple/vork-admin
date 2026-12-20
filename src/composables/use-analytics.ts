import { useQuery } from '@tanstack/vue-query'
import { computed, ref, watch } from 'vue'
import { api } from '@/api/client'
import type {
  AnalyticsDays,
  AnalyticsDetail,
  AnalyticsPage,
  AnalyticsSite,
  AnalyticsSummary,
  AnalyticsVisitor,
} from '@/api/analytics'

export function useAnalytics() {
  const site = ref<AnalyticsSite>('all')
  const days = ref<AnalyticsDays>(7)
  const visitorPage = ref(1)
  const eventPage = ref(1)
  const visitorId = ref('')
  watch(
    site,
    () => {
      visitorPage.value = 1
    },
    { flush: 'sync' },
  )
  const summary = useQuery({
    queryKey: computed(() => ['analytics', 'summary', days.value, site.value]),
    queryFn: () =>
      api<AnalyticsSummary>(
        `/api/v1/admin/analytics/summary?days=${days.value}&site=${site.value}`,
      ),
    retry: false,
  })
  const visitors = useQuery({
    queryKey: computed(() => ['analytics', 'visitors', site.value, visitorPage.value]),
    queryFn: () =>
      api<AnalyticsPage<AnalyticsVisitor>>(
        `/api/v1/admin/analytics/visitors?site=${site.value}&pageIndex=${visitorPage.value}&pageSize=20`,
      ),
    retry: false,
  })
  const detail = useQuery({
    queryKey: computed(() => ['analytics', 'detail', visitorId.value, eventPage.value]),
    queryFn: () =>
      api<AnalyticsDetail>(
        `/api/v1/admin/analytics/visitors/${encodeURIComponent(visitorId.value)}?pageIndex=${eventPage.value}&pageSize=20`,
      ),
    enabled: computed(() => Boolean(visitorId.value)),
    retry: false,
  })
  function openVisitor(id: string) {
    eventPage.value = 1
    visitorId.value = id
  }
  function closeVisitor() {
    visitorId.value = ''
  }
  return {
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
  }
}

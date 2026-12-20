import { ref, watch } from 'vue'
import { api, errorMessage } from '@/api/client'
import type { AnalyticsPage, PageAudienceRow } from '@/api/analytics'
export function usePageAudience(props: {
  site: string
  path: string
  days: number
  initial?: { list: readonly PageAudienceRow[]; total: number }
}) {
  const rows = ref<PageAudienceRow[]>([])
  const total = ref(0)
  const pageIndex = ref(1)
  const loading = ref(false)
  const error = ref('')
  let generation = 0
  watch(
    () => [props.site, props.path, props.days, props.initial],
    () => {
      generation++
      rows.value = [...(props.initial?.list ?? [])]
      total.value = props.initial?.total ?? 0
      pageIndex.value = 1
      loading.value = false
      error.value = ''
    },
    { immediate: true },
  )
  async function more() {
    if (loading.value) return
    const current = generation
    loading.value = true
    error.value = ''
    try {
      const params = new URLSearchParams({
        site: props.site,
        path: props.path,
        days: String(props.days),
        pageIndex: String(pageIndex.value + 1),
        pageSize: '3',
      })
      const result = await api<AnalyticsPage<PageAudienceRow>>(
        `/api/v1/admin/analytics/page-audience?${params}`,
      )
      if (current !== generation) return
      rows.value = [...rows.value, ...result.list]
      total.value = result.total
      pageIndex.value++
    } catch (reason) {
      if (current === generation) error.value = errorMessage(reason)
    } finally {
      if (current === generation) loading.value = false
    }
  }
  function collapse() {
    generation++
    rows.value = [...(props.initial?.list ?? [])]
    total.value = props.initial?.total ?? 0
    pageIndex.value = 1
    loading.value = false
    error.value = ''
  }

  return { rows, total, loading, error, more, collapse }
}

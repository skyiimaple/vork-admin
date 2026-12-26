import { createSSRApp, h, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import DataTable from './data-table.vue'
import { useClientTable } from '../composables/use-client-table'
import { fallbackNav, filterNav } from '../nav'
import { regionLabel } from '../api/analytics'
import { formatShanghai } from '../utils/time'

it('renders server totals and page controls without a native select', async () => {
  const app = createSSRApp({
    setup() {
      const { table } = useClientTable(ref([{ id: 1, value: 'synthetic fixture' }]), [
        { accessorKey: 'value', header: 'Fixture' },
      ])
      table.setPageSize(20)
      return () =>
        h(DataTable<{ id: number; value: string }>, {
          table,
          remote: { pageIndex: 2, pageSize: 20, total: 61 },
        })
    },
  })
  const html = await renderToString(app)
  expect(html).toContain('共 61 条')
  expect(html).toContain('synthetic fixture')
  expect(html).toContain('aria-current="page"')
  expect(html).toContain('aria-label="下一页"')
  expect(html).not.toContain('<select')
  expect(html).not.toContain('>操作<')
})
it('renders VDataTable horizontal scroll and fixed select/actions columns', async () => {
  const app = createSSRApp({
    setup() {
      const { table } = useClientTable(
        ref([{ id: 1, title: '长标题行', updatedAt: '2026-12-26 12:00' }]),
        [
          { id: 'select', header: '', cell: () => '' },
          { accessorKey: 'title', header: '标题' },
          { accessorKey: 'updatedAt', header: '更新时间' },
          { id: 'actions', header: '', cell: () => h('button', '编辑') },
        ],
      )
      return () =>
        h(DataTable<{ id: number; title: string; updatedAt: string }>, {
          table,
          scrollX: '920px',
          columnSettings: true,
        })
    },
  })
  const html = await renderToString(app)
  expect(html).toContain('vk-table-container')
  expect(html).toContain('min-width:920px')
  expect(html).toContain('vk-table__cell--fixed-left')
  expect(html).toContain('vk-table__cell--fixed-right')
  expect(html).toContain('编辑')
})
it('hides analytics navigation without analytics:read', () => {
  const routes = (can: (code: string) => boolean) =>
    filterNav(fallbackNav, can).flatMap((node) => node.children.map((child) => child.route))
  expect(routes(() => false)).not.toContain('/analytics')
  expect(routes((code) => code === 'analytics:read')).toContain('/analytics')
  expect(routes((code) => code === 'article:write')).toContain('/categories')
  expect(routes((code) => code === 'article:token')).toContain('/publish-tokens')
  expect(routes((code) => code === 'article:list')).toContain('/article-audit-logs')
  expect(routes(() => false)).not.toContain('/files')
  expect(routes((code) => code === 'file:list')).toContain('/files')
})
it('formats anonymous region fallbacks and Shanghai dates', () => {
  expect(regionLabel({ country: null, region: '', city: null })).toBe('未知地区')
  expect(formatShanghai('2026-10-24T18:30:00Z')).toBe('2026-10-25 02:30')
})

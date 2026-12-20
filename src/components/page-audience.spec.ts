import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import PageAudience from './page-audience.vue'
it('renders distinct guest, event account and Chinese region with a bounded initial list', async () => {
  const html = await renderToString(
    createSSRApp({
      render: () =>
        h(PageAudience, {
          site: 'blog',
          path: '/',
          days: 7,
          initial: {
            total: 5,
            list: [
              {
                visitorId: 'a',
                account: null,
                country: 'CN',
                region: 'GD',
                city: 'Guangzhou',
                pageViews: 2,
              },
              {
                visitorId: 'a',
                account: { id: 1, username: 'maple', displayName: '枫' },
                country: null,
                region: null,
                city: null,
                pageViews: 1,
              },
            ],
          },
        }),
    }),
  )
  expect(html).toContain('未登录')
  expect(html).toContain('枫（maple）')
  expect(html).toContain('中国 · 广东 · 广州')
  expect(html).toContain('未知地区')
  expect(html).toContain('2 PV')
  expect(html).toContain('查看更多（2/5）')
  expect(html).not.toContain('收起')
})

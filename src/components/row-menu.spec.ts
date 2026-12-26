import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it, vi } from 'vitest'
import RowMenu from './row-menu.vue'

it('renders up to 3 actions directly inline without a more button', async () => {
  const app = createSSRApp({
    render: () =>
      h(RowMenu, {
        actions: [
          { label: '编辑', onSelect: vi.fn() },
          { label: '发布', onSelect: vi.fn() },
          { label: '删除', danger: true, onSelect: vi.fn() },
        ],
      }),
  })
  const html = await renderToString(app)
  expect(html).toContain('编辑')
  expect(html).toContain('发布')
  expect(html).toContain('删除')
  expect(html).not.toContain('更多')
})

it('shows first 2 inline and renders a more trigger when more than 3 actions exist', async () => {
  const app = createSSRApp({
    render: () =>
      h(RowMenu, {
        actions: [
          { label: '编辑', onSelect: vi.fn() },
          { label: '发布', onSelect: vi.fn() },
          { label: '设为每周汇总', onSelect: vi.fn() },
          { label: '删除', danger: true, onSelect: vi.fn() },
        ],
      }),
  })
  const html = await renderToString(app)
  expect(html).toContain('编辑')
  expect(html).toContain('发布')
  expect(html).toContain('更多')
  expect(html).toContain('aria-haspopup="menu"')
  expect(html).not.toContain('设为每周汇总')
})

import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import IconPicker from './icon-picker.vue'

it('renders placeholder when no icon is selected', async () => {
  const app = createSSRApp({
    render: () => h(IconPicker, { modelValue: '', placeholder: '选择菜单图标' }),
  })
  const html = await renderToString(app)
  expect(html).toContain('role="combobox"')
  expect(html).toContain('选择菜单图标')
})

it('renders selected static icon name and optional clear control', async () => {
  const app = createSSRApp({
    render: () => h(IconPicker, { modelValue: 'github', mode: 'icon', clearable: true }),
  })
  const html = await renderToString(app)
  expect(html).toContain('github')
  expect(html).toContain('aria-label="清除图标"')
  expect(html).not.toContain('动效')
})

it('renders motion badge when a motion icon is selected in both mode', async () => {
  const app = createSSRApp({
    render: () => h(IconPicker, { modelValue: 'brand-vork', iconType: 'motion', mode: 'both' }),
  })
  const html = await renderToString(app)
  expect(html).toContain('brand-vork')
  expect(html).toContain('动效')
  expect(html).toContain('vk-motion-svg')
})

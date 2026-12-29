import { VueQueryPlugin } from '@tanstack/vue-query'
import { createPinia } from 'pinia'
import { createApp, nextTick } from 'vue'
import { hasIcon, loadRemoteIcons, registerIcons, type SvgNode } from 'vork-ui'
import { postPageView, readVisitorId, trackPageViews } from './analytics'
import { readToken } from './api/client'
import App from './app.vue'
import { router } from './router'
import './assets/main.css'
import 'vork-ui/style.css'

// Fallback icon definitions aligned with vork-ui; automatically skipped once vork-ui ships them.
const syncedIcons: Record<string, readonly SvgNode[]> = {
  bell: [
    ['path', { d: 'M10.268 21a2 2 0 0 0 3.464 0' }],
    [
      'path',
      {
        d: 'M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326',
      },
    ],
  ],
  'clipboard-list': [
    ['rect', { width: '8', height: '4', x: '8', y: '2', rx: '1', ry: '1' }],
    ['path', { d: 'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2' }],
    ['path', { d: 'M12 11h4' }],
    ['path', { d: 'M12 16h4' }],
    ['path', { d: 'M8 11h.01' }],
    ['path', { d: 'M8 16h.01' }],
  ],
  save: [
    [
      'path',
      {
        d: 'M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z',
      },
    ],
    ['path', { d: 'M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7' }],
    ['path', { d: 'M7 3v4a1 1 0 0 0 1 1h7' }],
  ],
  smartphone: [
    ['rect', { width: '14', height: '20', x: '5', y: '2', rx: '2', ry: '2' }],
    ['path', { d: 'M12 18h.01' }],
  ],
  snowflake: [
    ['path', { d: 'm10 20-1.25-2.5L6 18' }],
    ['path', { d: 'M10 4 8.75 6.5 6 6' }],
    ['path', { d: 'm14 20 1.25-2.5L18 18' }],
    ['path', { d: 'm14 4 1.25 2.5L18 6' }],
    ['path', { d: 'm17 21-3-6h-4' }],
    ['path', { d: 'm17 3-3 6 1.5 3' }],
    ['path', { d: 'M2 12h6.5L10 9' }],
    ['path', { d: 'm20 10-1.5 2 1.5 2' }],
    ['path', { d: 'M22 12h-6.5L14 15' }],
    ['path', { d: 'm4 10 1.5 2L4 14' }],
    ['path', { d: 'm7 21 3-6-1.5-3' }],
    ['path', { d: 'm7 3 3 6h4' }],
  ],
}

registerIcons(Object.fromEntries(Object.entries(syncedIcons).filter(([name]) => !hasIcon(name))))

const rawAssetsBase = import.meta.env.VITE_ASSETS_BASE_URL
const assetsBase = (rawAssetsBase === undefined ? 'https://image.vorkweb.cn' : rawAssetsBase)
  .trim()
  .replace(/\/+$/, '')
if (assetsBase && assetsBase !== 'off') {
  void loadRemoteIcons(`${assetsBase}/icons/manifest.json`).catch(() => {})
}

trackPageViews(router, nextTick, (path) => {
  postPageView({
    site: 'admin',
    path,
    title: document.title.slice(0, 240),
    visitorId: readVisitorId(),
    apiBase: import.meta.env.VITE_ANALYTICS_API_BASE,
    accessToken: readToken(),
  })
})

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.use(VueQueryPlugin, {
  queryClientConfig: {
    defaultOptions: {
      queries: {
        retry: 1,
        refetchOnWindowFocus: false,
        staleTime: 10_000,
      },
    },
  },
})
app.mount('#app')

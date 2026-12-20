import { VueQueryPlugin } from '@tanstack/vue-query'
import { createPinia } from 'pinia'
import { createApp, nextTick } from 'vue'
import { registerIcons } from 'vork-ui'
import { postPageView, readVisitorId, trackPageViews } from './analytics'
import { readToken } from './api/client'
import App from './app.vue'
import { router } from './router'
import './assets/main.css'
import 'vork-ui/style.css'

registerIcons({
  bell: [
    ['path', { d: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9' }],
    ['path', { d: 'M10.3 21a1.94 1.94 0 0 0 3.4 0' }],
  ],
})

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

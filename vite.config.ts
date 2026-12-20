import { defineConfig } from 'vitest/config'
import { loadEnv } from 'vite'
import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'BLOG_')
  return {
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    plugins: [vue(), tailwindcss()],
    server: {
      port: 5175,
      proxy: {
        '/api': {
          target: env.BLOG_API_PROXY_TARGET || 'https://api.vorkweb.cn',
          changeOrigin: true,
        },
      },
    },
    test: { environment: 'node' },
  }
})

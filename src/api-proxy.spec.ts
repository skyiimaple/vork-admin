// @vitest-environment node
import { createServer as createHttpServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { expect, it, vi } from 'vitest'

it('forwards /api requests to the configured development upstream without stripping the path', async () => {
  const upstream = createHttpServer((request, response) => {
    response.setHeader('Content-Type', 'application/json')
    response.end(JSON.stringify({ path: request.url, method: request.method }))
  })
  await new Promise<void>((resolve) => upstream.listen(0, '127.0.0.1', resolve))
  const target = `http://127.0.0.1:${(upstream.address() as AddressInfo).port}`
  vi.stubEnv('BLOG_API_PROXY_TARGET', target)
  const vite = await createServer({
    configFile: fileURLToPath(new URL('../vite.config.ts', import.meta.url)),
    mode: 'test',
    logLevel: 'silent',
    server: { host: '127.0.0.1', port: 0 },
  })
  try {
    expect(vite.config.server.proxy?.['/api']).toMatchObject({ target, changeOrigin: true })
    await vite.listen()
    const port = (vite.httpServer!.address() as AddressInfo).port
    const result = await fetch(`http://127.0.0.1:${port}/api/v1/posts?pageIndex=1&pageSize=2`)
    expect(result.status).toBe(200)
    expect(await result.json()).toEqual({
      path: '/api/v1/posts?pageIndex=1&pageSize=2',
      method: 'GET',
    })
  } finally {
    await vite.close()
    await new Promise<void>((resolve, reject) =>
      upstream.close((error) => (error ? reject(error) : resolve())),
    )
    vi.unstubAllEnvs()
  }
}, 15000)

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Development only. The browser authenticates each call, never the proxy.
const target = process.env.TARLA_URL || 'http://127.0.0.1:7878'
const upstream = new URL(target)
if (upstream.username || upstream.password || (upstream.protocol !== 'https:' &&
    !(upstream.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(upstream.hostname)))) {
  throw new Error('Use a loopback or HTTPS TARLA_URL without credentials')
}
export default defineConfig({
  plugins: [react()],
  server: {
    cors: false,
    proxy: { '/v1/': { target, changeOrigin: true } },
  },
})

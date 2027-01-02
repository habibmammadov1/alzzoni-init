import http from 'node:http'
import https from 'node:https'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { mockApi } from './dev/mock-api.ts'

// With API_URL set, /api goes to the real backend. Without it, the dev server answers from dev/mock-api.ts.
export default defineConfig(({ mode }) => {
  const apiUrl = loadEnv(mode, process.cwd(), 'API_').API_URL
  // The server is far away: opening a connection costs as much as a request, so connections are reused.
  const agent = new (apiUrl?.startsWith('https:') ? https : http).Agent({ keepAlive: true, timeout: 15_000 })
  return {
    plugins: [react(), ...(apiUrl ? [] : [mockApi()])],
    // The backend ties its cookies to its own path (/Alzzoni); here they must reach /api.
    server: { proxy: apiUrl ? { '/api': { target: apiUrl, agent, changeOrigin: true, cookiePathRewrite: '/' } } : undefined },
  }
})

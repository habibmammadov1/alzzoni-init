import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { mockApi } from './dev/mock-api.ts'

// With API_URL set, /api goes to the real backend. Without it, the dev server answers from dev/mock-api.ts.
export default defineConfig(({ mode }) => {
  const apiUrl = loadEnv(mode, process.cwd(), 'API_').API_URL
  return {
    plugins: [react(), ...(apiUrl ? [] : [mockApi()])],
    // The backend ties its cookies to its own path (/Alzzoni); here they must reach /api.
    server: { proxy: apiUrl ? { '/api': { target: apiUrl, changeOrigin: true, cookiePathRewrite: '/' } } : undefined },
  }
})

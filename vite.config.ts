import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { mockApi } from './dev/mock-api.ts'

// With API_URL set, /api goes to the real backend. Without it, the dev server answers from dev/mock-api.ts.
export default defineConfig(({ mode }) => {
  const apiUrl = loadEnv(mode, process.cwd(), 'API_').API_URL
  return {
    plugins: [react(), ...(apiUrl ? [] : [mockApi()])],
    server: { proxy: apiUrl ? { '/api': apiUrl } : undefined },
  }
})

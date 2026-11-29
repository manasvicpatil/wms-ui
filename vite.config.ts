import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The evaluator supplies API_BASE_URL, VITE_API_BASE_URL and
// REACT_APP_API_BASE_URL. Vite only exposes VITE_* automatically, so the
// first non-empty value is injected as a compile-time constant.
const apiBaseUrl =
  process.env.VITE_API_BASE_URL ||
  process.env.REACT_APP_API_BASE_URL ||
  process.env.API_BASE_URL ||
  'http://127.0.0.1:8000'

const port = Number(process.env.PORT) || 5173
const host = process.env.HOST || '127.0.0.1'

export default defineConfig({
  plugins: [react()],
  define: {
    __API_BASE_URL__: JSON.stringify(apiBaseUrl.replace(/\/+$/, '')),
  },
  server: { host, port, strictPort: true },
  preview: { host, port, strictPort: true },
  build: { chunkSizeWarningLimit: 700 },
})

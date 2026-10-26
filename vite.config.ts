import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// BASE PATH
// - Custom domain (e.g. shaktixarena.in) → keep "/" (default).
// - Project page without a domain (username.github.io/repo-name/) → set VITE_BASE_PATH=/repo-name/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    base: env.VITE_BASE_PATH || '/',
    plugins: [react(), tailwindcss()],
    build: {
      target: 'es2020',
      chunkSizeWarningLimit: 1200,
    },
  }
})

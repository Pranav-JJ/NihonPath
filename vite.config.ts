import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

// GitHub Pages project site: served from /japanese-learning-hub/.
// `base` MUST match the repo name or asset URLs 404 in production.
export default defineConfig({
  base: '/japanese-learning-hub/',
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})

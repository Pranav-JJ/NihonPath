import { defineConfig } from 'vitest/config'
import { fileURLToPath, URL } from 'node:url'

// Separate from vite.config.ts (no PWA plugin needed for unit tests).
export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath, URL } from 'node:url'

// GitHub Pages project site: served from /NihonPath/ (must match the repo name,
// case-sensitive) or asset URLs 404 in production and the page renders blank.
const BASE = '/NihonPath/'

export default defineConfig({
  base: BASE,
  plugins: [
    react(),
    VitePWA({
      // Auto-update the service worker in the background; no user prompt in MVP.
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icon.svg'],
      manifest: {
        id: BASE,
        name: 'Japanese Learning Hub',
        short_name: 'JP Hub',
        description: 'Learn Japanese from Hiragana to JLPT N1 — free, offline-capable, no account.',
        lang: 'en',
        categories: ['education'],
        theme_color: '#4f46e5',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait',
        // Relative to the manifest location (which sits at BASE) — keeps Pages scoping correct.
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Precache the app shell + code-split chunks so the app boots fully offline.
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        // Keep the heavy, opt-in speech engine out of the precache (loaded on demand).
        globIgnores: ['**/transformers*.js'],
        // Hash router serves everything from index.html; fall back there for any navigation.
        navigateFallback: `${BASE}index.html`,
        cleanupOutdatedCaches: true,
        // Content shards are cached on first fetch (not precached) so they work
        // offline without bloating the precache as kanji/vocab datasets grow.
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/data/'),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'jlh-content',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            // Self-hosted speech model + onnxruntime wasm: cache once for offline use.
            urlPattern: ({ url }) =>
              url.pathname.includes('/models/') || url.pathname.includes('/ort/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'jlh-speech',
              expiration: { maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 90 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: {
        // Keep the SW out of `npm run dev`; validate via `npm run build && npm run preview`.
        enabled: false,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
    // transformers.js (+ onnxruntime) is heavy and dynamically imported only in
    // the speech feature; don't pre-bundle it into the dev/optimizer graph.
    exclude: ['@huggingface/transformers'],
  },
})

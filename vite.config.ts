import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages serves the app at https://<user>.github.io/talir/
  base: '/talir/',
  plugins: [
    react(),
    VitePWA({
      // New versions install themselves on the next app start.
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'favicon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Talíř',
        short_name: 'Talíř',
        description: 'Co uvaříme, plán týdne a nákupní seznam pro dva.',
        lang: 'cs',
        start_url: '/talir/',
        scope: '/talir/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#F4EFE3',
        background_color: '#F4EFE3',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Cache the app shell (JS, CSS, HTML, fonts, icons) for offline start.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
      },
    }),
  ],
})

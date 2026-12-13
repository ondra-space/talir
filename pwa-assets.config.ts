// Generates the PNG app icons from public/favicon.svg.
// Run with: npx pwa-assets-generator
import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

const cream = '#F4EFE3'

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    transparent: {
      ...minimal2023Preset.transparent,
      padding: 0.15,
      resizeOptions: { background: cream },
    },
    maskable: {
      ...minimal2023Preset.maskable,
      padding: 0.3,
      resizeOptions: { background: cream },
    },
    apple: {
      ...minimal2023Preset.apple,
      padding: 0.25,
      resizeOptions: { background: cream },
    },
  },
  images: ['public/favicon.svg'],
})

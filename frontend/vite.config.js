import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

function manualChunks(id) {
  const normalizedId = id.replaceAll('\\', '/')

  if (!normalizedId.includes('/node_modules/')) return null
  if (/(?:^|\/)@vue\//.test(normalizedId) || /(?:^|\/)vue\//.test(normalizedId)) return 'vendor-vue'
  if (/(?:^|\/)(?:@primevue|@primeuix|primevue)\//.test(normalizedId)) return 'vendor-primevue'
  if (/(?:^|\/)gsap\//.test(normalizedId)) return 'vendor-gsap'

  return 'vendor'
}

export default defineConfig({
  plugins: [vue()],
  base: '/static/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rolldownOptions: {
      output: {
        manualChunks,
      },
    },
  },
})

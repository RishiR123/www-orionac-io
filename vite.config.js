import { resolve } from 'node:path'
import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        home: resolve(import.meta.dirname, 'index.html'),
        peakml: resolve(import.meta.dirname, 'peakml/index.html'),
        arc: resolve(import.meta.dirname, 'arc/index.html'),
      },
    },
  },
})

import { defineConfig } from 'vite'
import { resolve } from 'path'

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'worker-client',
      fileName: 'worker-client'
    },
    rollupOptions: {
      external: [],
      output: {
        globals: {}
      }
    },
    sourcemap: false,
    minify: false
  },
  resolve: {
    alias: {
      '@giszhc/worker-client': resolve(__dirname, 'src/index.ts')
    }
  }
})

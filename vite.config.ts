import { defineConfig } from 'vite'
import { resolve } from 'path'

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      // ✅ 全局变量名必须是合法 JS 标识符（不能带连字符），
      // 否则 script 标签引入后无法用 WorkerClient.xxx 直接访问
      name: 'WorkerClient',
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

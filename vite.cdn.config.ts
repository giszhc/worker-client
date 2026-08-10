import { defineConfig } from 'vite'
import { resolve } from 'path'

/**
 * CDN 专用构建配置
 *
 * 👉 产出可通过 <script> 标签直接引入的 IIFE 压缩包：
 * - dist/worker-client.iife.min.js
 *
 * 👉 引入后挂载到全局 window.WorkerClient：
 *   const { WorkerClient } = window.WorkerClient;
 *
 * 👉 注意：
 * - emptyOutDir 置为 false，避免清空主构建（ESM/UMD/d.ts）产物
 * - 调试需要未压缩版时，可直接使用 UMD 产物（dist/worker-client.umd.cjs）
 */
export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'WorkerClient',
      formats: ['iife'],
      fileName: () => 'worker-client.iife.min.js'
    },
    rollupOptions: {
      external: [],
      output: {
        globals: {}
      }
    },
    sourcemap: false,
    minify: true
  },
  resolve: {
    alias: {
      '@giszhc/worker-client': resolve(__dirname, 'src/index.ts')
    }
  }
})

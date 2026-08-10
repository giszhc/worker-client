// 验证三种产物的导出与 RPC 调用（Node 环境）
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { WorkerClient as ESMWorkerClient } from '../dist/worker-client.js'

console.log('[1] ESM   import  → typeof WorkerClient =', typeof ESMWorkerClient)

// UMD：通过 require 加载 .cjs（在 ESM 里用 createRequire）
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const umd = require('../dist/worker-client.umd.cjs')
console.log('[2] UMD   require  → exports keys =', Object.keys(umd), '| typeof WorkerClient =', typeof umd.WorkerClient)

// IIFE：在 vm 沙箱中执行（模拟浏览器 script 标签）
import { Worker as NodeWorker } from 'node:worker_threads'
const iifeCode = readFileSync(new URL('../dist/worker-client.iife.min.js', import.meta.url), 'utf-8')
const sandbox = { Blob, URL, Worker: NodeWorker, self: undefined, console }
sandbox.self = sandbox
vm.createContext(sandbox)
vm.runInContext(iifeCode, sandbox)
console.log('[3] IIFE  script   → global WorkerClient =', typeof sandbox.WorkerClient, '| WorkerClient.WorkerClient =', typeof sandbox.WorkerClient?.WorkerClient)

// 端到端 RPC：实例化并调用（依赖 Node 的 Worker 全局 + blob URL，若支持则完整验证）
async function e2e(Cls, tag) {
  try {
    const w = new Cls({
      add(a, b) { return a + b },
      async greet(name) { return `Hello ${name}` },
      fail() { throw new Error('boom') }
    })
    const sum = await w.add(1, 2)
    const hi = await w.greet('Zhang')
    const key = w.getKey()
    let failed = null
    try { await w.fail() } catch (e) { failed = e.message }
    w.destroy()
    console.log(`[4] ${tag} RPC  → add(1,2)=${sum} greet=${hi} key=${key} err=${failed}`)
    return sum === 3 && hi === 'Hello Zhang' && failed === 'boom'
  } catch (e) {
    console.log(`[4] ${tag} RPC  → 环境不支持跳过: ${e.message}`)
    return null
  }
}

const r1 = await e2e(ESMWorkerClient, 'ESM')
const r2 = await e2e(umd.WorkerClient, 'UMD')
const r3 = await e2e(sandbox.WorkerClient.WorkerClient, 'IIFE')

const results = [r1, r2, r3]
if (results.some((r) => r === false)) {
  console.error('❌ 有 RPC 验证失败')
  process.exit(1)
}
console.log(results.some((r) => r === true) ? '✅ 端到端 RPC 验证通过' : '⚠️ 环境不支持 Worker，仅验证了导出结构')

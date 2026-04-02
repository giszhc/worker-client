/**
 * WorkerClient - 一个“函数式调用”的 Web Worker 封装
 *
 * 🎯 设计目标：
 * - 让 Worker 像普通函数一样调用：worker.xxx()
 * - 自动处理通信（无需 postMessage）
 * - 支持类型推断（参数 + 返回值）
 * - 支持多实例隔离（namespace）
 *
 * 🧠 核心能力：
 * ✅ 自动创建 Worker（无需 worker.ts 文件）
 * ✅ Proxy 实现方法直调（worker.xxx()）
 * ✅ Promise 化（支持 async/await）
 * ✅ 内置 RPC 通信机制
 * ✅ 自动 namespace 隔离
 * ✅ 错误处理（超时 + reject）
 *
 * ⚠️ 注意：
 * - methods 内的函数会被 toString 注入 Worker
 * - 不支持闭包 / 外部变量 / import
 */

type Methods = Record<string, (...args: any[]) => any>;

/**
 * WorkerClient 配置项
 */
export interface WorkerClientOptions {
    /**
     * 命名空间（可选）
     *
     * 👉 用途：
     * - 区分不同 Worker 实例
     * - 避免消息串线
     *
     * 👉 默认：
     * - 自动生成唯一值
     */
    namespace?: string;

    /** 默认超时时间（ms） */
    timeout?: number;
}

export class WorkerClient<T extends Methods> {
    /** Worker 实例 */
    private worker: Worker;

    /** 命名空间（用于消息隔离） */
    private readonly namespace: string;

    /**
     * pending Map
     *
     * 👉 作用：
     * - 存储 request -> resolve 回调
     * - 实现 Promise 请求响应机制
     *
     * key -> messageId
     * value -> { resolve, reject, timer }
     */
    private pending = new Map<
        string,
        {
            resolve: Function;
            reject: Function;
            timer?: any;
        }
    >();

    /** 自增 ID（用于生成 messageId） */
    private id = 0;

    /** 默认超时 */
    private readonly timeout: number;

    /**
     * 构造函数
     *
     * @param methods - 要在 Worker 中执行的方法集合
     * @param options - 可选配置
     */
    constructor(methods: T, options?: WorkerClientOptions) {
        /**
         * ✅ 生成 namespace（支持显式 + 自动）
         */
        this.namespace =
            options?.namespace || `wc_${Math.random().toString(36).slice(2)}`;

        this.timeout = options?.timeout ?? 5000; // 默认 5s

        /**
         * 🧠 核心：构造 Worker 内执行的代码（字符串形式）
         *
         * 👉 思路：
         * - 把 methods 注入 Worker
         * - 在 Worker 内监听 message
         * - 执行对应方法
         * - 返回结果
         */
        const workerCode = `
      const namespace = "${this.namespace}";
      const methods = {};

      /**
       * 注入用户定义的方法
       * 注意：函数通过 toString 转换
       */
      ${Object.entries(methods)
            .map(([key, fn]) => {
                return `methods["${key}"] = ${fn.toString()};`;
            })
            .join('\n')}

      /**
       * Worker 内消息监听
       */
      self.onmessage = async (e) => {
        const msg = e.data;

        // ❌ 非本库消息，忽略
        if (!msg || msg.namespace !== namespace) return;

        const { type, payload, messageId } = msg;

        // ❌ 方法不存在
        if (!methods[type]) return;

        try {
          // ✅ 执行方法
          const result = await methods[type](...payload);

          // ✅ 返回结果
          self.postMessage({
            namespace,
            replyTo: messageId,
            payload: result
          });
        } catch (err) {
          // ❌ 执行错误
          self.postMessage({
            namespace,
            replyTo: messageId,
            error: err?.message || 'error'
          });
        }
      };
    `;

        /**
         * 🚀 创建 Worker（通过 Blob，无需单独 worker 文件）
         */
        const blob = new Blob([workerCode], {
            type: 'application/javascript'
        });

        this.worker = new Worker(URL.createObjectURL(blob));

        /**
         * 📩 主线程监听 Worker 返回消息
         */
        this.worker.onmessage = (e) => {
            const msg = e.data;

            if (msg.namespace !== this.namespace) return;

            const record = this.pending.get(msg.replyTo);
            if (!record) return;

            const {resolve, reject, timer} = record;

            // 清理 timeout
            if (timer) clearTimeout(timer);

            this.pending.delete(msg.replyTo);

            // ✅ error 透传
            if (msg.error) {
                reject(new Error(msg.error));
            } else {
                resolve(msg.payload);
            }
        };

        /**
         * 🔥 关键设计：使用 Proxy 实现 worker.xxx() 调用
         *
         * 👉 原理：
         * - 如果访问的是类方法（destroy / getKey），直接返回
         * - 否则当作 Worker 方法调用
         */
        return new Proxy(this, {
            get: (target, prop: string) => {
                // ✅ 访问类自身方法
                if (prop in target) {
                    return (target as any)[prop];
                }

                // ✅ 动态方法调用（核心）
                return (...args: any[]) => {
                    // @ts-ignore
                    return target.call(prop as keyof T, ...args);
                };
            }
        });
    }

    /**
     * 底层调用方法（RPC 核心）
     *
     * @param method - 方法名
     * @param args - 参数
     */
    public call<K extends keyof T>(
        method: K,
        ...args: Parameters<T[K]>
    ): Promise<ReturnType<T[K]>> {
        const messageId = String(++this.id);

        return new Promise((resolve, reject) => {
            // ⏱️ timeout 处理
            const timer = setTimeout(() => {
                this.pending.delete(messageId);
                reject(new Error(`Worker call timeout: ${String(method)}`));
            }, this.timeout);

            this.pending.set(messageId, {
                resolve,
                reject,
                timer
            });

            this.worker.postMessage({
                namespace: this.namespace,
                type: method,
                payload: args,
                messageId
            });
        });
    }

    /**
     * 获取当前 namespace（用于调试）
     */
    public getKey(): string {
        return this.namespace;
    }

    /**
     * 销毁 Worker
     *
     * 👉 会：
     * - terminate worker
     * - 清空 pending
     */
    public destroy() {
        this.worker.terminate();

        // ❗防止未完成 Promise 泄漏
        this.pending.forEach(({reject}) => {
            reject(new Error('Worker destroyed'));
        });

        this.pending.clear();
    }
}
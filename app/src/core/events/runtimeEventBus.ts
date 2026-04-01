import type { RuntimeEventEnvelope } from "./runtimeEventTypes";

type Handler = (event: RuntimeEventEnvelope) => void;

/**
 * 运行时事件总线 v1：同步 emit，异步（microtask）派发，避免在 emit 栈内重入。
 */
export class RuntimeEventBus {
  private listeners = new Map<string, Set<Handler>>();
  private wildcards = new Set<Handler>();

  on(type: string, handler: Handler): void {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    set.add(handler);
  }

  /** 订阅所有类型（调试用或引擎聚合） */
  onAny(handler: Handler): void {
    this.wildcards.add(handler);
  }

  off(type: string, handler: Handler): void {
    this.listeners.get(type)?.delete(handler);
    this.wildcards.delete(handler);
  }

  offAny(handler: Handler): void {
    this.wildcards.delete(handler);
  }

  /**
   * 同步入队，下一个 microtask 派发（顺序：具体 type 监听器，再 wildcards）
   */
  emit(event: RuntimeEventEnvelope): void {
    const snapshot = { ...event };
    queueMicrotask(() => {
      this.listeners.get(snapshot.type)?.forEach((h) => {
        try {
          h(snapshot);
        } catch {
          // 不中断其它监听者
        }
      });
      this.wildcards.forEach((h) => {
        try {
          h(snapshot);
        } catch {
          // ignore
        }
      });
    });
  }

  /** 测试/销毁用 */
  clearAllListeners(): void {
    this.listeners.clear();
    this.wildcards.clear();
  }
}

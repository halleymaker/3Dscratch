import type { EventReadModelSnapshot } from "@/core/events/eventReadModel";
import type { SceneObjectRef } from "@/types";

export interface FailureDetail {
  /** 失败归因到具体步骤/条件 */
  stepId?: string;
  /** 期望与实际（用于面板定位原因） */
  expected?: string;
  actual?: string;
  /** 关联事件/数据字段（便于 debug） */
  related?: {
    type: "eventReadModel" | "snapshot" | "runtime";
    key: string;
  };
}

export type TaskCheckResult = { ok: boolean; hint?: string; detail?: FailureDetail };

export interface TaskRuntimeContext {
  events: Readonly<EventReadModelSnapshot>;
  /** 编辑器/场景快照（用于位置/选中等） */
  snapshot: {
    selectedObject: SceneObjectRef | null;
    spritesCount: number;
  };
  /** 运行时会话信息（用于“运行结束后验收”） */
  runtime: {
    executionState: "idle" | "running" | "paused" | "error";
    lastRun?: { startedAt: number; endedAt?: number; ok?: boolean; error?: unknown } | null;
  };
}

export interface TaskStepDefinition {
  id: string;
  title: string;
  description?: string;
  check: (ctx: TaskRuntimeContext) => TaskCheckResult;
}

export interface TaskDefinition {
  id: string;
  title: string;
  description: string;
  /** 多步骤任务（推荐）。若提供 steps，则忽略顶层 check。 */
  steps?: TaskStepDefinition[];
  /** 单步任务（兼容旧用法）。 */
  check?: (ctx: TaskRuntimeContext) => TaskCheckResult;
  /** 可选：仅在 run completed/error 时触发验收（否则每次状态变化都验收） */
  evaluateOn?: "continuous" | "onRunEnd";
}


import type { StateCreator } from "zustand";
import type { TaskDefinition, TaskCheckResult, TaskRuntimeContext, TaskStepDefinition } from "@/core/tasks/taskTypes";
import { BUILTIN_TASKS } from "@/core/tasks/builtInTasks";

export interface TaskRunRecord {
  taskId: string;
  ts: number;
  ok: boolean;
  hint?: string;
  detail?: TaskCheckResult["detail"];
  stepId?: string;
  source: "continuous" | "runEnd";
}

export interface TaskEvaluation {
  taskId: string;
  ts: number;
  ok: boolean;
  progressPct: number;
  steps: Array<{
    stepId: string;
    title: string;
    ok: boolean;
    hint?: string;
    detail?: TaskCheckResult["detail"];
  }>;
  /** 第一条失败（用于聚合提示） */
  firstFailure?: { stepId: string; hint?: string; detail?: TaskCheckResult["detail"] } | null;
}

export interface TasksSlice {
  tasks: TaskDefinition[];
  activeTaskId: string | null;
  lastRun: { startedAt: number; endedAt?: number; ok?: boolean; error?: unknown } | null;
  records: TaskRunRecord[];
  lastEvaluation: TaskEvaluation | null;

  setActiveTaskId: (id: string | null) => void;
  setTasks: (tasks: TaskDefinition[]) => void;
  runtimeStarted: () => void;
  runtimeCompleted: (ok: boolean, error?: unknown) => void;
  evaluateActiveTask: (source: "continuous" | "runEnd", ctx: Omit<TaskRuntimeContext, "runtime">) => TaskCheckResult | null;
  clearTaskRecords: () => void;
}

export const createTasksSlice: StateCreator<TasksSlice, [], [], TasksSlice> = (set, get) => ({
  tasks: [...BUILTIN_TASKS],
  activeTaskId: BUILTIN_TASKS[0]?.id ?? null,
  lastRun: null,
  records: [],
  lastEvaluation: null,

  setActiveTaskId: (id) => set({ activeTaskId: id }),
  setTasks: (tasks) => set({ tasks: [...tasks] }),

  runtimeStarted: () => set({ lastRun: { startedAt: Date.now() } }),
  runtimeCompleted: (ok, error) =>
    set((state) => ({
      lastRun: state.lastRun ? { ...state.lastRun, endedAt: Date.now(), ok, error } : { startedAt: Date.now(), endedAt: Date.now(), ok, error },
    })),

  evaluateActiveTask: (source, ctxNoRuntime) => {
    const state = get();
    const task = state.tasks.find((t) => t.id === state.activeTaskId) ?? null;
    if (!task) return null;
    const exec = (ctxNoRuntime as any).executionState as string | undefined;
    const ctx: TaskRuntimeContext = {
      ...(ctxNoRuntime as any),
      runtime: {
        executionState: (exec as any) ?? "idle",
        lastRun: state.lastRun,
      },
    };
    if (task.evaluateOn === "onRunEnd" && source !== "runEnd") return null;
    const runStep = (step: TaskStepDefinition): TaskCheckResult => {
      const r = step.check(ctx);
      if (r.ok) return r;
      return {
        ...r,
        detail: { ...(r.detail ?? {}), stepId: r.detail?.stepId ?? step.id },
      };
    };

    const steps = task.steps?.length
      ? task.steps
      : task.check
        ? [{ id: "single", title: task.title, description: task.description, check: task.check } as TaskStepDefinition]
        : [];
    if (!steps.length) return null;

    const stepResults = steps.map((s) => {
      const r = runStep(s);
      return { stepId: s.id, title: s.title, ok: r.ok, hint: r.hint, detail: r.detail };
    });
    const passed = stepResults.filter((s) => s.ok).length;
    const ok = passed === stepResults.length;
    const progressPct = stepResults.length ? Math.round((passed / stepResults.length) * 100) : 0;
    const firstFailure = ok ? null : stepResults.find((s) => !s.ok) ?? null;

    const evalSnapshot: TaskEvaluation = {
      taskId: task.id,
      ts: Date.now(),
      ok,
      progressPct,
      steps: stepResults,
      firstFailure: firstFailure ? { stepId: firstFailure.stepId, hint: firstFailure.hint, detail: firstFailure.detail } : null,
    };
    set({ lastEvaluation: evalSnapshot });

    // record for history/toast
    const rec: TaskRunRecord = {
      taskId: task.id,
      ts: evalSnapshot.ts,
      ok,
      hint: firstFailure?.hint,
      detail: firstFailure?.detail,
      stepId: firstFailure?.stepId,
      source,
    };
    set((s) => ({ records: [rec, ...s.records].slice(0, 50) }));
    return ok ? { ok: true } : { ok: false, hint: firstFailure?.hint, detail: firstFailure?.detail };
  },

  clearTaskRecords: () => set({ records: [] }),
});


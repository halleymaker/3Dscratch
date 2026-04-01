import { describe, expect, it } from "vitest";
import { create } from "zustand";
import type { EventReadModelSnapshot } from "@/core/events/eventReadModel";
import { createTasksSlice, type TasksSlice } from "./tasksSlice";

const emptyEvents: EventReadModelSnapshot = {
  lastBroadcast: null,
  lastKeyDown: null,
  lastSpriteClick: null,
  lastStageClickAtMs: 0,
  lastCollisionPairs: new Map(),
  lastTimerThreshold: null,
  lastLoudnessThreshold: null,
  videoMotion: 0,
};

describe("TasksSlice", () => {
  it("records evaluation results", () => {
    const store = create<TasksSlice>()((...args) => ({
      ...createTasksSlice(...args),
    }));
    const res = store.getState().evaluateActiveTask("continuous", {
      events: emptyEvents,
      snapshot: { selectedObject: null, spritesCount: 0 },
      executionState: "idle",
    } as any);
    expect(res).not.toBeNull();
    expect(store.getState().records.length).toBeGreaterThan(0);
  });

  it("multi-step evaluation returns progress and failure detail", () => {
    const store = create<TasksSlice>()((...args) => ({
      ...createTasksSlice(...args),
    }));
    // default active task is onboarding with 2 steps; with spritesCount=0 should fail first step
    store.getState().evaluateActiveTask("continuous", {
      events: emptyEvents,
      snapshot: { selectedObject: null, spritesCount: 0 },
      executionState: "idle",
    } as any);
    const ev = (store.getState() as any).lastEvaluation;
    expect(ev).not.toBeNull();
    expect(ev.steps.length).toBeGreaterThan(1);
    expect(ev.progressPct).toBe(0);
    expect(ev.firstFailure).toBeTruthy();
    expect(ev.firstFailure.detail.related.type).toBe("snapshot");
  });
});


import { describe, expect, it } from "vitest";
import { create } from "zustand";
import type { Sprite } from "@/types";
import { createExecutionSlice, type ExecutionSlice } from "./executionSlice";
import { createProjectSlice, type ProjectSlice } from "./projectSlice";
import { createPlayerSlice, type PlayerSlice } from "./playerSlice";
import { createEditorSlice, type EditorSlice } from "./editorSlice";

function makeStore() {
  return create<PlayerSlice & ExecutionSlice & ProjectSlice & EditorSlice>()((...args) => ({
    ...createPlayerSlice(...args),
    ...createExecutionSlice(...args),
    ...createProjectSlice(...args),
    ...createEditorSlice(...args),
  }));
}

describe("EditorSlice gates & transients", () => {
  it("blocks editor writes during running", () => {
    const store = makeStore();
    store.getState().startExecution();
    const before = store.getState().player.position.x;
    store.getState().updateObject({ kind: "player", id: "player" }, { position: { x: 123 } }, { source: "editor" });
    expect(store.getState().player.position.x).toBe(before);
  });

  it("allows runtime writes during running", () => {
    const store = makeStore();
    store.getState().startExecution();
    store.getState().updateObject({ kind: "player", id: "player" }, { position: { x: 456 } }, { source: "runtime" });
    expect(store.getState().player.position.x).toBe(456);
  });

  it("resetEditorTransients clears hover and pending history", () => {
    const store = makeStore();
    store.getState().setHoveredObject({ kind: "player", id: "player" });
    store.getState().beginHistory({ kind: "player", id: "player" }, "t");
    expect(store.getState().hoveredObject).not.toBeNull();
    expect(store.getState().history.pending).not.toBeNull();
    store.getState().resetEditorTransients();
    expect(store.getState().hoveredObject).toBeNull();
    expect(store.getState().history.pending).toBeNull();
  });

  it("sprite snapshot writes update project.updatedAt via action", () => {
    const store = makeStore();
    const ref = { kind: "sprite" as const, id: "target-1" };
    const s0 = store.getState().getObject(ref) as Sprite;
    const t0 = store.getState().project.updatedAt;
    store.getState().setObjectSnapshot(ref, { ...s0, position: { ...s0.position, x: 9 } }, { source: "editor", recordHistory: false });
    expect(store.getState().project.updatedAt).not.toBe(t0);
  });

  it("cancelActiveTransform rolls back to pending.before", () => {
    const store = makeStore();
    const before = store.getState().player.position.x;
    store.getState().beginHistory({ kind: "player", id: "player" }, "drag");
    store.getState().setObjectSnapshot(
      { kind: "player", id: "player" },
      { ...store.getState().player, position: { ...store.getState().player.position, x: before + 10 } },
      { source: "editor", recordHistory: false }
    );
    expect(store.getState().player.position.x).toBe(before + 10);
    store.getState().cancelActiveTransform();
    expect(store.getState().player.position.x).toBe(before);
    expect(store.getState().history.pending).toBeNull();
  });
});


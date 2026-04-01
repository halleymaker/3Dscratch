import { describe, expect, it } from "vitest";
import { create } from "zustand";
import { createParticlesSlice, type ParticlesSlice } from "./particlesSlice";

describe("particlesSlice", () => {
  it("adds and prunes particles by ttl", () => {
    const useTestStore = create<ParticlesSlice>()((...a) => ({
      ...createParticlesSlice(...a),
    }));

    const id = useTestStore.getState().addParticles({
      type: "spark",
      count: 10,
      position: { x: 1, y: 2, z: 3 },
      ttlMs: 100,
      createdAtMs: 1000,
    });
    expect(id).toMatch(/^p-/);
    expect(useTestStore.getState().particles.length).toBe(1);

    useTestStore.getState().pruneParticles(1050);
    expect(useTestStore.getState().particles.length).toBe(1);

    useTestStore.getState().pruneParticles(1201);
    expect(useTestStore.getState().particles.length).toBe(0);
  });
});


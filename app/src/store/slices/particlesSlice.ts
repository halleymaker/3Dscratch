import type { StateCreator } from "zustand";

export type ParticleType = "spark" | "smoke";

export interface ParticleEmitter {
  id: string;
  type: ParticleType;
  count: number;
  position: { x: number; y: number; z: number };
  createdAtMs: number;
  ttlMs: number;
}

export interface ParticlesSlice {
  particles: ParticleEmitter[];
  addParticles: (emitter: Omit<ParticleEmitter, "id" | "createdAtMs"> & { id?: string; createdAtMs?: number }) => string;
  clearParticles: () => void;
  pruneParticles: (nowMs?: number) => void;
}

export const createParticlesSlice: StateCreator<ParticlesSlice> = (set, get) => ({
  particles: [],

  addParticles: (emitter) => {
    const id = emitter.id ?? `p-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const createdAtMs = emitter.createdAtMs ?? Date.now();
    const ttlMs = Number.isFinite(emitter.ttlMs) ? Math.max(0, emitter.ttlMs) : 1500;
    const count = Math.max(0, Math.floor(Number(emitter.count ?? 0)));
    const type = (emitter.type === "smoke" ? "smoke" : "spark") as ParticleType;
    const position = emitter.position ?? { x: 0, y: 0, z: 0 };

    const next: ParticleEmitter = { id, createdAtMs, ttlMs, count, type, position };
    set({ particles: [...get().particles, next] });
    return id;
  },

  clearParticles: () => set({ particles: [] }),

  pruneParticles: (nowMs) => {
    const now = nowMs ?? Date.now();
    const prev = get().particles;
    const next = prev.filter((p) => now - p.createdAtMs <= p.ttlMs);
    if (next.length !== prev.length) {
      set({ particles: next });
    }
  },
});


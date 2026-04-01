import { describe, expect, it, vi } from "vitest";
import { AudioSystem3D } from "./audioSystem3d";

describe("AudioSystem3D", () => {
  it("is no-op when AudioContext missing", async () => {
    const prev = (globalThis as any).AudioContext;
    const prevW = (globalThis as any).webkitAudioContext;
    (globalThis as any).AudioContext = undefined;
    (globalThis as any).webkitAudioContext = undefined;

    const sys = new AudioSystem3D(() => ({ x: 0, y: 0, z: 0 }));
    expect(sys.play3DSound("beep", { x: 0, y: 0, z: 0 })).toBeNull();
    sys.stopAllSounds();
    await sys.teardown();

    (globalThis as any).AudioContext = prev;
    (globalThis as any).webkitAudioContext = prevW;
  });

  it("creates and tears down when AudioContext available (mocked)", async () => {
    const resume = vi.fn(() => Promise.resolve());
    const close = vi.fn(() => Promise.resolve());
    const destination = {} as any;
    const listener = { positionX: { value: 0 }, positionY: { value: 0 }, positionZ: { value: 0 } } as any;

    const connect = vi.fn();
    const disconnect = vi.fn();
    const gainNode = { gain: { value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect, disconnect } as any;
    const pannerNode = { connect, disconnect, positionX: { value: 0 }, positionY: { value: 0 }, positionZ: { value: 0 } } as any;
    const oscNode: any = {
      type: "sine",
      frequency: { value: 0 },
      connect,
      disconnect,
      start: vi.fn(),
      stop: vi.fn(),
      onended: null,
    };

    class MockAudioContext {
      destination = destination;
      listener = listener;
      currentTime = 0;
      resume = resume;
      close = close;
      createGain() { return gainNode; }
      createPanner() { return pannerNode; }
      createOscillator() { return oscNode; }
    }

    const prev = (globalThis as any).AudioContext;
    (globalThis as any).AudioContext = MockAudioContext as any;

    const sys = new AudioSystem3D(() => ({ x: 1, y: 2, z: 3 }));
    const id = sys.play3DSound("beep", { x: 0, y: 0, z: 0 });
    expect(id).toMatch(/^snd-/);
    sys.stopAllSounds();
    await sys.teardown();
    expect(close).toHaveBeenCalled();

    (globalThis as any).AudioContext = prev;
  });
});


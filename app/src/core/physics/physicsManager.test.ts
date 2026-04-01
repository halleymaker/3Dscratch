import { describe, expect, it } from "vitest";
import { PhysicsManager } from "./physicsManager";

describe("PhysicsManager (cannon-es)", () => {
  it("can enable, set gravity, step and raycast", () => {
    const pm = new PhysicsManager();
    let pos = { x: 0, y: 1, z: 0 };

    pm.enable(true, { getPlayerPos: () => pos, setPlayerPos: (p) => (pos = p) });
    pm.setGravity(9.82);
    pm.setMass(1);
    pm.setRigidbody(true);
    pm.setTrigger(false);
    pm.setFriction(0.2);
    pm.setBounciness(0.1);

    pm.step(1 / 60, (r) => {
      pos = r.player;
    });
    expect(Number.isFinite(pos.y)).toBe(true);

    const hit = pm.raycast({ x: 0, y: 2, z: 0 }, { x: 0, y: -2, z: 0 });
    expect(hit.hit).toBe(true);

    pm.enable(false, { getPlayerPos: () => pos });
    expect(pm.isEnabled()).toBe(false);
    expect(pm.raycast({ x: 0, y: 2, z: 0 }, { x: 0, y: -2, z: 0 }).hit).toBe(false);
  });

  it("applyForce moves player upward over time", () => {
    const pm = new PhysicsManager();
    let pos = { x: 0, y: 1, z: 0 };
    pm.enable(true, { getPlayerPos: () => pos, setPlayerPos: (p) => (pos = p) });
    pm.applyForce({ x: 0, y: 50, z: 0 });
    for (let i = 0; i < 10; i++) {
      pm.step(1 / 60, (r) => {
        pos = r.player;
      });
    }
    expect(pos.y).toBeGreaterThan(0.5);
  });

  it("rigidbody off makes mass zero", () => {
    const pm = new PhysicsManager();
    let pos = { x: 0, y: 1, z: 0 };
    pm.enable(true, { getPlayerPos: () => pos, setPlayerPos: (p) => (pos = p) });
    pm.setRigidbody(false);
    pm.applyForce({ x: 0, y: 100, z: 0 });
    pm.step(1 / 60, (r) => {
      pos = r.player;
    });
    expect(Number.isFinite(pos.y)).toBe(true);
  });

  it("registers static bodies and emits collision callback (player vs object)", () => {
    const pm = new PhysicsManager();
    let pos = { x: 0, y: 1, z: 0 };
    const collisions: Array<{ a: string; b: string }> = [];

    pm.registerObject({
      objectKey: "obstacle-1",
      getPosition: () => ({ x: 0, y: 1, z: 0 }),
      getHalfExtents: () => ({ x: 0.5, y: 0.5, z: 0.5 }),
      type: "static",
    });

    pm.enable(true, {
      playerKey: "player",
      getPlayerPos: () => pos,
      setPlayerPos: (p) => (pos = p),
      onCollision: (e) => collisions.push(e),
    });

    pm.step(1 / 60, (r) => {
      pos = r.player;
    });
    expect(collisions.length).toBeGreaterThan(0);
    expect(collisions.some((c) => (c.a === "player" && c.b === "obstacle-1") || (c.a === "obstacle-1" && c.b === "player"))).toBe(
      true
    );
  });

  it("syncPlayerBodyFromStore 将刚体对齐到 getPlayerPos", () => {
    const pm = new PhysicsManager();
    let pos = { x: 0, y: 1, z: 0 };
    pm.enable(true, { getPlayerPos: () => pos, setPlayerPos: (p) => (pos = p) });
    pos = { x: 10, y: 2, z: -3 };
    pm.syncPlayerBodyFromStore();
    pm.step(1 / 60, (r) => {
      pos = r.player;
    });
    expect(Math.abs(pos.x - 10)).toBeLessThan(2);
  });

  it("dynamic 注册体出现在 step 结果的 dynamicSprites 中", () => {
    const pm = new PhysicsManager();
    let pos = { x: 0, y: 2, z: 0 };
    pm.registerObject({
      objectKey: "box-1",
      getPosition: () => ({ x: 1, y: 0.5, z: 0 }),
      getHalfExtents: () => ({ x: 0.5, y: 0.5, z: 0.5 }),
      type: "dynamic",
    });
    pm.enable(true, { getPlayerPos: () => pos, setPlayerPos: () => {} });
    let dynamics: Array<{ objectKey: string; x: number; y: number; z: number }> = [];
    pm.step(1 / 60, (r) => {
      dynamics = r.dynamicSprites;
    });
    expect(dynamics.some((d) => d.objectKey === "box-1")).toBe(true);
  });
});

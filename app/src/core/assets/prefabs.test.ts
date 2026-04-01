import { describe, expect, it } from "vitest";
import { prefabColliderForSprite, resolvePrefabId } from "./prefabs";

describe("prefabs", () => {
  it("resolvePrefabId falls back to shape mapping", () => {
    const id = resolvePrefabId({
      id: "s1",
      name: "S",
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      color: "#fff",
      visible: true,
      scale: { x: 1, y: 1, z: 1 },
      shape: "sphere",
    });
    expect(id).toBe("basic.sphere");
  });

  it("prefabColliderForSprite scales box halfExtents", () => {
    const c = prefabColliderForSprite({
      id: "s1",
      name: "S",
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      color: "#fff",
      visible: true,
      scale: { x: 2, y: 3, z: 4 },
      prefabId: "basic.box",
    });
    expect(c.halfExtents).toMatchObject({ x: 1, y: 1.5, z: 2 });
  });
});


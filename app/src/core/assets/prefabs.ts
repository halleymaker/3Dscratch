import type { Sprite } from "@/types";

export type PrefabGeometryKind = "box" | "sphere" | "capsule";

export interface PrefabDefinition {
  id: string;
  title: string;
  description?: string;
  category: "basic" | "physics";
  geometry: PrefabGeometryKind;
  /** 默认颜色（面板新建时使用；用户可覆盖） */
  defaultColor: string;
  /** 默认材质预设 */
  defaultMaterialId: string;
  /** 默认物理类型 */
  defaultPhysicsBodyType: NonNullable<Sprite["physicsBodyType"]>;
  /** 默认对象级物理参数（可被 sprite.physics 覆盖） */
  defaultPhysics?: NonNullable<Sprite["physics"]>;
  /** 立方体：半尺寸；球：半径；胶囊：radius + halfHeight（不含半球） */
  collider:
    | { kind: "box"; halfExtents: { x: number; y: number; z: number } }
    | { kind: "sphere"; radius: number }
    | { kind: "capsule"; radius: number; halfHeight: number };
}

export const PREFABS: PrefabDefinition[] = [
  {
    id: "basic.box",
    title: "方块",
    description: "基础方块",
    category: "basic",
    geometry: "box",
    defaultColor: "#3B82F6",
    defaultMaterialId: "mat.plastic",
    defaultPhysicsBodyType: "static",
    defaultPhysics: { friction: 0.3, bounciness: 0.0, trigger: false },
    collider: { kind: "box", halfExtents: { x: 0.5, y: 0.5, z: 0.5 } },
  },
  {
    id: "basic.sphere",
    title: "球体",
    category: "basic",
    geometry: "sphere",
    defaultColor: "#22C55E",
    defaultMaterialId: "mat.plastic",
    defaultPhysicsBodyType: "static",
    defaultPhysics: { friction: 0.25, bounciness: 0.1, trigger: false },
    collider: { kind: "sphere", radius: 0.5 },
  },
  {
    id: "basic.capsule",
    title: "胶囊",
    category: "basic",
    geometry: "capsule",
    defaultColor: "#A855F7",
    defaultMaterialId: "mat.rubber",
    defaultPhysicsBodyType: "static",
    defaultPhysics: { friction: 0.6, bounciness: 0.0, trigger: false },
    collider: { kind: "capsule", radius: 0.35, halfHeight: 0.3 },
  },
  {
    id: "physics.dynamicBox",
    title: "动态方块",
    description: "可被推动/掉落（dynamic）",
    category: "physics",
    geometry: "box",
    defaultColor: "#F97316",
    defaultMaterialId: "mat.plastic",
    defaultPhysicsBodyType: "dynamic",
    defaultPhysics: { mass: 1, friction: 0.3, bounciness: 0.0, trigger: false },
    collider: { kind: "box", halfExtents: { x: 0.5, y: 0.5, z: 0.5 } },
  },
];

export function getPrefabById(id: string | null | undefined): PrefabDefinition | null {
  const v = String(id ?? "").trim();
  if (!v) return null;
  return PREFABS.find((p) => p.id === v) ?? null;
}

export function shapeToPrefabId(shape: Sprite["shape"]): string {
  return shape === "sphere" ? "basic.sphere" : shape === "capsule" ? "basic.capsule" : "basic.box";
}

export function resolvePrefabId(sprite: Sprite): string {
  return sprite.prefabId ?? shapeToPrefabId(sprite.shape);
}

export function prefabColliderForSprite(sprite: Sprite): { radius?: number; halfExtents?: { x: number; y: number; z: number } } {
  const prefab = getPrefabById(resolvePrefabId(sprite)) ?? getPrefabById("basic.box")!;
  const sc = sprite.scale ?? { x: 1, y: 1, z: 1 };
  if (prefab.collider.kind === "sphere") {
    const r = prefab.collider.radius * Math.max(sc.x, sc.y, sc.z);
    return { radius: r };
  }
  if (prefab.collider.kind === "capsule") {
    // 简化：以包围球近似（用于距离/触碰）；halfExtents 用 box 近似
    const r = prefab.collider.radius * Math.max(sc.x, sc.z);
    const h = prefab.collider.halfHeight * sc.y;
    return { radius: Math.max(r, h + r) };
  }
  // box
  return {
    halfExtents: {
      x: prefab.collider.halfExtents.x * sc.x,
      y: prefab.collider.halfExtents.y * sc.y,
      z: prefab.collider.halfExtents.z * sc.z,
    },
    radius: 0.866 * Math.max(sc.x, sc.y, sc.z),
  };
}


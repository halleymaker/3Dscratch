export interface MaterialPreset {
  id: string;
  title: string;
  /** 仅提供参数，不包含颜色（颜色来自 sprite.color） */
  params: {
    metalness?: number;
    roughness?: number;
    transparent?: boolean;
    opacity?: number;
  };
}

export const MATERIAL_PRESETS: MaterialPreset[] = [
  { id: "mat.plastic", title: "塑料", params: { metalness: 0.0, roughness: 0.6 } },
  { id: "mat.metal", title: "金属", params: { metalness: 1.0, roughness: 0.25 } },
  { id: "mat.rubber", title: "橡胶", params: { metalness: 0.0, roughness: 0.9 } },
  { id: "mat.glass", title: "玻璃", params: { metalness: 0.0, roughness: 0.05, transparent: true, opacity: 0.35 } },
];

export function getMaterialPresetById(id: string | null | undefined): MaterialPreset | null {
  const v = String(id ?? "").trim();
  if (!v) return null;
  return MATERIAL_PRESETS.find((m) => m.id === v) ?? null;
}


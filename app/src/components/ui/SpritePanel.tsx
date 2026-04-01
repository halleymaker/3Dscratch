import { motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '@/store/useStore';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import type { SceneObjectRef, Sprite } from '@/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PREFABS, resolvePrefabId } from '@/core/assets/prefabs';
import { MATERIAL_PRESETS } from '@/core/assets/materials';
import { PrefabLibraryDialog } from '@/components/ui/PrefabLibraryDialog';

export function SpritePanel() {
  const executionState = useStore((s) => s.executionState);
  const canEdit = executionState !== "running" && executionState !== "paused";
  const sprites = useStore((s) => s.project.sprites);
  const selectedObject = useStore((s) => (s as unknown as { selectedObject?: SceneObjectRef | null }).selectedObject ?? null);
  const transformMode = useStore((s) => (s as unknown as { transformMode?: "translate" | "rotate" | "scale" }).transformMode ?? "translate");
  const transformAxes = useStore((s) => (s as unknown as { transformAxes?: { x: boolean; y: boolean; z: boolean } }).transformAxes ?? { x: true, y: true, z: true });
  const snap = useStore((s) => (s as unknown as { snap?: { translate: number; rotateDeg: number; scale: number } }).snap ?? { translate: 0, rotateDeg: 0, scale: 0 });

  const setTransformMode = useStore((s) => (s as unknown as { setTransformMode?: (m: "translate" | "rotate" | "scale") => void }).setTransformMode);
  const setTransformAxes = useStore((s) => (s as unknown as { setTransformAxes?: (a: any) => void }).setTransformAxes);
  const setSnap = useStore((s) => (s as unknown as { setSnap?: (p: any) => void }).setSnap);

  const addProjectSprite = useStore((s) => s.addProjectSprite);
  const removeProjectSpriteById = useStore((s) => s.removeProjectSpriteById);
  const setSelectedObject = useStore((s) => (s as unknown as { setSelectedObject?: (r: SceneObjectRef | null) => void }).setSelectedObject);
  const updateObject = useStore((s) => (s as unknown as { updateObject?: (ref: SceneObjectRef, patch: Partial<Sprite>, opts?: any) => void }).updateObject);
  const undo = useStore((s) => (s as unknown as { undo?: () => void }).undo);
  const redo = useStore((s) => (s as unknown as { redo?: () => void }).redo);
  const history = useStore((s) => (s as unknown as { history?: { past: any[]; future: any[] } }).history ?? { past: [], future: [] });

  const objectList = useMemo(() => {
    const out: Array<{ ref: SceneObjectRef; label: string }> = [{ ref: { kind: "player", id: "player" }, label: "玩家（角色1）" }];
    sprites.forEach((sp) => out.push({ ref: { kind: "sprite", id: sp.id }, label: sp.name }));
    return out;
  }, [sprites]);

  const selected = useStore((s) => (s as unknown as { getObject?: (r: SceneObjectRef | null) => Sprite | null }).getObject?.(selectedObject) ?? null);
  const isSprite = selectedObject?.kind === "sprite";

  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!selectedObject) return;
    const el = listRef.current?.querySelector(`[data-object-id="${selectedObject.kind}:${selectedObject.id}"]`);
    if (el && "scrollIntoView" in el) (el as any).scrollIntoView({ block: "nearest" });
  }, [selectedObject]);

  const createSprite = () => {
    if (!canEdit) return;
    const id = `sprite-${Date.now()}`;
    const baseName = '角色';
    const taken = new Set(sprites.map((s) => s.name));
    let n = sprites.length + 1;
    while (taken.has(`${baseName}${n}`)) n += 1;
    const name = `${baseName}${n}`;
    addProjectSprite({
      id,
      name,
      position: { x: 0, y: 0.5, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
      prefabId: "basic.box",
      physicsBodyType: "static",
      color: '#3B82F6',
      materialId: "mat.plastic",
      physics: { friction: 0.3, bounciness: 0.0, trigger: false },
      visible: true,
      renderOrder: 0,
    });
    setSelectedObject?.({ kind: "sprite", id });
  };
  
  const [draft, setDraft] = useState<{ name?: string; color?: string; visible?: boolean; renderOrder?: string }>({});
  useEffect(() => {
    setDraft({
      name: selected?.name ?? "",
      color: selected?.color ?? "#ffffff",
      visible: selected?.visible ?? true,
      renderOrder: String(selected?.renderOrder ?? 0),
    });
  }, [selectedObject?.kind, selectedObject?.id]); // intentional: re-init on selection change
  
  const commit = (patch: Partial<Sprite>, label: string) => {
    if (!selectedObject) return;
    updateObject?.(selectedObject, patch, { recordHistory: true, label, source: "editor" });
  };
  
  return (
    <motion.div
      initial={{ x: -200, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.4, delay: 0.3, ease: [0.4, 0, 0.2, 1] }}
      className="absolute bottom-4 left-4 w-72 bg-slate-800/90 backdrop-blur-sm border border-slate-700 rounded-xl p-4 shadow-lg"
    >
      <h3 className="text-sm font-semibold text-white mb-3">对象面板</h3>
      {!canEdit ? (
        <div className="mb-2 rounded border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          当前为运行/暂停态，编辑已锁定（可停止后继续编辑）。
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" disabled={!canEdit || !history.past.length} onClick={() => undo?.()}>
            撤销
          </Button>
          <Button type="button" size="sm" variant="outline" disabled={!canEdit || !history.future.length} onClick={() => redo?.()}>
            重做
          </Button>
        </div>
        <div className="flex gap-2">
          <PrefabLibraryDialog
            disabled={!canEdit}
            currentPrefabId="basic.box"
            onPick={() => {}}
            triggerTestId="open-prefab-library"
          />
          <Button type="button" size="sm" disabled={!canEdit} onClick={createSprite} data-testid="create-sprite">
            新建精灵
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        <div ref={listRef} className="max-h-32 overflow-auto rounded border border-slate-700 bg-slate-900/40">
          <div className="divide-y divide-slate-700">
            {objectList.map((row) => {
              const key = `${row.ref.kind}:${row.ref.id}`;
              const active = selectedObject?.kind === row.ref.kind && selectedObject.id === row.ref.id;
              return (
                <button
                  key={key}
                  data-object-id={key}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => setSelectedObject?.(row.ref)}
                  className={
                    active
                      ? "w-full px-3 py-2 text-left text-sm text-white bg-sky-500/20"
                      : `w-full px-3 py-2 text-left text-sm ${canEdit ? "text-slate-200 hover:bg-slate-800/60" : "text-slate-500"}`
                  }
                >
                  <div className="flex items-center justify-between">
                    <span className="truncate">{row.label}</span>
                    <span className="ml-2 text-[10px] text-slate-400 font-mono">{row.ref.kind}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 rounded border border-slate-700 bg-slate-900/40 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs text-slate-400">选中</div>
              <div className="text-sm text-white truncate">{selected?.name ?? "未选择"}</div>
            </div>
            {isSprite && selectedObject ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={!canEdit}
                onClick={() => {
                  removeProjectSpriteById(selectedObject.id);
                  setSelectedObject?.(null);
                }}
              >
                删除
              </Button>
            ) : null}
          </div>

          <div className="space-y-1">
            <Label className="text-xs text-slate-400">变换模式</Label>
            <Select value={transformMode} onValueChange={(v) => setTransformMode?.(v as any)}>
              <SelectTrigger disabled={!canEdit} className="h-8 w-full bg-slate-900 border-slate-600 text-white text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="translate">平移（锁Y）</SelectItem>
                <SelectItem value="rotate">旋转</SelectItem>
                <SelectItem value="scale">缩放</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs text-slate-400">轴向显示</Label>
            <div className="grid grid-cols-3 gap-2">
              {(["x", "y", "z"] as const).map((axis) => {
                const disabled = transformMode === "translate" && axis === "y";
                const checked = axis === "y" && transformMode === "translate" ? false : Boolean((transformAxes as any)[axis]);
                return (
                  <button
                    key={axis}
                    type="button"
                    disabled={!canEdit || disabled}
                    onClick={() => setTransformAxes?.({ [axis]: !checked })}
                    className={
                      disabled
                        ? "h-8 rounded border border-slate-700 text-slate-500 text-sm"
                        : checked
                          ? "h-8 rounded border border-slate-600 bg-sky-500/20 text-white text-sm"
                          : "h-8 rounded border border-slate-700 text-slate-200 text-sm hover:bg-slate-800/60"
                    }
                  >
                    {axis.toUpperCase()}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <span className="text-xs text-slate-500">平移吸附</span>
              <Input
                inputMode="decimal"
                value={String(snap.translate)}
                disabled={!canEdit}
                onChange={(e) => setSnap?.({ translate: Number(e.target.value) || 0 })}
                className="h-8 bg-slate-900 border-slate-600 text-white text-sm font-mono"
              />
            </div>
            <div>
              <span className="text-xs text-slate-500">旋转吸附(°)</span>
              <Input
                inputMode="decimal"
                value={String(snap.rotateDeg)}
                disabled={!canEdit}
                onChange={(e) => setSnap?.({ rotateDeg: Number(e.target.value) || 0 })}
                className="h-8 bg-slate-900 border-slate-600 text-white text-sm font-mono"
              />
            </div>
            <div>
              <span className="text-xs text-slate-500">缩放吸附</span>
              <Input
                inputMode="decimal"
                value={String(snap.scale)}
                disabled={!canEdit}
                onChange={(e) => setSnap?.({ scale: Number(e.target.value) || 0 })}
                className="h-8 bg-slate-900 border-slate-600 text-white text-sm font-mono"
              />
            </div>
          </div>

          {selected ? (
            <>
              <div className="space-y-1">
                <Label className="text-xs text-slate-400">名称</Label>
                <Input
                  value={draft.name ?? ""}
                  disabled={!canEdit}
                  onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                  onBlur={() => commit({ name: String(draft.name ?? "") }, "name")}
                  className="h-8 bg-slate-900 border-slate-600 text-white text-sm"
                />
              </div>

              {isSprite ? (
                <div className="space-y-1">
                  <Label className="text-xs text-slate-400">Prefab</Label>
                  <div className="flex gap-2">
                  <Select
                    value={resolvePrefabId(selected)}
                    disabled={!canEdit}
                    onValueChange={(v) => commit({ prefabId: String(v ?? "basic.box") }, "prefab")}
                  >
                    <SelectTrigger className="h-8 w-full bg-slate-900 border-slate-600 text-white text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PREFABS.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <PrefabLibraryDialog
                    disabled={!canEdit}
                    currentPrefabId={resolvePrefabId(selected)}
                    onPick={(id) => commit({ prefabId: id }, "prefab")}
                    triggerTestId="open-prefab-library-for-selected"
                  />
                  </div>
                </div>
              ) : null}

              {isSprite ? (
                <div className="space-y-1">
                  <Label className="text-xs text-slate-400">材质</Label>
                  <Select
                    value={selected.materialId ?? "mat.plastic"}
                    disabled={!canEdit}
                    onValueChange={(v) => commit({ materialId: String(v ?? "mat.plastic") }, "material")}
                  >
                    <SelectTrigger className="h-8 w-full bg-slate-900 border-slate-600 text-white text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MATERIAL_PRESETS.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}

              {isSprite ? (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-xs text-slate-500">摩擦 0~1</span>
                    <Input
                      inputMode="decimal"
                      disabled={!canEdit}
                      value={String(selected.physics?.friction ?? "")}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        commit(
                          { physics: { ...(selected.physics ?? {}), friction: Number.isFinite(v) ? v : undefined } },
                          "physics.friction"
                        );
                      }}
                      className="h-8 bg-slate-900 border-slate-600 text-white text-sm font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">弹性 0~1</span>
                    <Input
                      inputMode="decimal"
                      disabled={!canEdit}
                      value={String(selected.physics?.bounciness ?? "")}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        commit(
                          { physics: { ...(selected.physics ?? {}), bounciness: Number.isFinite(v) ? v : undefined } },
                          "physics.bounciness"
                        );
                      }}
                      className="h-8 bg-slate-900 border-slate-600 text-white text-sm font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">质量</span>
                    <Input
                      inputMode="decimal"
                      disabled={!canEdit}
                      value={String(selected.physics?.mass ?? "")}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        commit(
                          { physics: { ...(selected.physics ?? {}), mass: Number.isFinite(v) ? v : undefined } },
                          "physics.mass"
                        );
                      }}
                      className="h-8 bg-slate-900 border-slate-600 text-white text-sm font-mono"
                    />
                  </div>
                  <div className="flex items-center justify-between rounded border border-slate-700 bg-slate-900/40 px-3 py-2 mt-5">
                    <span className="text-xs text-slate-400">触发器</span>
                    <Switch
                      checked={Boolean(selected.physics?.trigger)}
                      disabled={!canEdit}
                      onCheckedChange={(v) => commit({ physics: { ...(selected.physics ?? {}), trigger: v } }, "physics.trigger")}
                    />
                  </div>
                </div>
              ) : null}

              <div className="flex items-center justify-between">
                <Label className="text-xs text-slate-400">可见</Label>
                <Switch
                  checked={Boolean(draft.visible)}
                  disabled={!canEdit}
                  onCheckedChange={(v) => {
                    setDraft((d) => ({ ...d, visible: v }));
                    commit({ visible: v }, "visible");
                  }}
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-slate-400">颜色</Label>
                <div className="flex items-center gap-2">
                  <input
                    id="sprite-panel-object-color"
                    name="sprite-panel-object-color"
                    type="color"
                    value={draft.color ?? "#ffffff"}
                    disabled={!canEdit}
                    onChange={(e) => {
                      const v = e.target.value;
                      setDraft((d) => ({ ...d, color: v }));
                      commit({ color: v }, "color");
                    }}
                    className="w-10 h-8 rounded cursor-pointer"
                    aria-label="对象颜色"
                  />
                  <span className="text-sm text-slate-300 font-mono">{draft.color ?? ""}</span>
                </div>
              </div>
            </>
          ) : (
            <div className="text-xs text-slate-400">在场景或列表中点击一个对象进行编辑。</div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

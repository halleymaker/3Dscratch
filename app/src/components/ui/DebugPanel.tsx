import { useMemo, useState } from "react";
import { useStore } from "@/store/useStore";
import { executionEngineV2 } from "@/core/runtime/executionEngineV2";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function DebugPanel() {
  const [open, setOpen] = useState(false);
  const executionState = useStore((s) => s.executionState);
  const selectedObject = useStore((s) => (s as unknown as { selectedObject?: any }).selectedObject ?? null);
  const hoveredObject = useStore((s) => (s as unknown as { hoveredObject?: any }).hoveredObject ?? null);
  const spritesCount = useStore((s) => s.project.sprites.length);
  const transformMode = useStore((s) => (s as unknown as { transformMode?: string }).transformMode ?? "translate");
  const snap = useStore((s) => (s as unknown as { snap?: any }).snap ?? { translate: 0, rotateDeg: 0, scale: 0 });

  const events = useMemo(() => executionEngineV2.getEventReadModel(), [executionState, selectedObject, hoveredObject]);

  return (
    <div className="absolute bottom-4 right-4 z-40 w-[360px] pointer-events-auto">
      <div className="flex justify-end mb-2">
        <Button type="button" size="sm" variant="outline" onClick={() => setOpen((v) => !v)}>
          {open ? "关闭调试" : "打开调试"}
        </Button>
      </div>
      {open ? (
        <Card className="bg-slate-800/90 border-slate-700 backdrop-blur-sm">
          <CardHeader className="py-4">
            <CardTitle className="text-white text-sm">Debug</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-slate-200">
            <div>executionState: <span className="font-mono">{executionState}</span></div>
            <div>spritesCount: <span className="font-mono">{spritesCount}</span></div>
            <div>selected: <span className="font-mono">{selectedObject ? `${selectedObject.kind}:${selectedObject.id}` : "null"}</span></div>
            <div>hovered: <span className="font-mono">{hoveredObject ? `${hoveredObject.kind}:${hoveredObject.id}` : "null"}</span></div>
            <div>transformMode: <span className="font-mono">{transformMode}</span></div>
            <div>snap: <span className="font-mono">{JSON.stringify(snap)}</span></div>
            <div className="pt-2 border-t border-slate-700">
              <div>lastBroadcast: <span className="font-mono">{events.lastBroadcast?.name ?? "-"}</span></div>
              <div>lastKeyDown: <span className="font-mono">{events.lastKeyDown?.key ?? "-"}</span></div>
              <div>lastSpriteClick: <span className="font-mono">{events.lastSpriteClick?.spriteKey ?? "-"}</span></div>
              <div>lastStageClickAtMs: <span className="font-mono">{events.lastStageClickAtMs ?? 0}</span></div>
              <div>videoMotion: <span className="font-mono">{events.videoMotion ?? 0}</span></div>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}


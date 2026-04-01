import { useMemo, useState } from "react";
import { PREFABS } from "@/core/assets/prefabs";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PrefabThumbnail } from "@/components/ui/PrefabThumbnail";
import { Star } from "lucide-react";
import { useStore } from "@/store/useStore";

export function PrefabLibraryDialog(props: {
  disabled?: boolean;
  currentPrefabId: string;
  onPick: (prefabId: string) => void;
  triggerTestId?: string;
}) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"all" | "basic" | "physics">("all");
  const [view, setView] = useState<"all" | "favorites" | "recents">("all");

  const favorites = useStore((s) => (s as unknown as { prefabFavorites?: string[] }).prefabFavorites ?? []);
  const recents = useStore((s) => (s as unknown as { prefabRecents?: string[] }).prefabRecents ?? []);
  const toggleFavorite = useStore((s) => (s as unknown as { togglePrefabFavorite?: (id: string) => void }).togglePrefabFavorite);
  const recordRecent = useStore((s) => (s as unknown as { recordPrefabRecent?: (id: string) => void }).recordPrefabRecent);

  const list = useMemo(() => {
    const qq = q.trim().toLowerCase();
    const base = PREFABS.filter((p) => {
      if (cat !== "all" && p.category !== cat) return false;
      if (!qq) return true;
      return (
        p.id.toLowerCase().includes(qq) ||
        p.title.toLowerCase().includes(qq) ||
        String(p.description ?? "").toLowerCase().includes(qq)
      );
    });
    if (view === "favorites") return base.filter((p) => favorites.includes(p.id));
    if (view === "recents") return base.filter((p) => recents.includes(p.id)).sort((a, b) => recents.indexOf(a.id) - recents.indexOf(b.id));
    return base;
  }, [q, cat, view, favorites, recents]);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={props.disabled}
          data-testid={props.triggerTestId}
        >
          打开资源库
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl bg-slate-900 border-slate-700 text-slate-100" data-testid="prefab-library-dialog">
        <DialogHeader>
          <DialogTitle>资源库（Prefab）</DialogTitle>
          <DialogDescription className="text-slate-400">
            选择一个 prefab 应用到当前精灵。支持分类与搜索。
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-2">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜索 prefab…"
            className="bg-slate-950 border-slate-700"
          />
          <Button type="button" variant={cat === "all" ? "default" : "outline"} onClick={() => setCat("all")}>
            全部
          </Button>
          <Button type="button" variant={cat === "basic" ? "default" : "outline"} onClick={() => setCat("basic")}>
            基础
          </Button>
          <Button type="button" variant={cat === "physics" ? "default" : "outline"} onClick={() => setCat("physics")}>
            物理
          </Button>
        </div>

        <div className="flex gap-2">
          <Button type="button" size="sm" variant={view === "all" ? "default" : "outline"} onClick={() => setView("all")}>
            全部
          </Button>
          <Button
            type="button"
            size="sm"
            variant={view === "favorites" ? "default" : "outline"}
            onClick={() => setView("favorites")}
          >
            收藏
          </Button>
          <Button
            type="button"
            size="sm"
            variant={view === "recents" ? "default" : "outline"}
            onClick={() => setView("recents")}
          >
            最近
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[52vh] overflow-auto pr-1" data-testid="prefab-library-list">
          {list.map((p) => {
            const active = p.id === props.currentPrefabId;
            const fav = favorites.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                data-testid={`prefab-card-${p.id}`}
                draggable={!props.disabled}
                onDragStart={(e) => {
                  e.dataTransfer.setData("application/x-edu3d-prefab", p.id);
                  e.dataTransfer.effectAllowed = "copy";
                }}
                onClick={() => {
                  recordRecent?.(p.id);
                  props.onPick(p.id);
                }}
                className={
                  active
                    ? "rounded-lg border border-sky-500 bg-sky-500/10 p-3 text-left"
                    : "rounded-lg border border-slate-700 bg-slate-950/40 p-3 text-left hover:bg-slate-800/40"
                }
              >
                <div className="flex items-center gap-2">
                  <PrefabThumbnail prefabId={p.id} />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-white truncate">{p.title}</div>
                    <div className="text-[10px] text-slate-400 font-mono truncate">{p.id}</div>
                  </div>
                  <button
                    type="button"
                    className={fav ? "ml-auto text-yellow-300" : "ml-auto text-slate-500 hover:text-slate-300"}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleFavorite?.(p.id);
                    }}
                    aria-label={fav ? "取消收藏" : "收藏"}
                  >
                    <Star className="h-4 w-4" />
                  </button>
                </div>
                {p.description ? <div className="mt-2 text-xs text-slate-300 line-clamp-2">{p.description}</div> : null}
                <div className="mt-2 text-[10px] text-slate-400">
                  {p.category} · {p.geometry} · {p.defaultPhysicsBodyType}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex justify-end gap-2">
          <DialogClose asChild>
            <Button type="button" variant="outline">
              关闭
            </Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}


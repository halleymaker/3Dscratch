import { useEffect } from "react";
import { toast } from "sonner";
import { useStore } from "@/store/useStore";
import { executionEngineV2 } from "@/core/runtime/executionEngineV2";

function isTextInputTarget(target: EventTarget | null): boolean {
  if (!target || !(target as HTMLElement).tagName) return false;
  const el = target as HTMLElement;
  const tag = el.tagName.toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") return true;
  if (el.isContentEditable) return true;
  return false;
}

export function EditorShortcuts() {
  useEffect(() => {
    const cancelIfPending = (reason: string) => {
      const state = useStore.getState() as any;
      const pending = state.history?.pending;
      if (!pending) return;
      state.cancelActiveTransform?.();
      // 如果拖拽卡住，通常相机 controls 也会被禁用，这里一起恢复
      executionEngineV2.setOrbitControlsDisabled(false);
      toast.info(`已取消拖拽（${reason}）`);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const state = useStore.getState() as any;
      const exec = state.executionState as string;
      const canEdit = exec !== "running" && exec !== "paused";

      // 运行态不处理编辑快捷键，但允许 ESC 关闭 prompt/overlay（由各自组件处理）
      if (!canEdit) return;
      if (isTextInputTarget(e.target)) return;

      const key = e.key.toLowerCase();
      const ctrlOrCmd = e.ctrlKey || e.metaKey;

      // Undo/Redo
      if (ctrlOrCmd && key === "z" && !e.shiftKey) {
        e.preventDefault();
        state.undo?.();
        return;
      }
      if (ctrlOrCmd && (key === "y" || (key === "z" && e.shiftKey))) {
        e.preventDefault();
        state.redo?.();
        return;
      }

      // ESC: cancel active transform if any, else clear selection
      if (e.key === "Escape") {
        e.preventDefault();
        const pending = state.history?.pending;
        if (pending) {
          state.cancelActiveTransform?.();
          toast.info("已取消拖拽");
          return;
        }
        state.setSelectedObject?.(null);
        return;
      }

      // Delete selected sprite
      if (e.key === "Delete" || e.key === "Backspace") {
        const sel = state.selectedObject;
        if (!sel || sel.kind !== "sprite") return;
        e.preventDefault();
        state.removeProjectSpriteById?.(sel.id);
        state.setSelectedObject?.(null);
      }
    };

    window.addEventListener("keydown", onKeyDown, { capture: true });
    const onBlur = () => cancelIfPending("窗口失焦");
    const onVisibility = () => {
      if (document.visibilityState !== "visible") cancelIfPending("页面不可见");
    };
    const onPointerCancel = () => cancelIfPending("pointercancel");
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pointercancel", onPointerCancel as any, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown, { capture: true } as any);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointercancel", onPointerCancel as any, { capture: true } as any);
    };
  }, []);

  return null;
}


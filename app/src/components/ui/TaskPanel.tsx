import { useEffect, useMemo } from "react";
import { toast } from "sonner";
import { executionEngineV2 } from "@/core/runtime/executionEngineV2";
import { useStore } from "@/store/useStore";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

export function TaskPanel() {
  const executionState = useStore((s) => s.executionState);
  const selectedObject = useStore((s) => (s as unknown as { selectedObject?: any }).selectedObject ?? null);
  const spritesCount = useStore((s) => s.project.sprites.length);
  const tasks = useStore((s) => (s as unknown as { tasks?: any[] }).tasks ?? []);
  const activeTaskId = useStore((s) => (s as unknown as { activeTaskId?: string | null }).activeTaskId ?? null);
  const setActiveTaskId = useStore((s) => (s as unknown as { setActiveTaskId?: (id: string | null) => void }).setActiveTaskId);
  const evaluateActiveTask = useStore((s) => (s as unknown as { evaluateActiveTask?: (source: "continuous" | "runEnd", ctx: any) => any }).evaluateActiveTask);
  const records = useStore((s) => (s as unknown as { records?: any[] }).records ?? []);
  const lastRun = useStore((s) => (s as unknown as { lastRun?: any }).lastRun ?? null);
  const lastEvaluation = useStore((s) => (s as unknown as { lastEvaluation?: any }).lastEvaluation ?? null);

  const task = useMemo(() => tasks.find((t) => t.id === activeTaskId) ?? tasks[0], [tasks, activeTaskId]);
  const lastRecord = records[0] ?? null;

  useEffect(() => {
    if (!task) return;
    evaluateActiveTask?.("continuous", {
      events: executionEngineV2.getEventReadModel(),
      snapshot: { selectedObject, spritesCount },
      executionState,
    });
  }, [executionState, selectedObject, spritesCount, task?.id, evaluateActiveTask]);

  useEffect(() => {
    if (!task) return;
    if (!lastRun?.endedAt) return;
    evaluateActiveTask?.("runEnd", {
      events: executionEngineV2.getEventReadModel(),
      snapshot: { selectedObject, spritesCount },
      executionState,
    });
  }, [lastRun?.endedAt, task?.id, evaluateActiveTask, executionState, selectedObject, spritesCount]);

  useEffect(() => {
    if (!lastRecord || !task) return;
    if (lastRecord.taskId !== task.id) return;
    if (lastRecord.source === "continuous" && !(executionState === "running" || executionState === "paused" || lastRecord.ok)) return;
    if (lastRecord.ok) toast.success(`任务通过：${task.title}`);
    else toast.info(lastRecord.hint ?? `任务未通过：${task.title}`);
  }, [lastRecord?.ts, task?.id]);

  if (!task) return null;
  const evalForTask = lastEvaluation?.taskId === task.id ? lastEvaluation : null;

  return (
    <div className="absolute top-16 right-4 z-30 w-[340px]" data-testid="task-panel">
      <Card className="bg-slate-800/90 border-slate-700 backdrop-blur-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-sm">任务 / 关卡</CardTitle>
          <CardDescription className="text-slate-300 text-xs">
            多步骤验收：失败可定位到具体条件/事件字段。
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2 flex-wrap">
            {tasks.map((t) => (
              <Button
                key={t.id}
                type="button"
                size="sm"
                variant={t.id === task.id ? "default" : "outline"}
                onClick={() => {
                  setActiveTaskId?.(t.id);
                }}
              >
                {t.title}
              </Button>
            ))}
          </div>

          <div className="rounded border border-slate-700 bg-slate-900/40 p-3">
            <div className="text-sm text-white font-medium">{task.title}</div>
            <div className="mt-1 text-xs text-slate-300">{task.description}</div>
          </div>

          <div className="space-y-2 rounded border border-slate-700 bg-slate-900/40 p-3">
            <div className="flex items-center justify-between">
              <div className="text-xs text-slate-300">进度</div>
              <div className="text-xs text-slate-300 font-mono" data-testid="task-progress-pct">
                {evalForTask ? `${evalForTask.progressPct}%` : "0%"}
              </div>
            </div>
            <Progress value={evalForTask?.progressPct ?? 0} data-testid="task-progress" />
            <div className="space-y-1">
              {(evalForTask?.steps ?? []).map((s: any) => (
                <div key={s.stepId} className="flex items-start justify-between gap-2" data-testid={`task-step-${s.stepId}`}>
                  <div className="min-w-0">
                    <div className={s.ok ? "text-xs text-emerald-300" : "text-xs text-slate-200"}>
                      {s.ok ? "✓" : "•"} {s.title}
                    </div>
                    {!s.ok && s.hint ? <div className="text-[11px] text-amber-200">{s.hint}</div> : null}
                    {!s.ok && s.detail ? (
                      <div className="text-[10px] text-slate-400 font-mono">
                        {s.detail.expected ? `expected: ${s.detail.expected} ` : ""}
                        {s.detail.actual ? `actual: ${s.detail.actual} ` : ""}
                        {s.detail.related ? `related: ${s.detail.related.type}.${s.detail.related.key}` : ""}
                      </div>
                    ) : null}
                  </div>
                  <div className={s.ok ? "text-[10px] text-emerald-300" : "text-[10px] text-slate-500"}>
                    {s.ok ? "通过" : "未通过"}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="text-[11px] text-slate-400" data-testid="task-snapshot">
            当前：精灵数 {spritesCount}，选中 {selectedObject?.kind ?? "无"}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}


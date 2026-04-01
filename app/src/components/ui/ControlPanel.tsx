import { useCallback, useEffect, useMemo, useState } from 'react';
import * as Blockly from 'blockly';
import { Pause, Play, Square, RotateCcw, StepForward, CornerDownLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { executionEngineV2 } from '@/core/runtime/executionEngineV2';
import { useExecution, useExecutionActions, usePlayerActions } from '@/store/useStore';

export function ControlPanel() {
  const { executionState, executionSpeedMultiplier } = useExecution();
  const { setExecutionSpeedMultiplier, resetExecution, setCurrentBlockId } = useExecutionActions();
  const { resetPlayer } = usePlayerActions();

  const [fps, setFps] = useState(60);

  const canRun = executionState !== 'running' && executionState !== 'paused';
  const canStop = executionState === 'running' || executionState === 'paused';
  const canPause = executionState === 'running' || executionState === 'paused';
  const isPaused = executionState === 'paused';

  const speedValue = useMemo(() => [executionSpeedMultiplier], [executionSpeedMultiplier]);

  // FPS计算（轻量版）
  useEffect(() => {
    let last = performance.now();
    let frames = 0;
    let raf = 0;

    const tick = () => {
      const now = performance.now();
      frames += 1;
      if (now - last >= 1000) {
        setFps(frames);
        frames = 0;
        last = now;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const getWorkspace = () =>
    (window as unknown as { getBlocklyWorkspace?: () => Blockly.Workspace }).getBlocklyWorkspace?.();

  const run = useCallback(async () => {
    if (!canRun) return;
    const ws = getWorkspace();
    if (!ws) return;
    await executionEngineV2.executeFromWorkspace(ws);
  }, [canRun]);

  const stop = useCallback(() => {
    if (!canStop) return;
    executionEngineV2.stopExecution();
  }, [canStop]);

  const pauseResume = useCallback(() => {
    if (!canPause) return;
    if (isPaused) executionEngineV2.resumeExecution();
    else executionEngineV2.pauseExecution();
  }, [canPause, isPaused]);

  const reset = useCallback(() => {
    executionEngineV2.stopExecution();
    resetExecution();
    setCurrentBlockId(null);
    resetPlayer();
  }, [resetExecution, resetPlayer, setCurrentBlockId]);

  const stepOver = useCallback(async () => {
    await executionEngineV2.stepOver();
  }, []);

  const stepInto = useCallback(async () => {
    await executionEngineV2.stepInto();
  }, []);

  // 快捷键：F5/F6/F7/F8/F9
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F5') {
        e.preventDefault();
        void run();
      } else if (e.key === 'F6') {
        e.preventDefault();
        stop();
      } else if (e.key === 'F7') {
        e.preventDefault();
        pauseResume();
      } else if (e.key === 'F8') {
        e.preventDefault();
        void stepOver();
      } else if (e.key === 'F9') {
        e.preventDefault();
        void stepInto();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pauseResume, run, stepInto, stepOver, stop]);

  return (
    <div className="absolute bottom-10 left-4 z-30 flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 backdrop-blur px-3 py-2">
      {/* 运行控制 */}
      <Button
        size="sm"
        className="bg-green-600 hover:bg-green-700"
        disabled={!canRun}
        onClick={() => void run()}
        title="运行 (F5)"
      >
        <Play className="w-4 h-4 mr-2" />
        运行
      </Button>

      <Button
        size="sm"
        variant="destructive"
        disabled={!canStop}
        onClick={stop}
        title="停止 (F6)"
      >
        <Square className="w-4 h-4 mr-2" />
        停止
      </Button>

      <Button
        size="sm"
        variant="outline"
        className="bg-slate-800 border-slate-700 text-slate-100 hover:bg-slate-700"
        disabled={!canPause}
        onClick={pauseResume}
        title="暂停/继续 (F7)"
      >
        {isPaused ? <Play className="w-4 h-4 mr-2" /> : <Pause className="w-4 h-4 mr-2" />}
        {isPaused ? '继续' : '暂停'}
      </Button>

      <Button
        size="sm"
        variant="outline"
        className="bg-slate-800 border-slate-700 text-slate-100 hover:bg-slate-700"
        onClick={reset}
        title="重置"
      >
        <RotateCcw className="w-4 h-4 mr-2" />
        重置
      </Button>

      <div className="mx-2 h-6 w-px bg-slate-700" />

      {/* 速度控制 */}
      <div className="flex items-center gap-2 text-xs text-slate-200">
        <span className="text-slate-300">速度</span>
        <div className="w-28">
          <Slider
            value={speedValue}
            min={0.1}
            max={5}
            step={0.1}
            onValueChange={(v) => setExecutionSpeedMultiplier(v[0] ?? 1)}
          />
        </div>
        <span className="w-10 text-right font-mono text-slate-100">{executionSpeedMultiplier.toFixed(1)}x</span>
      </div>

      <div className="mx-2 h-6 w-px bg-slate-700" />

      {/* 调试控制 */}
      <Button
        size="sm"
        variant="outline"
        className="bg-slate-800 border-slate-700 text-slate-100 hover:bg-slate-700"
        onClick={() => void stepOver()}
        disabled={!isPaused}
        title="单步跳过 (F8)"
      >
        <StepForward className="w-4 h-4 mr-2" />
        单步
      </Button>

      <Button
        size="sm"
        variant="outline"
        className="bg-slate-800 border-slate-700 text-slate-100 hover:bg-slate-700"
        onClick={() => void stepInto()}
        disabled={!isPaused}
        title="单步进入 (F9)"
      >
        <CornerDownLeft className="w-4 h-4 mr-2" />
        进入
      </Button>

      <div className="mx-2 h-6 w-px bg-slate-700" />

      {/* 状态显示 */}
      <div className="flex items-center gap-3 text-xs">
        <span
          className={[
            'px-2 py-1 rounded-full border',
            executionState === 'running'
              ? 'border-green-500/40 bg-green-500/10 text-green-300'
              : executionState === 'paused'
                ? 'border-yellow-500/40 bg-yellow-500/10 text-yellow-300'
                : executionState === 'error'
                  ? 'border-red-500/40 bg-red-500/10 text-red-300'
                  : 'border-slate-600/40 bg-slate-700/20 text-slate-300',
          ].join(' ')}
        >
          {executionState === 'running' ? '运行中' : executionState === 'paused' ? '已暂停' : executionState === 'error' ? '错误' : '就绪'}
        </span>
        <span className="font-mono text-slate-300">
          FPS: <span className={fps < 30 ? 'text-orange-300' : 'text-green-300'}>{fps}</span>
        </span>
      </div>
    </div>
  );
}


import type { StateCreator } from 'zustand';
import type { ExecutionState } from '@/types';

export interface ExecutionSlice {
  // 执行状态
  executionState: ExecutionState;
  currentBlockId: string | null;
  isStopping: boolean;
  executionSpeed: 'slow' | 'normal' | 'fast';
  executionSpeedMultiplier: number;
  /** 运行中「询问并等待」覆盖层（由 ExecutionEngineV2 打开，用户提交后关闭） */
  runtimeAsk: { question: string } | null;

  // 执行操作方法
  startExecution: () => void;
  stopExecution: () => void;
  pauseExecution: () => void;
  resumeExecution: () => void;
  setExecutionError: () => void;
  setCurrentBlockId: (blockId: string | null) => void;
  setExecutionSpeed: (speed: 'slow' | 'normal' | 'fast') => void;
  setExecutionSpeedMultiplier: (multiplier: number) => void;
  resetExecution: () => void;
  setRuntimeAsk: (payload: { question: string } | null) => void;
}

export const createExecutionSlice: StateCreator<ExecutionSlice> = (set) => ({
  executionState: 'idle',
  currentBlockId: null,
  isStopping: false,
  executionSpeed: 'normal',
  executionSpeedMultiplier: 1,
  runtimeAsk: null,

  startExecution: () =>
    set({
      executionState: 'running',
      currentBlockId: null,
      isStopping: false,
    }),
    
  stopExecution: () =>
    set({
      executionState: 'idle',
      currentBlockId: null,
      isStopping: true,
      runtimeAsk: null,
    }),
    
  pauseExecution: () =>
    set({
      executionState: 'paused',
    }),
    
  resumeExecution: () =>
    set({
      executionState: 'running',
    }),
    
  setExecutionError: () =>
    set({
      executionState: 'error',
    }),
    
  setCurrentBlockId: (blockId) =>
    set({
      currentBlockId: blockId,
    }),
    
  setExecutionSpeed: (speed) =>
    set({
      executionSpeed: speed,
    }),

  setExecutionSpeedMultiplier: (multiplier) =>
    set({
      executionSpeedMultiplier: Math.min(5, Math.max(0.1, multiplier)),
    }),
    
  resetExecution: () =>
    set({
      executionState: 'idle',
      currentBlockId: null,
      isStopping: false,
      runtimeAsk: null,
    }),

  setRuntimeAsk: (payload) => set({ runtimeAsk: payload }),
});

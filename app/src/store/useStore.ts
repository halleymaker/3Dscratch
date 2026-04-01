import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { createPlayerSlice, type PlayerSlice } from './slices/playerSlice';
import { createExecutionSlice, type ExecutionSlice } from './slices/executionSlice';
import { createProjectSlice, type ProjectSlice } from './slices/projectSlice';
import { createAISlice, type AISlice, type AIActions } from './slices/aiSlice';
import { createParticlesSlice, type ParticlesSlice } from './slices/particlesSlice';
import { createEditorSlice, type EditorSlice } from './slices/editorSlice';
import { createTasksSlice, type TasksSlice } from './slices/tasksSlice';

// 组合所有切片
export const useStore = create<PlayerSlice & ExecutionSlice & ProjectSlice & EditorSlice & TasksSlice & ParticlesSlice & AISlice & AIActions>()(
  devtools(
    (...args) => ({
      ...createPlayerSlice(...args),
      ...createExecutionSlice(...args),
      ...createProjectSlice(...args),
      ...createEditorSlice(...args),
      ...createTasksSlice(...args),
      ...createParticlesSlice(...args),
      ...createAISlice(...args),
    }),
    {
      name: 'Edu3DStore',
    }
  )
);

// 便捷钩子 - Player
export const usePlayer = () => useStore((state) => state.player);
export const usePlayerActions = () => ({
  setPlayerPosition: useStore((state) => state.setPlayerPosition),
  setPlayerRotation: useStore((state) => state.setPlayerRotation),
  setPlayerColor: useStore((state) => state.setPlayerColor),
  setPlayerVisible: useStore((state) => state.setPlayerVisible),
  setPlayerName: useStore((state) => state.setPlayerName),
  setPlayerRenderOrder: useStore((state) => state.setPlayerRenderOrder),
  resetPlayer: useStore((state) => state.resetPlayer),
  setIsMoving: useStore((state) => state.setIsMoving),
  setIsJumping: useStore((state) => state.setIsJumping),
});

// 便捷钩子 - Execution
export const useExecution = () => ({
  executionState: useStore((state) => state.executionState),
  currentBlockId: useStore((state) => state.currentBlockId),
  executionSpeed: useStore((state) => state.executionSpeed),
  executionSpeedMultiplier: useStore((state) => state.executionSpeedMultiplier),
});

export const useExecutionActions = () => ({
  startExecution: useStore((state) => state.startExecution),
  stopExecution: useStore((state) => state.stopExecution),
  pauseExecution: useStore((state) => state.pauseExecution),
  resumeExecution: useStore((state) => state.resumeExecution),
  setExecutionError: useStore((state) => state.setExecutionError),
  setCurrentBlockId: useStore((state) => state.setCurrentBlockId),
  setExecutionSpeed: useStore((state) => state.setExecutionSpeed),
  setExecutionSpeedMultiplier: useStore((state) => state.setExecutionSpeedMultiplier),
  resetExecution: useStore((state) => state.resetExecution),
});

// 便捷钩子 - Project
export const useProject = () => ({
  project: useStore((state) => state.project),
  isDirty: useStore((state) => state.isDirty),
});

export const useProjectActions = () => ({
  setProjectName: useStore((state) => state.setProjectName),
  setSceneConfig: useStore((state) => state.setSceneConfig),
  setBlocksXml: useStore((state) => state.setBlocksXml),
  addProjectSprite: useStore((state) => state.addProjectSprite),
  upsertProjectSprite: useStore((state) => state.upsertProjectSprite),
  setProjectSprites: useStore((state) => state.setProjectSprites),
  updateProjectSpriteById: useStore((state) => state.updateProjectSpriteById),
  updateProjectSpritesById: useStore((state) => state.updateProjectSpritesById),
  renameProjectSpriteById: useStore((state) => state.renameProjectSpriteById),
  removeProjectSpriteById: useStore((state) => state.removeProjectSpriteById),
  markAsDirty: useStore((state) => state.markAsDirty),
  markAsSaved: useStore((state) => state.markAsSaved),
  resetProject: useStore((state) => state.resetProject),
});

// 便捷钩子 - Particles
export const useParticles = () => useStore((state) => state.particles);
export const useParticlesActions = () => ({
  addParticles: useStore((state) => state.addParticles),
  clearParticles: useStore((state) => state.clearParticles),
  pruneParticles: useStore((state) => state.pruneParticles),
});

// 便捷钩子 - AI
export const useAI = () => ({
  chat: useStore((state) => state.chat),
  codeGeneration: useStore((state) => state.codeGeneration),
  errorDiagnosis: useStore((state) => state.errorDiagnosis),
  learning: useStore((state) => state.learning),
  models: useStore((state) => state.models),
  studentContext: useStore((state) => state.studentContext),
});

export const useAIActions = () => ({
  // 聊天
  addChatMessage: useStore((state) => state.addChatMessage),
  setChatLoading: useStore((state) => state.setChatLoading),
  toggleChat: useStore((state) => state.toggleChat),
  openChat: useStore((state) => state.openChat),
  closeChat: useStore((state) => state.closeChat),
  clearChat: useStore((state) => state.clearChat),
  // 代码生成
  setGeneratedBlocks: useStore((state) => state.setGeneratedBlocks),
  setGenerating: useStore((state) => state.setGenerating),
  setLastDescription: useStore((state) => state.setLastDescription),
  clearGeneratedBlocks: useStore((state) => state.clearGeneratedBlocks),
  // 错误诊断
  setCurrentDiagnosis: useStore((state) => state.setCurrentDiagnosis),
  setDiagnosing: useStore((state) => state.setDiagnosing),
  clearDiagnosis: useStore((state) => state.clearDiagnosis),
  // 学习分析
  setAnalytics: useStore((state) => state.setAnalytics),
  setRecommendations: useStore((state) => state.setRecommendations),
  setLearningLoading: useStore((state) => state.setLearningLoading),
  // 模型
  setModelStatus: useStore((state) => state.setModelStatus),
  setCheckingModel: useStore((state) => state.setCheckingModel),
  // 学生上下文
  setStudentContext: useStore((state) => state.setStudentContext),
  updateStudentContext: useStore((state) => state.updateStudentContext),
});

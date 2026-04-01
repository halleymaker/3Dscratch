/**
 * AI状态管理 Slice
 * Phase 2: AI集成与智能辅助
 */
import type { StateCreator } from 'zustand';
import type {
  ChatMessage,
  BlockDefinition,
  ErrorDiagnosis,
  LearningAnalytics,
  LearningRecommendation,
  StudentContext,
  ModelStatus,
} from '@/services/ai/types';

// AI状态接口
export interface AISlice {
  // AI聊天状态
  chat: {
    messages: ChatMessage[];
    isLoading: boolean;
    isOpen: boolean;
  };
  
  // 代码生成状态
  codeGeneration: {
    generatedBlocks: BlockDefinition[] | null;
    isGenerating: boolean;
    lastDescription: string;
  };
  
  // 错误诊断状态
  errorDiagnosis: {
    currentDiagnosis: ErrorDiagnosis | null;
    isDiagnosing: boolean;
  };
  
  // 学习分析状态
  learning: {
    analytics: LearningAnalytics | null;
    recommendations: LearningRecommendation | null;
    isLoading: boolean;
  };
  
  // 模型状态
  models: {
    status: ModelStatus | null;
    isChecking: boolean;
  };
  
  // 学生上下文
  studentContext: StudentContext;
}

// AI操作接口
export interface AIActions {
  // 聊天操作
  addChatMessage: (message: ChatMessage) => void;
  setChatLoading: (isLoading: boolean) => void;
  toggleChat: () => void;
  openChat: () => void;
  closeChat: () => void;
  clearChat: () => void;
  
  // 代码生成操作
  setGeneratedBlocks: (blocks: BlockDefinition[] | null) => void;
  setGenerating: (isGenerating: boolean) => void;
  setLastDescription: (description: string) => void;
  clearGeneratedBlocks: () => void;
  
  // 错误诊断操作
  setCurrentDiagnosis: (diagnosis: ErrorDiagnosis | null) => void;
  setDiagnosing: (isDiagnosing: boolean) => void;
  clearDiagnosis: () => void;
  
  // 学习分析操作
  setAnalytics: (analytics: LearningAnalytics | null) => void;
  setRecommendations: (recommendations: LearningRecommendation | null) => void;
  setLearningLoading: (isLoading: boolean) => void;
  
  // 模型操作
  setModelStatus: (status: ModelStatus | null) => void;
  setCheckingModel: (isChecking: boolean) => void;
  
  // 学生上下文操作
  setStudentContext: (context: Partial<StudentContext>) => void;
  updateStudentContext: (context: Partial<StudentContext>) => void;
}

// 初始状态
const initialAIState: AISlice = {
  chat: {
    messages: [],
    isLoading: false,
    isOpen: false,
  },
  codeGeneration: {
    generatedBlocks: null,
    isGenerating: false,
    lastDescription: '',
  },
  errorDiagnosis: {
    currentDiagnosis: null,
    isDiagnosing: false,
  },
  learning: {
    analytics: null,
    recommendations: null,
    isLoading: false,
  },
  models: {
    status: null,
    isChecking: false,
  },
  studentContext: {
    age: 10,
    level: 'beginner',
    concepts: [],
    name: '',
  },
};

// AI Slice创建函数
export const createAISlice: StateCreator<
  AISlice & AIActions,
  [],
  [],
  AISlice & AIActions
> = (set) => ({
  ...initialAIState,
  
  // 聊天操作
  addChatMessage: (message) =>
    set((state) => ({
      chat: {
        ...state.chat,
        messages: [...state.chat.messages, message],
      },
    })),
  
  setChatLoading: (isLoading) =>
    set((state) => ({
      chat: { ...state.chat, isLoading },
    })),
  
  toggleChat: () =>
    set((state) => ({
      chat: { ...state.chat, isOpen: !state.chat.isOpen },
    })),
  
  openChat: () =>
    set((state) => ({
      chat: { ...state.chat, isOpen: true },
    })),
  
  closeChat: () =>
    set((state) => ({
      chat: { ...state.chat, isOpen: false },
    })),
  
  clearChat: () =>
    set((state) => ({
      chat: { ...state.chat, messages: [] },
    })),
  
  // 代码生成操作
  setGeneratedBlocks: (blocks) =>
    set((state) => ({
      codeGeneration: { ...state.codeGeneration, generatedBlocks: blocks },
    })),
  
  setGenerating: (isGenerating) =>
    set((state) => ({
      codeGeneration: { ...state.codeGeneration, isGenerating },
    })),
  
  setLastDescription: (description) =>
    set((state) => ({
      codeGeneration: { ...state.codeGeneration, lastDescription: description },
    })),
  
  clearGeneratedBlocks: () =>
    set((state) => ({
      codeGeneration: { ...state.codeGeneration, generatedBlocks: null },
    })),
  
  // 错误诊断操作
  setCurrentDiagnosis: (diagnosis) =>
    set((state) => ({
      errorDiagnosis: { ...state.errorDiagnosis, currentDiagnosis: diagnosis },
    })),
  
  setDiagnosing: (isDiagnosing) =>
    set((state) => ({
      errorDiagnosis: { ...state.errorDiagnosis, isDiagnosing },
    })),
  
  clearDiagnosis: () =>
    set((state) => ({
      errorDiagnosis: { ...state.errorDiagnosis, currentDiagnosis: null },
    })),
  
  // 学习分析操作
  setAnalytics: (analytics) =>
    set((state) => ({
      learning: { ...state.learning, analytics },
    })),
  
  setRecommendations: (recommendations) =>
    set((state) => ({
      learning: { ...state.learning, recommendations },
    })),
  
  setLearningLoading: (isLoading) =>
    set((state) => ({
      learning: { ...state.learning, isLoading },
    })),
  
  // 模型操作
  setModelStatus: (status) =>
    set((state) => ({
      models: { ...state.models, status },
    })),
  
  setCheckingModel: (isChecking) =>
    set((state) => ({
      models: { ...state.models, isChecking },
    })),
  
  // 学生上下文操作
  setStudentContext: (context) =>
    set(() => ({
      studentContext: { ...initialAIState.studentContext, ...context },
    })),
  
  updateStudentContext: (context) =>
    set((state) => ({
      studentContext: { ...state.studentContext, ...context },
    })),
});

// 便捷钩子
export const selectChatMessages = (state: AISlice) => state.chat.messages;
export const selectChatLoading = (state: AISlice) => state.chat.isLoading;
export const selectChatOpen = (state: AISlice) => state.chat.isOpen;
export const selectGeneratedBlocks = (state: AISlice) =>
  state.codeGeneration.generatedBlocks;
export const selectIsGenerating = (state: AISlice) =>
  state.codeGeneration.isGenerating;
export const selectCurrentDiagnosis = (state: AISlice) =>
  state.errorDiagnosis.currentDiagnosis;
export const selectLearningAnalytics = (state: AISlice) =>
  state.learning.analytics;
export const selectLearningRecommendations = (state: AISlice) =>
  state.learning.recommendations;
export const selectModelStatus = (state: AISlice) => state.models.status;
export const selectStudentContext = (state: AISlice) => state.studentContext;

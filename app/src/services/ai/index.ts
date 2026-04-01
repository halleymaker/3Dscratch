/**
 * AI服务统一导出
 * Phase 2: AI集成与智能辅助
 */

export { aiService as default, aiService } from './aiService';
export type {
  AIResponse,
  BlockDefinition,
  CodeGenerationRequest,
  CodeGenerationResult,
  ErrorDiagnosisRequest,
  ErrorDiagnosis,
  ErrorSuggestion,
  AIChatRequest,
  ChatMessage,
  CodeCompletionRequest,
  CompletionSuggestion,
  LearningProgressRequest,
  LearningAnalytics,
  LearningRecommendation,
  ProjectRecommendation,
  PracticeRecommendation,
  ModelInfo,
  ModelStatus,
  StudentContext,
  AIServiceConfig,
} from './types';

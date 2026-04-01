/**
 * AI服务类型定义
 * Phase 2: AI集成与智能辅助
 */

// AI响应类型
export interface AIResponse<T = unknown> {
  success: boolean;
  data: T;
  message: string;
  confidence: number;
  processing_time?: number;
}

// 积木定义
export interface BlockDefinition {
  type: string;
  params?: Record<string, number | string>;
  next?: string;
  inputs?: Record<string, BlockDefinition[]>;
}

// 代码生成请求
export interface CodeGenerationRequest {
  description: string;
  context?: StudentContext;
}

// 学生上下文
export interface StudentContext {
  age?: number;
  level?: 'beginner' | 'intermediate' | 'advanced';
  concepts?: string[];
  name?: string;
}

// 错误诊断请求
export interface ErrorDiagnosisRequest {
  code_blocks: BlockDefinition[];
  execution_result: {
    success: boolean;
    error?: string;
    error_type?: string;
  };
}

// 错误诊断结果
export interface ErrorDiagnosis {
  error_type: '语法错误' | '逻辑错误' | '语义错误' | '性能问题' | '无错误';
  description: string;
  location: string;
  severity: 'error' | 'warning' | 'info';
  suggestions: ErrorSuggestion[];
  explanation: string;
}

// 错误修复建议
export interface ErrorSuggestion {
  action: string;
  code_change?: BlockDefinition;
  confidence?: number;
}

// AI聊天请求
export interface AIChatRequest {
  message: string;
  context?: StudentContext;
}

// AI对话历史
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  metadata?: {
    blocks_generated?: BlockDefinition[];
    confidence?: number;
  };
}

// 代码补全请求
export interface CodeCompletionRequest {
  current_blocks: BlockDefinition[];
  cursor_position?: 'end' | number;
  student_context?: StudentContext;
}

// 代码补全建议
export interface CompletionSuggestion {
  type: string;
  reason: string;
  confidence?: number;
  preview?: string;
}

// 学习进度记录
export interface LearningProgressRequest {
  student_id: string;
  session_data: {
    project_name: string;
    blocks_used: string[];
    duration: number;
    completed: boolean;
    errors?: string[];
  };
}

// 学习分析数据
export interface LearningAnalytics {
  basics: number;
  logic: number;
  creativity: number;
  efficiency: number;
  total_sessions: number;
  projects_completed: number;
  concepts_mastered: string[];
}

// 学习推荐
export interface LearningRecommendation {
  next_projects: ProjectRecommendation[];
  practice_recommendations: PracticeRecommendation[];
  weak_areas: string[];
  strength_areas: string[];
}

// 项目推荐
export interface ProjectRecommendation {
  name: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  concepts: string[];
  reason: string;
}

// 练习推荐
export interface PracticeRecommendation {
  type: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
}

// 模型信息
export interface ModelInfo {
  name: string;
  size: number;
  modified_at: string;
  digest: string;
}

// 模型状态
export interface ModelStatus {
  ready: boolean;
  default_model: string;
  available_models: string[];
}

// AI服务配置
export interface AIServiceConfig {
  baseURL: string;
  timeout: number;
  defaultModel: string;
}

// 代码生成结果
export interface CodeGenerationResult {
  blocks: BlockDefinition[];
  explanation?: string;
  alternative_solutions?: BlockDefinition[][];
}

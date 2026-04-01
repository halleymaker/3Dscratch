/**
 * AI服务层
 * 封装与后端AI服务的所有交互
 */
import type {
  AIResponse,
  BlockDefinition,
  CodeGenerationRequest,
  CodeGenerationResult,
  ErrorDiagnosisRequest,
  ErrorDiagnosis,
  AIChatRequest,
  ChatMessage,
  CodeCompletionRequest,
  CompletionSuggestion,
  LearningProgressRequest,
  LearningAnalytics,
  LearningRecommendation,
  ModelInfo,
  ModelStatus,
  StudentContext,
} from './types';

// API基础配置
const API_BASE_URL = import.meta.env.VITE_AI_API_URL || 'http://localhost:5000/api';
const DEFAULT_TIMEOUT = 30000; // 30秒

/**
 * 通用请求封装
 */
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<AIResponse<T>> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const config: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  };

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT);
    
    config.signal = controller.signal;
    
    const response = await fetch(url, config);
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    return data as AIResponse<T>;
    
  } catch (error) {
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        return {
          success: false,
          data: null as T,
          message: '请求超时，请稍后重试',
          confidence: 0,
        };
      }
      return {
        success: false,
        data: null as T,
        message: error.message,
        confidence: 0,
      };
    }
    throw error;
  }
}

/**
 * AI代码生成服务
 */
export const codeGenerationService = {
  /**
   * 自然语言转积木代码
   */
  async generateCode(
    description: string,
    context?: StudentContext
  ): Promise<AIResponse<CodeGenerationResult>> {
    const request: CodeGenerationRequest = { description, context };
    
    const response = await apiRequest<BlockDefinition[]>('/ai/generate', {
      method: 'POST',
      body: JSON.stringify(request),
    });
    
    if (response.success && Array.isArray(response.data)) {
      return {
        ...response,
        data: {
          blocks: response.data,
        },
      };
    }
    
    return {
      success: false,
      data: { blocks: [] },
      message: response.message || '代码生成失败',
      confidence: 0,
    };
  },

  /**
   * 代码智能补全
   */
  async getCompletions(
    currentBlocks: BlockDefinition[],
    cursorPosition?: number
  ): Promise<AIResponse<CompletionSuggestion[]>> {
    const request: CodeCompletionRequest = {
      current_blocks: currentBlocks,
      cursor_position: cursorPosition ?? 'end',
    };
    
    return apiRequest('/ai/complete', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },
};

/**
 * AI错误诊断服务
 */
export const errorDiagnosisService = {
  /**
   * 诊断代码错误
   */
  async diagnoseErrors(
    codeBlocks: BlockDefinition[],
    executionResult: { success: boolean; error?: string }
  ): Promise<AIResponse<ErrorDiagnosis>> {
    const request: ErrorDiagnosisRequest = {
      code_blocks: codeBlocks,
      execution_result: executionResult,
    };
    
    return apiRequest('/ai/diagnose', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },
};

/**
 * AI对话服务
 */
export const chatService = {
  /**
   * 发送消息给AI助手
   */
  async sendMessage(
    message: string,
    context?: StudentContext
  ): Promise<AIResponse<string>> {
    const request: AIChatRequest = { message, context };
    
    return apiRequest('/ai/chat', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  /**
   * 生成对话ID
   */
  generateMessageId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  },

  /**
   * 创建用户消息
   */
  createUserMessage(content: string): ChatMessage {
    return {
      id: this.generateMessageId(),
      role: 'user',
      content,
      timestamp: Date.now(),
    };
  },

  /**
   * 创建AI消息
   */
  createAssistantMessage(
    content: string,
    metadata?: ChatMessage['metadata']
  ): ChatMessage {
    return {
      id: this.generateMessageId(),
      role: 'assistant',
      content,
      timestamp: Date.now(),
      metadata,
    };
  },
};

/**
 * 学习分析服务
 */
export const learningService = {
  /**
   * 记录学习进度
   */
  async trackProgress(
    studentId: string,
    sessionData: LearningProgressRequest['session_data']
  ): Promise<AIResponse<{ projects_completed: number; concepts_mastered: string[] }>> {
    const request: LearningProgressRequest = {
      student_id: studentId,
      session_data: sessionData,
    };
    
    return apiRequest('/learning/progress', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  /**
   * 获取学习分析
   */
  async getAnalytics(studentId: string): Promise<AIResponse<LearningAnalytics>> {
    return apiRequest(`/learning/analytics?student_id=${encodeURIComponent(studentId)}`, {
      method: 'GET',
    });
  },

  /**
   * 获取学习推荐
   */
  async getRecommendations(
    studentId: string
  ): Promise<AIResponse<LearningRecommendation>> {
    return apiRequest(`/learning/recommendations?student_id=${encodeURIComponent(studentId)}`, {
      method: 'GET',
    });
  },

  /**
   * 获取学生档案
   */
  async getProfile(studentId: string): Promise<AIResponse<Record<string, unknown>>> {
    return apiRequest(`/learning/profile?student_id=${encodeURIComponent(studentId)}`, {
      method: 'GET',
    });
  },
};

/**
 * 模型管理服务
 */
export const modelService = {
  /**
   * 获取模型列表
   */
  async listModels(): Promise<AIResponse<ModelInfo[]>> {
    return apiRequest('/models/list', {
      method: 'GET',
    });
  },

  /**
   * 获取模型状态
   */
  async getStatus(): Promise<AIResponse<ModelStatus>> {
    return apiRequest('/models/status', {
      method: 'GET',
    });
  },

  /**
   * 检查Ollama是否就绪
   */
  async isReady(): Promise<boolean> {
    try {
      const response = await this.getStatus();
      return response.success && response.data?.ready;
    } catch {
      return false;
    }
  },

  /**
   * 拉取新模型
   */
  async pullModel(modelName: string): Promise<AIResponse<void>> {
    return apiRequest('/models/pull', {
      method: 'POST',
      body: JSON.stringify({ model_name: modelName }),
    });
  },

  /**
   * 获取模型配置
   */
  async getConfig(): Promise<AIResponse<Record<string, string>>> {
    return apiRequest('/models/config', {
      method: 'GET',
    });
  },

  /**
   * 更新模型配置
   */
  async updateConfig(config: Record<string, string>): Promise<AIResponse<Record<string, string>>> {
    return apiRequest('/models/config', {
      method: 'POST',
      body: JSON.stringify(config),
    });
  },
};

/**
 * 统一导出AI服务
 */
export const aiService = {
  code: codeGenerationService,
  error: errorDiagnosisService,
  chat: chatService,
  learning: learningService,
  model: modelService,
};

export default aiService;

/**
 * 错误诊断面板组件
 * 显示代码错误分析和修复建议
 */
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  X,
  CheckCircle,
  Info,
  Lightbulb,
  Wrench,
  ChevronDown,
  ChevronUp,
  Bug,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { useAI, useAIActions } from '@/store/useStore';
import { cn } from '@/lib/utils';
import type { ErrorSuggestion } from '@/services/ai/types';

// 严重度配置
const SEVERITY_CONFIG = {
  error: {
    icon: Bug,
    color: 'text-red-400',
    bgColor: 'bg-red-500/10',
    borderColor: 'border-red-500/30',
    label: '错误',
  },
  warning: {
    icon: AlertTriangle,
    color: 'text-yellow-400',
    bgColor: 'bg-yellow-500/10',
    borderColor: 'border-yellow-500/30',
    label: '警告',
  },
  info: {
    icon: Info,
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/30',
    label: '提示',
  },
};

// 错误类型图标
const ERROR_TYPE_ICONS: Record<string, string> = {
  '语法错误': '📝',
  '逻辑错误': '🧠',
  '语义错误': '💭',
  '性能问题': '⚡',
  '无错误': '✅',
};

interface ErrorDiagnosisPanelProps {
  onApplyFix?: (suggestion: ErrorSuggestion) => void;
  onIgnore?: () => void;
}

export const ErrorDiagnosisPanel: React.FC<ErrorDiagnosisPanelProps> = ({
  onApplyFix,
  onIgnore,
}) => {
  const { errorDiagnosis } = useAI();
  const { currentDiagnosis, isDiagnosing } = errorDiagnosis;
  const { clearDiagnosis } = useAIActions();

  const [expandedSuggestion, setExpandedSuggestion] = React.useState<number | null>(null);

  if (!currentDiagnosis && !isDiagnosing) {
    return null;
  }

  // 加载状态
  if (isDiagnosing) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50"
      >
        <div className="bg-slate-800 rounded-xl border border-slate-700 shadow-2xl p-6 flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-purple-400 animate-pulse" />
          </div>
          <div>
            <p className="text-slate-200 font-medium">AI正在分析代码...</p>
            <p className="text-sm text-slate-500">请稍候，正在检测潜在问题</p>
          </div>
        </div>
      </motion.div>
    );
  }

  if (!currentDiagnosis) return null;

  const severity = currentDiagnosis.severity;
  const config = SEVERITY_CONFIG[severity];
  const SeverityIcon = config.icon;

  // 处理应用修复
  const handleApplyFix = (suggestion: ErrorSuggestion, index: number) => {
    if (onApplyFix) {
      onApplyFix(suggestion);
    }
    setExpandedSuggestion(index);
  };

  // 处理忽略
  const handleIgnore = () => {
    if (onIgnore) {
      onIgnore();
    }
    clearDiagnosis();
  };

  // 渲染修复建议
  const renderSuggestion = (suggestion: ErrorSuggestion, index: number) => {
    const isExpanded = expandedSuggestion === index;

    return (
      <Collapsible
        key={index}
        open={isExpanded}
        onOpenChange={() => setExpandedSuggestion(isExpanded ? null : index)}
      >
        <div
          className={cn(
            'rounded-lg border transition-all',
            isExpanded
              ? 'bg-slate-700/50 border-slate-600'
              : 'bg-slate-800 border-slate-700 hover:border-slate-600'
          )}
        >
          <CollapsibleTrigger asChild>
            <button className="w-full p-3 flex items-center gap-3 text-left">
              <div className="w-8 h-8 rounded-lg bg-green-500/20 flex items-center justify-center flex-shrink-0">
                <Wrench className="w-4 h-4 text-green-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-200">
                  方案 {index + 1}: {suggestion.action}
                </p>
              </div>
              {isExpanded ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>
          </CollapsibleTrigger>

          <CollapsibleContent>
            <div className="px-3 pb-3">
              {suggestion.code_change && (
                <div className="mb-3 p-2 bg-slate-900 rounded text-sm font-mono text-slate-300">
                  <pre>{JSON.stringify(suggestion.code_change, null, 2)}</pre>
                </div>
              )}
              <Button
                onClick={() => handleApplyFix(suggestion, index)}
                size="sm"
                className="w-full bg-green-600 hover:bg-green-700"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                应用此修复
              </Button>
            </div>
          </CollapsibleContent>
        </div>
      </Collapsible>
    );
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 50, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 50, scale: 0.95 }}
        className="fixed left-4 top-20 w-96 bg-slate-800 rounded-xl border border-slate-700 shadow-2xl z-40 max-h-[80vh] flex flex-col"
      >
        {/* 头部 */}
        <div
          className={cn(
            'flex items-center justify-between p-4 border-b rounded-t-xl',
            config.bgColor,
            config.borderColor
          )}
        >
          <div className="flex items-center gap-3">
            <SeverityIcon className={cn('w-6 h-6', config.color)} />
            <div>
              <h3 className={cn('font-semibold', config.color)}>
                {config.label} - {currentDiagnosis.error_type}
              </h3>
              <p className="text-xs text-slate-400">
                位置: {currentDiagnosis.location}
              </p>
            </div>
          </div>
          <button
            onClick={clearDiagnosis}
            className="p-1 hover:bg-slate-700/50 rounded"
          >
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        {/* 内容区域 */}
        <ScrollArea className="flex-1 p-4">
          {/* 错误描述 */}
          <div className="mb-4">
            <h4 className="text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
              <span>{ERROR_TYPE_ICONS[currentDiagnosis.error_type] || '⚠️'}</span>
              问题描述
            </h4>
            <p className="text-sm text-slate-400 bg-slate-900/50 p-3 rounded-lg">
              {currentDiagnosis.description}
            </p>
          </div>

          {/* 修复建议 */}
          {currentDiagnosis.suggestions.length > 0 && (
            <div className="mb-4">
              <h4 className="text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-yellow-400" />
                修复建议
              </h4>
              <div className="space-y-2">
                {currentDiagnosis.suggestions.map((suggestion, index) =>
                  renderSuggestion(suggestion, index)
                )}
              </div>
            </div>
          )}

          {/* 解释说明 */}
          {currentDiagnosis.explanation && (
            <div className="mb-4">
              <h4 className="text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                <Info className="w-4 h-4 text-blue-400" />
                为什么会这样？
              </h4>
              <p className="text-sm text-slate-400 bg-blue-500/5 border border-blue-500/20 p-3 rounded-lg">
                {currentDiagnosis.explanation}
              </p>
            </div>
          )}
        </ScrollArea>

        {/* 底部操作 */}
        <div className="p-4 border-t border-slate-700 flex gap-2">
          <Button
            onClick={handleIgnore}
            variant="outline"
            className="flex-1 border-slate-600"
          >
            忽略此{config.label}
          </Button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default ErrorDiagnosisPanel;

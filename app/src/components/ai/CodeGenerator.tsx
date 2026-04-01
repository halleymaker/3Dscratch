/**
 * 智能代码生成器组件
 * 显示AI生成的积木代码预览，支持编辑和应用
 */
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Check,
  RotateCcw,
  Play,
  Wand2,
  ChevronRight,
  Edit3,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAI, useAIActions } from '@/store/useStore';
import { aiService } from '@/services/ai/aiService';
import type { BlockDefinition } from '@/services/ai/types';
import { cn } from '@/lib/utils';

// 积木图标映射
const BLOCK_ICONS: Record<string, string> = {
  motion_move_forward: '🚶',
  motion_move_backward: '↩️',
  motion_turn_left: '↪️',
  motion_turn_right: '↩️',
  motion_jump: '⬆️',
  looks_show: '👁️',
  looks_hide: '🙈',
  looks_say: '💬',
  looks_set_color: '🎨',
  control_repeat: '🔁',
  control_wait: '⏱️',
  event_when_flag_clicked: '🚩',
};

// 积木颜色映射
const BLOCK_COLORS: Record<string, string> = {
  motion: 'bg-blue-500',
  looks: 'bg-purple-500',
  control: 'bg-yellow-500',
  event: 'bg-amber-600',
};

// 积木名称映射
const BLOCK_NAMES: Record<string, string> = {
  motion_move_forward: '前进',
  motion_move_backward: '后退',
  motion_turn_left: '左转',
  motion_turn_right: '右转',
  motion_jump: '跳跃',
  looks_show: '显示',
  looks_hide: '隐藏',
  looks_say: '说话',
  looks_set_color: '换颜色',
  control_repeat: '重复',
  control_wait: '等待',
  event_when_flag_clicked: '点击绿旗',
};

interface CodeGeneratorProps {
  onApply?: (blocks: BlockDefinition[]) => void;
  onPreview?: () => void;
}

export const CodeGenerator: React.FC<CodeGeneratorProps> = ({
  onApply,
  onPreview,
}) => {
  const { codeGeneration, studentContext } = useAI();
  const generatedBlocks = codeGeneration.generatedBlocks;
  const isGenerating = codeGeneration.isGenerating;
  const lastDescription = codeGeneration.lastDescription;
  
  const { clearGeneratedBlocks, setGenerating, setGeneratedBlocks } = useAIActions();

  const [isExpanded, setIsExpanded] = useState(true);
  const [editingBlock, setEditingBlock] = useState<number | null>(null);

  // 渲染单个积木
  const renderBlock = (block: BlockDefinition, index: number) => {
    const blockType = block.type;
    const category = blockType.split('_')[0];
    const icon = BLOCK_ICONS[blockType] || '📦';
    const name = BLOCK_NAMES[blockType] || blockType;
    const colorClass = BLOCK_COLORS[category] || 'bg-slate-500';

    const isEditing = editingBlock === index;

    return (
      <motion.div
        key={index}
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: index * 0.05 }}
        className={cn(
          'relative group rounded-lg overflow-hidden',
          isEditing ? 'ring-2 ring-white' : ''
        )}
      >
        <div className={cn('p-3 text-white', colorClass)}>
          <div className="flex items-center gap-3">
            <span className="text-xl">{icon}</span>
            <span className="font-medium">{name}</span>
            {block.params && Object.entries(block.params).length > 0 && (
              <div className="flex items-center gap-2 ml-auto">
                {Object.entries(block.params).map(([key, value]) => (
                  <span
                    key={key}
                    className="px-2 py-0.5 bg-white/20 rounded text-sm"
                  >
                    {key}: {value}
                  </span>
                ))}
              </div>
            )}
            <button
              onClick={() => setEditingBlock(isEditing ? null : index)}
              className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/20 rounded transition-all"
            >
              <Edit3 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 嵌套积木（如循环内部） */}
        {block.inputs && Object.entries(block.inputs).map(([inputName, nestedBlocks]) => (
          <div key={inputName} className="pl-6 py-2 bg-slate-800/50">
            <div className="text-xs text-slate-400 mb-1">{inputName}</div>
            {nestedBlocks.map((nestedBlock: BlockDefinition, nestedIndex: number) =>
              renderBlock(nestedBlock, index * 100 + nestedIndex)
            )}
          </div>
        ))}
      </motion.div>
    );
  };

  // 应用到工作区
  const handleApply = () => {
    if (generatedBlocks && onApply) {
      onApply(generatedBlocks);
      clearGeneratedBlocks();
    }
  };

  // 预览执行
  const handlePreview = () => {
    if (onPreview) {
      onPreview();
    }
  };

  // 清空生成的代码
  const handleClear = () => {
    clearGeneratedBlocks();
  };

  // 重新生成
  const handleRegenerate = async () => {
    if (!lastDescription) return;
    setGenerating(true);
    try {
      const response = await aiService.code.generateCode(
        lastDescription,
        studentContext
      );
      if (response.success) {
        setGeneratedBlocks(response.data.blocks);
      }
    } finally {
      setGenerating(false);
    }
  };

  if (!generatedBlocks || generatedBlocks.length === 0) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        className="fixed left-4 bottom-20 w-80 bg-slate-800 rounded-xl border border-slate-700 shadow-2xl z-30"
      >
        {/* 头部 */}
        <div className="flex items-center justify-between p-3 border-b border-slate-700">
          <div className="flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-purple-400" />
            <span className="font-medium text-slate-200">AI生成代码</span>
            <span className="text-xs text-slate-500">
              ({generatedBlocks.length} 个积木)
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1 hover:bg-slate-700 rounded"
            >
              <ChevronRight
                className={cn(
                  'w-4 h-4 text-slate-400 transition-transform',
                  isExpanded ? 'rotate-90' : ''
                )}
              />
            </button>
            <button
              onClick={handleClear}
              className="p-1 hover:bg-slate-700 rounded"
            >
              <X className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </div>

        {/* 积木预览 */}
        {isExpanded && (
          <>
            <ScrollArea className="max-h-64 p-3">
              <div className="space-y-2">
                {generatedBlocks.map((block: BlockDefinition, index: number) => renderBlock(block, index))}
              </div>
            </ScrollArea>

            {/* 操作按钮 */}
            <div className="p-3 border-t border-slate-700 flex gap-2">
              <Button
                onClick={handleApply}
                className="flex-1 bg-green-600 hover:bg-green-700"
                size="sm"
              >
                <Check className="w-4 h-4 mr-1" />
                应用到项目
              </Button>
              <Button
                onClick={handlePreview}
                variant="outline"
                size="sm"
                className="border-slate-600"
              >
                <Play className="w-4 h-4 mr-1" />
                预览
              </Button>
              <Button
                onClick={handleRegenerate}
                disabled={isGenerating}
                variant="outline"
                size="sm"
                className="border-slate-600"
              >
                <RotateCcw
                  className={cn('w-4 h-4', isGenerating && 'animate-spin')}
                />
              </Button>
            </div>
          </>
        )}
      </motion.div>
    </AnimatePresence>
  );
};

export default CodeGenerator;

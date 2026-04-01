/**
 * AI聊天面板组件
 * Phase 2: AI集成与智能辅助
 */
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare,
  X,
  Send,
  Sparkles,
  Loader2,
  Bot,
  User,
  Wand2,
  Lightbulb,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useAI, useAIActions } from '@/store/useStore';
import { aiService } from '@/services/ai/aiService';
import type { ChatMessage } from '@/services/ai/types';
import { cn } from '@/lib/utils';

// 快捷示例
const QUICK_EXAMPLES = [
  { icon: '🚶', text: '让方块前进5步然后右转90度' },
  { icon: '🔁', text: '让角色重复跳跃3次' },
  { icon: '🎨', text: '换成红色然后画一个正方形' },
  { icon: '⏱️', text: '等待2秒后说你好' },
];

export const AIChatPanel: React.FC = () => {
  const { chat, studentContext } = useAI();
  const {
    toggleChat,
    closeChat,
    addChatMessage,
    setChatLoading,
    setGeneratedBlocks,
    setGenerating,
  } = useAIActions();

  const [inputValue, setInputValue] = useState('');
  const [showExamples, setShowExamples] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // 自动滚动到底部
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chat.messages]);

  // 发送消息
  const handleSendMessage = async () => {
    if (!inputValue.trim() || chat.isLoading) return;

    const userMessage = aiService.chat.createUserMessage(inputValue.trim());
    addChatMessage(userMessage);
    setInputValue('');
    setShowExamples(false);
    setChatLoading(true);

    try {
      const response = await aiService.chat.sendMessage(
        userMessage.content,
        studentContext
      );

      if (response.success) {
        const assistantMessage = aiService.chat.createAssistantMessage(
          response.data,
          { confidence: response.confidence }
        );
        addChatMessage(assistantMessage);
      } else {
        const errorMessage = aiService.chat.createAssistantMessage(
          `抱歉，我遇到了问题：${response.message}`
        );
        addChatMessage(errorMessage);
      }
    } catch (error) {
      const errorMessage = aiService.chat.createAssistantMessage(
        '抱歉，服务暂时不可用，请稍后重试。'
      );
      addChatMessage(errorMessage);
    } finally {
      setChatLoading(false);
    }
  };

  // 生成代码
  const handleGenerateCode = async (description: string) => {
    if (chat.isLoading) return;

    const userMessage = aiService.chat.createUserMessage(description);
    addChatMessage(userMessage);
    setInputValue('');
    setShowExamples(false);
    setChatLoading(true);
    setGenerating(true);

    try {
      const response = await aiService.code.generateCode(
        description,
        studentContext
      );

      if (response.success && response.data.blocks.length > 0) {
        setGeneratedBlocks(response.data.blocks);
        
        const assistantMessage = aiService.chat.createAssistantMessage(
          `✨ 已为您生成代码！积木已显示在预览区，您可以查看并应用到项目中。`,
          { blocks_generated: response.data.blocks, confidence: response.confidence }
        );
        addChatMessage(assistantMessage);
      } else {
        const errorMessage = aiService.chat.createAssistantMessage(
          `抱歉，代码生成失败：${response.message}`
        );
        addChatMessage(errorMessage);
      }
    } catch (error) {
      const errorMessage = aiService.chat.createAssistantMessage(
        '抱歉，代码生成服务暂时不可用，请稍后重试。'
      );
      addChatMessage(errorMessage);
    } finally {
      setChatLoading(false);
      setGenerating(false);
    }
  };

  // 处理示例点击
  const handleExampleClick = (text: string) => {
    handleGenerateCode(text);
  };

  // 处理键盘事件
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // 渲染消息
  const renderMessage = (message: ChatMessage) => {
    const isUser = message.role === 'user';

    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          'flex gap-3 p-3 rounded-lg',
          isUser ? 'bg-blue-500/10 ml-8' : 'bg-slate-700/50 mr-8'
        )}
      >
        <div
          className={cn(
            'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0',
            isUser ? 'bg-blue-500' : 'bg-gradient-to-br from-purple-500 to-pink-500'
          )}
        >
          {isUser ? (
            <User className="w-4 h-4 text-white" />
          ) : (
            <Bot className="w-4 h-4 text-white" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm font-medium text-slate-200">
              {isUser ? '你' : 'AI助手'}
            </span>
            <span className="text-xs text-slate-500">
              {new Date(message.timestamp).toLocaleTimeString('zh-CN', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>
          <p className="text-sm text-slate-300 whitespace-pre-wrap">
            {message.content}
          </p>
          {message.metadata?.blocks_generated && (
            <div className="mt-2 flex items-center gap-2">
              <span className="text-xs text-green-400 flex items-center gap-1">
                <Wand2 className="w-3 h-3" />
                已生成 {message.metadata.blocks_generated.length} 个积木
              </span>
            </div>
          )}
        </div>
      </motion.div>
    );
  };

  return (
    <>
      {/* 悬浮按钮 */}
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={toggleChat}
              className={cn(
                'fixed bottom-20 right-6 z-50 w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-colors',
                chat.isOpen
                  ? 'bg-slate-700 hover:bg-slate-600'
                  : 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600'
              )}
            >
              {chat.isOpen ? (
                <X className="w-6 h-6 text-white" />
              ) : (
                <MessageSquare className="w-6 h-6 text-white" />
              )}
            </motion.button>
          </TooltipTrigger>
          <TooltipContent side="left">
            <p>{chat.isOpen ? '关闭AI助手' : '打开AI助手'}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {/* 聊天面板 */}
      <AnimatePresence>
        {chat.isOpen && (
          <motion.div
            initial={{ opacity: 0, x: 300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 300 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-16 bottom-0 w-96 bg-slate-800 border-l border-slate-700 z-40 flex flex-col shadow-2xl"
          >
            {/* 头部 */}
            <div className="flex items-center justify-between p-4 border-b border-slate-700 bg-slate-800/95 backdrop-blur">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-100">AI编程助手</h3>
                  <p className="text-xs text-slate-400">用自然语言描述，生成积木代码</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={closeChat}
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            {/* 消息区域 */}
            <ScrollArea className="flex-1 p-4" ref={scrollRef}>
              <div className="space-y-4">
                {/* 欢迎消息 */}
                {chat.messages.length === 0 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center py-8"
                  >
                    <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                      <Bot className="w-8 h-8 text-purple-400" />
                    </div>
                    <h4 className="text-lg font-medium text-slate-200 mb-2">
                      我是你的AI编程助手
                    </h4>
                    <p className="text-sm text-slate-400 mb-6">
                      告诉我你想让角色做什么，我会帮你生成积木代码
                    </p>
                  </motion.div>
                )}

                {/* 消息列表 */}
                {chat.messages.map((message) => (
                  <div key={message.id}>{renderMessage(message)}</div>
                ))}

                {/* 加载状态 */}
                {chat.isLoading && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex items-center gap-3 p-3 rounded-lg bg-slate-700/30"
                  >
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                      <Loader2 className="w-4 h-4 text-white animate-spin" />
                    </div>
                    <span className="text-sm text-slate-400">AI正在思考...</span>
                  </motion.div>
                )}
              </div>
            </ScrollArea>

            {/* 快捷示例 */}
            {showExamples && chat.messages.length === 0 && (
              <div className="px-4 pb-2">
                <p className="text-xs text-slate-500 mb-2 flex items-center gap-1">
                  <Lightbulb className="w-3 h-3" />
                  试试这样说：
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {QUICK_EXAMPLES.map((example, index) => (
                    <button
                      key={index}
                      onClick={() => handleExampleClick(example.text)}
                      className="text-left p-2 rounded-lg bg-slate-700/50 hover:bg-slate-700 text-xs text-slate-300 transition-colors"
                    >
                      <span className="mr-1">{example.icon}</span>
                      {example.text}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 输入区域 */}
            <div className="p-4 border-t border-slate-700 bg-slate-800/95 backdrop-blur">
              <div className="flex gap-2">
                <Input
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="描述你想让角色做什么..."
                  className="flex-1 bg-slate-700 border-slate-600 text-slate-200 placeholder:text-slate-500"
                  disabled={chat.isLoading}
                />
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        onClick={handleSendMessage}
                        disabled={!inputValue.trim() || chat.isLoading}
                        size="icon"
                        className="bg-purple-500 hover:bg-purple-600 disabled:bg-slate-700"
                      >
                        <Send className="w-4 h-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>发送消息</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <p className="text-xs text-slate-500 mt-2 text-center">
                按 Enter 发送，生成的代码可预览后应用到项目中
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default AIChatPanel;

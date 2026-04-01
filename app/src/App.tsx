import { useEffect, useState, useCallback } from 'react';

// 全局类型声明
declare global {
  interface Window {
    getBlocklyWorkspace?: () => Blockly.WorkspaceSvg;
  }
}
import { motion, AnimatePresence } from 'framer-motion';
import * as Blockly from 'blockly';
import { Scene3D } from '@/components/scene/Scene3D';
import { BlocklyWorkspace } from '@/components/blocks/BlocklyWorkspace';
import { Header } from '@/components/ui/Header';
import { SpritePanel } from '@/components/ui/SpritePanel';
import { StatusBar } from '@/components/ui/StatusBar';
import { SceneControls } from '@/components/ui/SceneControls';
import { ControlPanel } from '@/components/ui/ControlPanel';
import { RuntimeAskOverlay } from '@/components/ui/RuntimeAskOverlay';
import { AIChatPanel, CodeGenerator, ErrorDiagnosisPanel, LearningDashboard } from '@/components/ai';
import { useStore, useAIActions } from '@/store/useStore';
import { aiService } from '@/services/ai/aiService';
import { Button } from '@/components/ui/button';
import { Sparkles, BookOpen } from 'lucide-react';
import type { BlockDefinition } from '@/services/ai/types';
import './App.css';
import { Toaster } from '@/components/ui/sonner';
import { TaskPanel } from '@/components/ui/TaskPanel';
import { DebugPanel } from '@/components/ui/DebugPanel';
import { EditorShortcuts } from '@/components/ui/EditorShortcuts';

function App() {
  const [showGrid, setShowGrid] = useState(true);
  const [isLoaded, setIsLoaded] = useState(false);
  const [showLearningDashboard, setShowLearningDashboard] = useState(false);
  const [aiAvailable, setAiAvailable] = useState(false);

  const { setGeneratedBlocks, setStudentContext } = useAIActions();

  // 加载保存的项目
  useEffect(() => {
    const loadSavedProject = () => {
      const savedName = localStorage.getItem('edu3d_project_name');
      const savedXml = localStorage.getItem('edu3d_project');
      
      if (savedName) {
        useStore.getState().setProjectName(savedName);
      }
      
      if (savedXml) {
        setTimeout(() => {
          const workspace = window.getBlocklyWorkspace?.();
          if (workspace) {
            try {
              const parser = new DOMParser();
              const xml = parser.parseFromString(savedXml, 'text/xml');
              Blockly.Xml.clearWorkspaceAndLoadFromXml(xml.documentElement, workspace);
            } catch (e) {
              console.error('Failed to load saved project:', e);
            }
          }
        }, 1000);
      }
    };
    
    const timer = setTimeout(() => {
      setIsLoaded(true);
      loadSavedProject();
    }, 100);
    
    return () => clearTimeout(timer);
  }, []);

  // 自动保存
  useEffect(() => {
    const interval = setInterval(() => {
      const { isDirty } = useStore.getState();
      if (isDirty) {
        const workspace = window.getBlocklyWorkspace?.();
        if (workspace) {
          const xml = Blockly.Xml.workspaceToDom(workspace);
          const xmlText = Blockly.Xml.domToText(xml);
          localStorage.setItem('edu3d_project', xmlText);
          localStorage.setItem('edu3d_project_name', useStore.getState().project.name);
          useStore.getState().markAsSaved();
        }
      }
    }, 30000);
    
    return () => clearInterval(interval);
  }, []);

  // 检查AI服务状态
  useEffect(() => {
    const checkAIStatus = async () => {
      const ready = await aiService.model.isReady();
      setAiAvailable(ready);
    };

    checkAIStatus();
    const interval = setInterval(checkAIStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  // 从本地存储加载学生上下文
  useEffect(() => {
    const savedContext = localStorage.getItem('edu3d_student_context');
    if (savedContext) {
      try {
        const context = JSON.parse(savedContext);
        setStudentContext(context);
      } catch (e) {
        console.error('Failed to load student context:', e);
      }
    }
  }, [setStudentContext]);

  // 将AI生成的积木应用到工作区
  const applyGeneratedBlocks = useCallback((blocks: BlockDefinition[]) => {
    const workspace = window.getBlocklyWorkspace?.();
    if (!workspace) {
      console.error('Blockly workspace not found');
      return;
    }

    // 清除现有积木
    workspace.clear();

    // 创建积木
    let previousBlock: Blockly.BlockSvg | null = null;

    blocks.forEach((blockDef) => {
      try {
        const block = workspace.newBlock(blockDef.type) as Blockly.BlockSvg;
        
        // 设置参数
        if (blockDef.params) {
          Object.entries(blockDef.params).forEach(([key, value]) => {
            const field = block.getField(key.toUpperCase());
            if (field) {
              field.setValue(String(value));
            }
          });
        }

        // 初始化积木
        block.initSvg();
        block.render();

        // 连接积木
        if (previousBlock && previousBlock.nextConnection && block.previousConnection) {
          previousBlock.nextConnection.connect(block.previousConnection);
        }

        previousBlock = block;
      } catch (e) {
        console.error(`Failed to create block ${blockDef.type}:`, e);
      }
    });

    // 清除生成的积木状态
    setGeneratedBlocks(null);

    // 记录到学习进度
    const studentId = localStorage.getItem('edu3d_student_id') || 'student_001';
    aiService.learning.trackProgress(studentId, {
      project_name: useStore.getState().project.name,
      blocks_used: blocks.map((b) => b.type),
      duration: 0,
      completed: false,
    }).catch(console.error);
  }, [setGeneratedBlocks]);

  // 预览生成的代码
  const previewGeneratedCode = useCallback(() => {
    // TODO: 实现代码预览功能
    console.log('Preview generated code');
  }, []);

  return (
    <div className="h-screen flex flex-col bg-slate-900 overflow-hidden">
      <Toaster />
      <RuntimeAskOverlay />
      <TaskPanel />
      <DebugPanel />
      <EditorShortcuts />
      {/* 顶部工具栏 */}
      <Header />
      
      {/* AI状态指示器 */}
      <AnimatePresence>
        {aiAvailable && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-16 left-4 z-30 flex items-center gap-2"
          >
            <div className="flex items-center gap-2 px-3 py-1.5 bg-purple-500/10 border border-purple-500/30 rounded-full">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span className="text-xs text-purple-300">AI助手已就绪</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 学习分析入口 */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="absolute top-16 right-4 z-30"
      >
        <Button
          onClick={() => setShowLearningDashboard(true)}
          variant="outline"
          size="sm"
          className="bg-slate-800/80 border-slate-600 hover:bg-slate-700"
        >
          <BookOpen className="w-4 h-4 mr-2" />
          学习分析
        </Button>
      </motion.div>

      {/* 主内容区 */}
      <div className="flex-1 flex overflow-hidden">
        {/* 3D场景区域 */}
        <motion.div
          initial={{ x: '-100%', opacity: 0 }}
          animate={isLoaded ? { x: 0, opacity: 1 } : {}}
          transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
          className="w-[60%] h-full relative border-r border-slate-700"
        >
          <Scene3D />
          
          {/* 场景控制按钮 */}
          <SceneControls
            showGrid={showGrid}
            onToggleGrid={() => setShowGrid(!showGrid)}
          />

          {/* 运行/调试控制面板 */}
          <ControlPanel />
          
          {/* 角色属性面板 */}
          <SpritePanel />
        </motion.div>
        
        {/* 积木编程区域 */}
        <motion.div
          initial={{ x: '100%', opacity: 0 }}
          animate={isLoaded ? { x: 0, opacity: 1 } : {}}
          transition={{ duration: 0.5, delay: 0.1, ease: [0.4, 0, 0.2, 1] }}
          className="w-[40%] h-full bg-slate-800"
        >
          <BlocklyWorkspace />
        </motion.div>
      </div>
      
      {/* 状态栏 */}
      <StatusBar />

      {/* AI聊天面板 */}
      <AIChatPanel />

      {/* 代码生成预览 */}
      <CodeGenerator
        onApply={applyGeneratedBlocks}
        onPreview={previewGeneratedCode}
      />

      {/* 错误诊断面板 */}
      <ErrorDiagnosisPanel
        onApplyFix={(suggestion) => {
          console.log('Apply fix:', suggestion);
        }}
        onIgnore={() => {
          console.log('Ignore error');
        }}
      />

      {/* 学习分析仪表盘 */}
      <AnimatePresence>
        {showLearningDashboard && (
          <LearningDashboard
            onClose={() => setShowLearningDashboard(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;

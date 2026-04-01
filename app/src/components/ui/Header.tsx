import { useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Square, Save, Edit3, Box, Sparkles, Library } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useProject, useExecution, useProjectActions, useAIActions, useStore } from '@/store/useStore';
import { executionEngineV2 } from '@/core/runtime/executionEngineV2';
import { EXAMPLE_PROJECTS, getExampleById, loadExampleIntoWorkspace } from '@/examples';
import * as Blockly from 'blockly';

export function Header() {
  const { project, isDirty } = useProject();
  const { executionState } = useExecution();
  const { setProjectName, markAsSaved } = useProjectActions();
  const { openChat } = useAIActions();
  
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(project.name);
  
  // 运行代码
  const handleRun = async () => {
    if (executionState === 'running') return;
    
    const workspace = (window as unknown as { getBlocklyWorkspace?: () => Blockly.Workspace }).getBlocklyWorkspace?.();
    if (workspace) {
      await executionEngineV2.executeFromWorkspace(workspace);
    }
  };
  
  // 停止执行
  const handleStop = () => {
    executionEngineV2.stopExecution();
  };
  
  // 加载内置示例
  const handleLoadExample = (exampleId: string) => {
    executionEngineV2.stopExecution();
    const workspace = (window as unknown as { getBlocklyWorkspace?: () => Blockly.WorkspaceSvg | null }).getBlocklyWorkspace?.();
    if (!workspace) return;
    if (!loadExampleIntoWorkspace(workspace, exampleId)) return;
    const ex = getExampleById(exampleId);
    if (ex) {
      setProjectName(ex.title);
      // 关联关卡任务（若有）
      const setActiveTaskId = (useStore.getState() as unknown as { setActiveTaskId?: (id: string | null) => void }).setActiveTaskId;
      if (setActiveTaskId) setActiveTaskId(ex.taskId ?? null);
    }
  };

  // 保存项目
  const handleSave = () => {
    const workspace = (window as unknown as { getBlocklyWorkspace?: () => Blockly.Workspace }).getBlocklyWorkspace?.();
    if (workspace) {
      const xml = Blockly.Xml.workspaceToDom(workspace);
      const xmlText = Blockly.Xml.domToText(xml);
      localStorage.setItem('edu3d_project', xmlText);
      localStorage.setItem('edu3d_project_name', project.name);
      markAsSaved();
    }
  };
  
  // 项目名称编辑
  const handleNameSubmit = () => {
    if (tempName.trim()) {
      setProjectName(tempName.trim());
    } else {
      setTempName(project.name);
    }
    setIsEditingName(false);
  };

  // 打开AI助手
  const handleOpenAI = () => {
    openChat();
  };
  
  return (
    <TooltipProvider>
      <motion.header
        initial={{ y: -56, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
        className="h-14 bg-slate-800 border-b border-slate-700 flex items-center justify-between px-4"
      >
        {/* 左侧：Logo和项目名称 */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Box className="w-6 h-6 text-blue-500" />
            <span className="font-bold text-white">3D Scratch</span>
            <span className="text-xs px-2 py-0.5 bg-purple-500/20 text-purple-400 rounded-full ml-2">
              AI
            </span>
          </div>
          
          <div className="h-6 w-px bg-slate-600" />
          
          {isEditingName ? (
            <div className="flex items-center gap-2">
              <Input
                value={tempName}
                onChange={(e) => setTempName(e.target.value)}
                onBlur={handleNameSubmit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleNameSubmit();
                  if (e.key === 'Escape') {
                    setTempName(project.name);
                    setIsEditingName(false);
                  }
                }}
                className="h-8 w-48 bg-slate-900 border-slate-600 text-white"
                autoFocus
              />
            </div>
          ) : (
            <button
              onClick={() => setIsEditingName(true)}
              className="flex items-center gap-2 text-slate-300 hover:text-white transition-colors"
            >
              <span className="font-medium">{project.name}</span>
              <Edit3 className="w-4 h-4" />
              {isDirty && (
                <span className="w-2 h-2 bg-blue-500 rounded-full" />
              )}
            </button>
          )}
        </div>

        <div className="h-6 w-px bg-slate-600" />

        <div className="flex items-center gap-2 min-w-0">
          <Library className="w-4 h-4 text-slate-400 shrink-0" aria-hidden />
          <Select onValueChange={handleLoadExample}>
            <SelectTrigger
              size="sm"
              className="h-8 w-[10.5rem] bg-slate-900 border-slate-600 text-slate-200"
              aria-label="加载示例项目"
            >
              <SelectValue placeholder="加载示例项目" />
            </SelectTrigger>
            <SelectContent className="bg-slate-900 border-slate-600 text-slate-100">
              {EXAMPLE_PROJECTS.map((ex) => (
                <SelectItem key={ex.id} value={ex.id} className="cursor-pointer">
                  {ex.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        {/* 中间：运行控制和AI助手 */}
        <div className="flex items-center gap-3">
          {/* AI助手按钮 */}
          <Tooltip>
            <TooltipTrigger asChild>
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={handleOpenAI}
                className="flex items-center gap-2 px-3 py-2 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                <span className="text-sm font-medium">AI助手</span>
              </motion.button>
            </TooltipTrigger>
            <TooltipContent>
              <p>打开AI编程助手</p>
            </TooltipContent>
          </Tooltip>

          <div className="w-px h-8 bg-slate-600" />

          <Tooltip>
            <TooltipTrigger asChild>
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={handleRun}
                disabled={executionState === 'running'}
                data-testid="run-button"
                className={`
                  w-10 h-10 rounded-full flex items-center justify-center
                  transition-colors
                  ${executionState === 'running'
                    ? 'bg-green-600 cursor-not-allowed'
                    : 'bg-green-500 hover:bg-green-600'
                  }
                `}
              >
                <Play className="w-5 h-5 text-white fill-white" />
              </motion.button>
            </TooltipTrigger>
            <TooltipContent>
              <p>运行 (绿旗)</p>
            </TooltipContent>
          </Tooltip>
          
          <Tooltip>
            <TooltipTrigger asChild>
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={handleStop}
                disabled={executionState !== 'running'}
                data-testid="stop-button"
                className={`
                  w-10 h-10 rounded-full flex items-center justify-center
                  transition-colors
                  ${executionState !== 'running'
                    ? 'bg-red-600/50 cursor-not-allowed'
                    : 'bg-red-500 hover:bg-red-600'
                  }
                `}
              >
                <Square className="w-5 h-5 text-white fill-white" />
              </motion.button>
            </TooltipTrigger>
            <TooltipContent>
              <p>停止</p>
            </TooltipContent>
          </Tooltip>
        </div>
        
        {/* 右侧：保存按钮 */}
        <div className="flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSave}
                className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600"
              >
                <Save className="w-4 h-4 mr-2" />
                保存
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>保存到本地</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </motion.header>
    </TooltipProvider>
  );
}

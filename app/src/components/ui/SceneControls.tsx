import { motion } from 'framer-motion';
import { RotateCcw, Grid3X3, EyeOff } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface SceneControlsProps {
  showGrid: boolean;
  onToggleGrid: () => void;
}

export function SceneControls({ showGrid, onToggleGrid }: SceneControlsProps) {
  // 复位相机
  const handleResetCamera = () => {
    (window as any).resetCamera?.();
  };
  
  return (
    <TooltipProvider>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.5 }}
        className="absolute top-4 right-4 flex flex-col gap-2"
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={handleResetCamera}
              className="w-9 h-9 bg-slate-800/90 backdrop-blur-sm border border-slate-700 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="left">
            <p>复位视角</p>
          </TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={onToggleGrid}
              className={`
                w-9 h-9 backdrop-blur-sm border rounded-lg flex items-center justify-center transition-colors
                ${showGrid
                  ? 'bg-blue-600/90 border-blue-500 text-white'
                  : 'bg-slate-800/90 border-slate-700 text-slate-400 hover:text-white hover:bg-slate-700'
                }
              `}
            >
              {showGrid ? <Grid3X3 className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
          </TooltipTrigger>
          <TooltipContent side="left">
            <p>{showGrid ? '隐藏网格' : '显示网格'}</p>
          </TooltipContent>
        </Tooltip>
      </motion.div>
    </TooltipProvider>
  );
}

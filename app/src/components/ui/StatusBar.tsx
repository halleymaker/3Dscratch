import { motion } from 'framer-motion';
import { useStore, useExecution } from '@/store/useStore';
import { useEffect, useState } from 'react';

export function StatusBar() {
  const { executionState } = useExecution();
  const player = useStore((state) => state.player);
  const [fps, setFps] = useState(60);
  
  // FPS计算
  useEffect(() => {
    let lastTime = performance.now();
    let frames = 0;
    let lastFpsUpdate = lastTime;
    
    const updateFps = () => {
      const now = performance.now();
      frames++;
      
      if (now - lastFpsUpdate >= 1000) {
        setFps(frames);
        frames = 0;
        lastFpsUpdate = now;
      }
      
      requestAnimationFrame(updateFps);
    };
    
    const id = requestAnimationFrame(updateFps);
    return () => cancelAnimationFrame(id);
  }, []);
  
  // 状态显示
  const getStatusDisplay = () => {
    switch (executionState) {
      case 'running':
        return (
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-green-400">运行中</span>
          </span>
        );
      case 'paused':
        return (
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 bg-yellow-500 rounded-full" />
            <span className="text-yellow-400">已暂停</span>
          </span>
        );
      case 'error':
        return (
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            <span className="text-red-400">错误</span>
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 bg-slate-500 rounded-full" />
            <span className="text-slate-400">就绪</span>
          </span>
        );
    }
  };
  
  return (
    <motion.footer
      initial={{ y: 32, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, delay: 0.4, ease: [0.4, 0, 0.2, 1] }}
      className="h-8 bg-slate-900 border-t border-slate-700 flex items-center justify-between px-4"
    >
      {/* 左侧：执行状态 */}
      <div className="text-xs">
        {getStatusDisplay()}
      </div>
      
      {/* 中间：FPS */}
      <div className="text-xs text-slate-400 font-mono">
        FPS: <span className={fps < 30 ? 'text-orange-400' : 'text-green-400'}>{fps}</span>
      </div>
      
      {/* 右侧：坐标 */}
      <div className="text-xs text-slate-400 font-mono">
        X: {player.position.x.toFixed(1)} Y: {player.position.y.toFixed(1)} Z: {player.position.z.toFixed(1)}
      </div>
    </motion.footer>
  );
}

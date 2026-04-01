import * as Blockly from 'blockly';
import { javascriptGenerator } from 'blockly/javascript';
import { useStore } from '@/store/useStore';
import { PLAYER_CONFIG } from '@/core/engine/sceneConfig';

// 玩家控制器类
class PlayerController {
  private setPlayerPosition: (pos: { x?: number; y?: number; z?: number }) => void;
  private setPlayerRotation: (rot: { x?: number; y?: number; z?: number }) => void;
  private setPlayerColor: (color: string) => void;
  private setPlayerVisible: (visible: boolean) => void;
  private setPlayerScale: (scale: { x?: number; y?: number; z?: number }) => void;
  private applyGraphicEffect: (effect: 'hue' | 'brightness' | 'ghost', value: number) => void;
  private applyGraphicDelta: (effect: 'hue' | 'brightness' | 'ghost', delta: number) => void;
  private clearEffects: () => void;
  private setIsMoving: (moving: boolean) => void;
  private setIsJumping: (jumping: boolean) => void;
  private getPlayerState: () => { position: { x: number; y: number; z: number }; rotation: { x: number; y: number; z: number }; scale: { x: number; y: number; z: number } };
  private isStopping: () => boolean;
  
  constructor() {
    const store = useStore.getState();
    this.setPlayerPosition = store.setPlayerPosition;
    this.setPlayerRotation = store.setPlayerRotation;
    this.setPlayerColor = store.setPlayerColor;
    this.setPlayerVisible = store.setPlayerVisible;
    this.setPlayerScale = store.setPlayerScale;
    this.applyGraphicEffect = store.setEffect;
    this.applyGraphicDelta = store.changeEffect;
    this.clearEffects = store.clearEffects;
    this.setIsMoving = store.setIsMoving;
    this.setIsJumping = store.setIsJumping;
    this.getPlayerState = () => ({
      position: store.player.position,
      rotation: store.player.rotation,
      scale: store.player.scale,
    });
    this.isStopping = () => useStore.getState().isStopping;
  }

  private clamp(v: number, min: number, max: number) {
    return Math.min(max, Math.max(min, v));
  }

  private clampPosition(pos: { x: number; y: number; z: number }) {
    return {
      x: this.clamp(pos.x, -20, 20),
      y: this.clamp(pos.y, -20, 20),
      z: this.clamp(pos.z, -20, 20),
    };
  }
  
  // 前进
  async moveForward(steps: number): Promise<void> {
    if (this.isStopping()) return;
    
    const state = this.getPlayerState();
    const angle = (state.rotation.y * Math.PI) / 180;
    const next = this.clampPosition({
      x: state.position.x + Math.sin(angle) * steps,
      y: state.position.y,
      z: state.position.z + Math.cos(angle) * steps,
    });
    
    this.setIsMoving(true);
    this.setPlayerPosition(next);
    
    // 等待动画完成
    await this.wait(PLAYER_CONFIG.moveDuration / 1000);
  }
  
  // 后退
  async moveBackward(steps: number): Promise<void> {
    if (this.isStopping()) return;
    
    const state = this.getPlayerState();
    const angle = (state.rotation.y * Math.PI) / 180;
    const next = this.clampPosition({
      x: state.position.x - Math.sin(angle) * steps,
      y: state.position.y,
      z: state.position.z - Math.cos(angle) * steps,
    });
    
    this.setIsMoving(true);
    this.setPlayerPosition(next);
    
    await this.wait(PLAYER_CONFIG.moveDuration / 1000);
  }
  
  // 左转
  async turnLeft(degrees: number): Promise<void> {
    if (this.isStopping()) return;
    
    const state = this.getPlayerState();
    const newRotation = state.rotation.y + degrees;
    
    this.setPlayerRotation({ y: newRotation });
    
    await this.wait(PLAYER_CONFIG.rotateDuration / 1000);
  }
  
  // 右转
  async turnRight(degrees: number): Promise<void> {
    if (this.isStopping()) return;
    
    const state = this.getPlayerState();
    const newRotation = state.rotation.y - degrees;
    
    this.setPlayerRotation({ y: newRotation });
    
    await this.wait(PLAYER_CONFIG.rotateDuration / 1000);
  }
  
  // 跳跃
  async jump(): Promise<void> {
    if (this.isStopping()) return;
    
    this.setIsJumping(true);
    
    await this.wait(PLAYER_CONFIG.jumpDuration / 1000);
  }

  // 在3D空间移动（相对移动）
  async moveIn3D(x: number, y: number, z: number): Promise<void> {
    if (this.isStopping()) return;
    const state = this.getPlayerState();
    const next = this.clampPosition({
      x: state.position.x + x,
      y: state.position.y + y,
      z: state.position.z + z,
    });
    this.setIsMoving(true);
    this.setPlayerPosition(next);
    await this.wait(PLAYER_CONFIG.moveDuration / 1000);
  }

  // 移到随机位置
  async goToRandom(): Promise<void> {
    if (this.isStopping()) return;
    const next = this.clampPosition({
      x: (Math.random() * 40) - 20,
      y: 0.5,
      z: (Math.random() * 40) - 20,
    });
    this.setIsMoving(true);
    this.setPlayerPosition(next);
    await this.wait(PLAYER_CONFIG.moveDuration / 1000);
  }

  // 移到X:Y（映射到 x,z；y 固定 0.5）
  async goToXY(x: number, y: number): Promise<void> {
    if (this.isStopping()) return;
    const next = this.clampPosition({ x, y: 0.5, z: y });
    this.setIsMoving(true);
    this.setPlayerPosition(next);
    await this.wait(PLAYER_CONFIG.moveDuration / 1000);
  }

  // 在指定秒内滑行到 X:Y
  async glideTo(seconds: number, x: number, y: number): Promise<void> {
    if (this.isStopping()) return;
    const next = this.clampPosition({ x, y: 0.5, z: y });
    this.setIsMoving(true);
    this.setPlayerPosition(next);
    await this.wait(Math.max(0, seconds));
  }

  // 面向方向（Y轴角度，-180~180 约束留给积木层；这里直接设置）
  async pointInDirection(direction: number): Promise<void> {
    if (this.isStopping()) return;
    this.setPlayerRotation({ y: direction });
    await this.wait(PLAYER_CONFIG.rotateDuration / 1000);
  }

  // 面向目标（先支持“鼠标指针/随机位置”；后续接入SpriteManager再扩展到角色名）
  async pointTowards(target: string): Promise<void> {
    if (this.isStopping()) return;
    const state = this.getPlayerState();
    let tx = state.position.x;
    let tz = state.position.z;

    if (target === '_random_') {
      tx = (Math.random() * 40) - 20;
      tz = (Math.random() * 40) - 20;
    } else if (target === '_mouse_') {
      // TODO: 后续用射线投射把屏幕鼠标映射到地面坐标；暂时保持当前方向
      tx = state.position.x;
      tz = state.position.z + 1;
    }

    const dx = tx - state.position.x;
    const dz = tz - state.position.z;
    const angleRad = Math.atan2(dx, dz); // 与 moveForward 的 sin/cos 对齐
    const angleDeg = (angleRad * 180) / Math.PI;
    this.setPlayerRotation({ y: angleDeg });
    await this.wait(PLAYER_CONFIG.rotateDuration / 1000);
  }

  async changeXBy(dx: number): Promise<void> {
    if (this.isStopping()) return;
    const state = this.getPlayerState();
    const next = this.clampPosition({ x: state.position.x + dx, y: state.position.y, z: state.position.z });
    this.setIsMoving(true);
    this.setPlayerPosition(next);
    await this.wait(PLAYER_CONFIG.moveDuration / 1000);
  }

  async changeYBy(dy: number): Promise<void> {
    if (this.isStopping()) return;
    const state = this.getPlayerState();
    const next = this.clampPosition({ x: state.position.x, y: state.position.y + dy, z: state.position.z });
    this.setIsMoving(true);
    this.setPlayerPosition(next);
    await this.wait(PLAYER_CONFIG.moveDuration / 1000);
  }

  async setX(x: number): Promise<void> {
    if (this.isStopping()) return;
    const state = this.getPlayerState();
    const next = this.clampPosition({ x, y: state.position.y, z: state.position.z });
    this.setIsMoving(true);
    this.setPlayerPosition(next);
    await this.wait(PLAYER_CONFIG.moveDuration / 1000);
  }

  async setY(y: number): Promise<void> {
    if (this.isStopping()) return;
    const state = this.getPlayerState();
    const next = this.clampPosition({ x: state.position.x, y, z: state.position.z });
    this.setIsMoving(true);
    this.setPlayerPosition(next);
    await this.wait(PLAYER_CONFIG.moveDuration / 1000);
  }
  
  // 显示
  show(): void {
    this.setPlayerVisible(true);
  }
  
  // 隐藏
  hide(): void {
    this.setPlayerVisible(false);
  }
  
  // 说话（场景气泡：Store.playerBubble，由 Player.tsx 渲染）
  say(text: string): void {
    if (this.isStopping()) return;
    useStore.getState().setPlayerBubble(String(text ?? ""), 2, "say");
  }

  async sayForSeconds(text: string, seconds: number): Promise<void> {
    if (this.isStopping()) return;
    const s = Math.max(0.05, Number(seconds));
    const dur = Number.isFinite(s) ? s : 2;
    useStore.getState().setPlayerBubble(String(text ?? ""), dur, "say");
    await this.wait(dur);
  }

  think(text: string): void {
    if (this.isStopping()) return;
    useStore.getState().setPlayerBubble(String(text ?? ""), 2, "think");
  }

  async thinkForSeconds(text: string, seconds: number): Promise<void> {
    if (this.isStopping()) return;
    const s = Math.max(0.05, Number(seconds));
    const dur = Number.isFinite(s) ? s : 2;
    useStore.getState().setPlayerBubble(String(text ?? ""), dur, "think");
    await this.wait(dur);
  }
  
  // 设置颜色
  setColor(color: string): void {
    this.setPlayerColor(color);
  }

  // 造型（当前项目只有方块；先占位，后续接入SpriteManager/多模型）
  private costumes = ['costume1', 'costume2', 'costume3'];
  private costumeIndex = 0;

  switchCostume(costume: string): void {
    const idx = this.costumes.indexOf(costume);
    if (idx >= 0) this.costumeIndex = idx;
  }
  nextCostume(): void {
    this.costumeIndex = (this.costumeIndex + 1) % this.costumes.length;
  }

  costumeNumber(): number {
    return this.costumeIndex + 1;
  }

  // 大小（百分比）
  changeSizeBy(change: number): void {
    const state = this.getPlayerState();
    const factor = 1 + change / 100;
    const next = {
      x: this.clamp(state.scale.x * factor, 0.1, 10),
      y: this.clamp(state.scale.y * factor, 0.1, 10),
      z: this.clamp(state.scale.z * factor, 0.1, 10),
    };
    this.setPlayerScale(next);
  }

  setSize(size: number): void {
    const factor = this.clamp(size / 100, 0.1, 10);
    this.setPlayerScale({ x: factor, y: factor, z: factor });
  }

  // 图形特效（简化：映射到颜色/透明度，后续接入材质HSL/ghost）
  changeEffect(effect: string, change: number): void {
    if (effect === 'color') this.applyGraphicDelta('hue', change);
    else if (effect === 'brightness') this.applyGraphicDelta('brightness', change);
    else if (effect === 'ghost') this.applyGraphicDelta('ghost', change);
  }
  setEffect(effect: string, value: number): void {
    if (effect === 'color') this.applyGraphicEffect('hue', value);
    else if (effect === 'brightness') this.applyGraphicEffect('brightness', value);
    else if (effect === 'ghost') this.applyGraphicEffect('ghost', value);
  }
  clearGraphicEffects(): void {
    this.clearEffects();
  }
  goToFront(): void {
    useStore.getState().setPlayerRenderOrder(999);
  }
  goBackLayers(layers: number): void {
    const n = Math.max(0, Math.floor(layers));
    const cur = useStore.getState().player.renderOrder ?? 0;
    useStore.getState().setPlayerRenderOrder(Math.max(0, cur - n * 10));
  }

  // 控制类：停止/广播/克隆（广播走 ExecutionEngineV2 事件总线）
  stop(option: string): void {
    if (option === 'all' || option === 'this script') {
      useStore.getState().stopExecution();
    }
  }
  createClone(option: string): void {
    if (option !== 'myself') return;
    const store = useStore.getState();
    const p = store.player;
    const id = `clone-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const name = `克隆${Math.floor(Math.random() * 9000 + 1000)}`;
    store.addProjectSprite({
      id,
      name,
      position: {
        x: this.clamp(p.position.x + 1.2, -20, 20),
        y: p.position.y,
        z: p.position.z,
      },
      rotation: { ...p.rotation },
      color: p.color,
      visible: true,
      scale: { ...p.scale },
      renderOrder: p.renderOrder ?? 0,
      isClone: true,
    });
    void import('./executionEngineV2').then(({ executionEngineV2 }) => {
      void executionEngineV2.runCloneStartScripts();
    });
  }
  deleteClone(): void {
    const sprites = useStore.getState().project.sprites;
    for (let i = sprites.length - 1; i >= 0; i--) {
      if (sprites[i].isClone) {
        useStore.getState().removeProjectSpriteById(sprites[i].id);
        return;
      }
    }
  }
  broadcast(message: string): void {
    void import('./executionEngineV2').then(({ executionEngineV2 }) => {
      executionEngineV2.broadcast(message);
    });
  }
  async broadcastWait(message: string): Promise<void> {
    const { executionEngineV2 } = await import('./executionEngineV2');
    await executionEngineV2.broadcastWait(message);
  }
  
  // 等待
  async wait(seconds: number): Promise<void> {
    if (this.isStopping()) return;
    
    return new Promise((resolve) => {
      const speed = useStore.getState().executionSpeedMultiplier || 1;
      const durationMs = Math.max(0, seconds * 1000) / Math.min(5, Math.max(0.1, speed));

      const checkInterval = setInterval(() => {
        if (this.isStopping()) {
          clearInterval(checkInterval);
          resolve();
        }
      }, 100);
      
      setTimeout(() => {
        clearInterval(checkInterval);
        resolve();
      }, durationMs);
    });
  }
}

// 给V2引擎做兼容注入：后续会迁移到 SpriteManager/CommandProcessor
export function __getPlayerController() {
  return new PlayerController();
}

// 执行引擎类
export class ExecutionEngine {
  private playerController: PlayerController;
  private abortController: AbortController | null = null;
  
  constructor() {
    this.playerController = new PlayerController();
  }
  
  // 执行代码
  async execute(code: string): Promise<void> {
    const store = useStore.getState();
    
    // 如果正在执行，先停止
    if (store.executionState === 'running') {
      this.stop();
    }
    
    // 重置停止标志
    store.resetExecution();
    store.startExecution();
    
    this.abortController = new AbortController();
    
    try {
      // 创建执行上下文
      const __player = this.playerController;
      
      // 包装代码为异步函数
      const wrappedCode = `
        (async function() {
          try {
            ${code}
          } catch (e) {
            console.error('Execution error:', e);
            throw e;
          }
        })()
      `;
      
      // 执行代码
      const executeFn = new Function('__player', wrappedCode);
      await executeFn(__player);
      
      if (!store.isStopping) {
        store.stopExecution();
      }
    } catch (error) {
      console.error('Execution error:', error);
      store.setExecutionError();
    }
  }
  
  // 停止执行
  stop(): void {
    const store = useStore.getState();
    store.stopExecution();
    
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
  }
  
  // 从Blockly工作区生成并执行代码
  async executeFromWorkspace(workspace: Blockly.Workspace): Promise<void> {
    // 获取所有积木
    const topBlocks = workspace.getTopBlocks(true);
    
    // 查找事件积木
    const eventBlocks = topBlocks.filter(
      (block) => block.type === 'event_whenflagclicked'
    );
    
    if (eventBlocks.length === 0) {
      // 如果没有事件积木，执行所有积木
      const code = javascriptGenerator.workspaceToCode(workspace);
      await this.execute(code);
    } else {
      // 执行事件积木下的代码
      for (const eventBlock of eventBlocks) {
        const nextBlock = eventBlock.getNextBlock();
        if (nextBlock) {
          const code = javascriptGenerator.blockToCode(nextBlock);
          await this.execute(code as string);
        }
      }
    }
  }
}

// 创建单例实例
export const executionEngine = new ExecutionEngine();

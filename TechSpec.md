# 数字孪生AI编程教育平台 - 技术规范文档

## 1. 技术栈

### 前端技术栈
| 技术 | 版本 | 用途 |
|-----|------|------|
| React | ^18.2.0 | UI框架 |
| TypeScript | ^5.3.0 | 类型系统 |
| Vite | ^5.0.0 | 构建工具 |
| Tailwind CSS | ^3.4.0 | 样式系统 |
| Three.js | ^0.158.0 | 3D渲染引擎 |
| @react-three/fiber | ^8.13.0 | Three.js React绑定 |
| @react-three/drei | ^9.86.0 | 3D辅助组件 |
| Blockly | ^10.0.0 | 积木编程库 |
| Zustand | ^4.4.0 | 状态管理 |
| Framer Motion | ^10.16.0 | 动画库 |

### 后端技术栈
| 技术 | 版本 | 用途 |
|-----|------|------|
| Flask | 3.0.0 | Web框架 |
| Flask-SocketIO | 5.3.6 | WebSocket通信 |
| Flask-CORS | 4.0.0 | 跨域支持 |
| Python | 3.9+ | 运行环境 |

---

## 2. 组件清单

### shadcn/ui 组件
| 组件 | 用途 |
|-----|------|
| Button | 各种按钮 |
| Input | 文本输入 |
| Dialog | 模态框 |
| Tooltip | 工具提示 |
| Slider | 滑块控制 |
| Switch | 开关 |
| Select | 下拉选择 |
| Tabs | 标签页 |
| ScrollArea | 滚动区域 |
| ContextMenu | 右键菜单 |
| Separator | 分隔线 |

### 自定义组件
| 组件 | 用途 | 位置 |
|-----|------|------|
| Scene3D | 3D场景容器 | components/scene/Scene3D.tsx |
| GridFloor | 网格地面 | components/scene/GridFloor.tsx |
| Player | 可控制角色 | components/scene/Player.tsx |
| CameraControls | 摄像机控制 | components/scene/CameraControls.tsx |
| BlocklyWorkspace | 积木工作区 | components/blocks/BlocklyWorkspace.tsx |
| BlockToolbox | 积木工具箱 | components/blocks/BlockToolbox.tsx |
| Header | 顶部工具栏 | components/ui/Header.tsx |
| SpritePanel | 角色属性面板 | components/ui/SpritePanel.tsx |
| StatusBar | 状态栏 | components/ui/StatusBar.tsx |
| RunControls | 运行控制 | components/ui/RunControls.tsx |

---

## 3. 动画实现规划

| 动画 | 库 | 实现方式 | 复杂度 |
|-----|---|---------|-------|
| 页面加载序列 | Framer Motion | AnimatePresence + stagger | 中 |
| 角色移动 | @react-three/fiber | useFrame + lerp | 中 |
| 角色旋转 | @react-three/fiber | useFrame + lerp | 低 |
| 角色跳跃 | @react-three/fiber | useFrame + 抛物线 | 中 |
| 积木拖拽 | Blockly原生 | 内置实现 | 低 |
| 积木连接 | Blockly原生 | 内置实现 | 低 |
| 积木高亮 | CSS + Blockly | border + box-shadow | 低 |
| 执行指示器 | Framer Motion | 脉冲动画 | 低 |
| 按钮悬停 | Tailwind CSS | hover: 类 | 低 |
| 模态框动画 | Framer Motion | AnimatePresence | 低 |
| 数字滚动 | Framer Motion | animate | 低 |
| 状态脉冲 | CSS Animation | @keyframes | 低 |

---

## 4. 项目文件结构

```
/mnt/okcomputer/output/app/
├── frontend/                    # 前端代码
│   ├── public/                  # 静态资源
│   │   └── blockly-media/       # Blockly资源
│   ├── src/
│   │   ├── components/          # React组件
│   │   │   ├── scene/          # 3D场景组件
│   │   │   │   ├── Scene3D.tsx
│   │   │   │   ├── GridFloor.tsx
│   │   │   │   ├── Player.tsx
│   │   │   │   ├── CameraController.tsx
│   │   │   │   └── Lighting.tsx
│   │   │   ├── blocks/         # 积木相关
│   │   │   │   ├── BlocklyWorkspace.tsx
│   │   │   │   ├── BlockToolbox.tsx
│   │   │   │   └── blockDefinitions.ts
│   │   │   ├── ui/             # UI组件
│   │   │   │   ├── Header.tsx
│   │   │   │   ├── SpritePanel.tsx
│   │   │   │   ├── StatusBar.tsx
│   │   │   │   ├── RunControls.tsx
│   │   │   │   └── ExampleModal.tsx
│   │   │   └── common/         # 通用组件
│   │   │       └── IconButton.tsx
│   │   ├── core/               # 核心逻辑
│   │   │   ├── engine/         # 3D引擎
│   │   │   │   └── sceneConfig.ts
│   │   │   ├── compiler/       # 积木编译器
│   │   │   │   └── blockCompiler.ts
│   │   │   └── runtime/        # 代码执行器
│   │   │       └── executionEngine.ts
│   │   ├── hooks/              # React自定义钩子
│   │   │   ├── useExecution.ts
│   │   │   ├── usePlayer.ts
│   │   │   └── useProject.ts
│   │   ├── store/              # 状态管理
│   │   │   ├── useStore.ts
│   │   │   └── slices/
│   │   │       ├── playerSlice.ts
│   │   │       ├── executionSlice.ts
│   │   │       └── projectSlice.ts
│   │   ├── utils/              # 工具函数
│   │   │   └── helpers.ts
│   │   ├── types/              # TypeScript类型
│   │   │   └── index.ts
│   │   ├── styles/             # 样式文件
│   │   │   └── blockly.css
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── backend/                    # 后端代码
│   ├── app/
│   │   ├── __init__.py
│   │   ├── routes/
│   │   │   ├── projects.py
│   │   │   └── users.py
│   │   ├── models/
│   │   │   └── project.py
│   │   ├── utils/
│   │   │   └── helpers.py
│   │   └── config.py
│   ├── data/
│   │   ├── projects/
│   │   └── users/
│   ├── requirements.txt
│   ├── .env.example
│   └── run.py
└── README.md
```

---

## 5. 依赖安装清单

### 前端依赖
```bash
# 核心依赖
npm install three @react-three/fiber @react-three/drei
npm install blockly
npm install zustand
npm install framer-motion
npm install lucide-react
npm install clsx tailwind-merge

# 类型定义
npm install -D @types/three
```

### 后端依赖
```bash
pip install Flask==3.0.0
pip install Flask-SocketIO==5.3.6
pip install Flask-CORS==4.0.0
pip install python-socketio==5.10.0
pip install python-engineio==4.8.0
```

---

## 6. 积木定义规范

### 运动积木 (motion)
```javascript
// 前进X步
{
  type: 'motion_move_forward',
  message0: '前进 %1 步',
  args0: [{ type: 'field_number', name: 'STEPS', value: 1 }],
  colour: 210, // 蓝色
  previousStatement: null,
  nextStatement: null,
}

// 后退X步
{
  type: 'motion_move_backward',
  message0: '后退 %1 步',
  args0: [{ type: 'field_number', name: 'STEPS', value: 1 }],
  colour: 210,
  previousStatement: null,
  nextStatement: null,
}

// 左转X度
{
  type: 'motion_turn_left',
  message0: '左转 %1 度',
  args0: [{ type: 'field_number', name: 'DEGREES', value: 90 }],
  colour: 210,
  previousStatement: null,
  nextStatement: null,
}

// 右转X度
{
  type: 'motion_turn_right',
  message0: '右转 %1 度',
  args0: [{ type: 'field_number', name: 'DEGREES', value: 90 }],
  colour: 210,
  previousStatement: null,
  nextStatement: null,
}

// 跳跃
{
  type: 'motion_jump',
  message0: '跳跃',
  colour: 210,
  previousStatement: null,
  nextStatement: null,
}
```

### 外观积木 (looks)
```javascript
// 显示
{
  type: 'looks_show',
  message0: '显示',
  colour: 260, // 紫色
  previousStatement: null,
  nextStatement: null,
}

// 隐藏
{
  type: 'looks_hide',
  message0: '隐藏',
  colour: 260,
  previousStatement: null,
  nextStatement: null,
}

// 说Hello
{
  type: 'looks_say',
  message0: '说 %1',
  args0: [{ type: 'field_input', name: 'TEXT', text: 'Hello' }],
  colour: 260,
  previousStatement: null,
  nextStatement: null,
}

// 换颜色
{
  type: 'looks_set_color',
  message0: '换成 %1 颜色',
  args0: [{ type: 'field_colour', name: 'COLOR', colour: '#ff0000' }],
  colour: 260,
  previousStatement: null,
  nextStatement: null,
}
```

### 控制积木 (control)
```javascript
// 重复X次
{
  type: 'control_repeat',
  message0: '重复 %1 次',
  args0: [{ type: 'field_number', name: 'TIMES', value: 10 }],
  message1: '%1',
  args1: [{ type: 'input_statement', name: 'DO' }],
  colour: 45, // 黄色
  previousStatement: null,
  nextStatement: null,
}

// 等待X秒
{
  type: 'control_wait',
  message0: '等待 %1 秒',
  args0: [{ type: 'field_number', name: 'SECONDS', value: 1 }],
  colour: 45,
  previousStatement: null,
  nextStatement: null,
}
```

---

## 7. 代码编译规范

### 积木到JavaScript编译
```javascript
// 运动积木编译
Blockly.JavaScript['motion_move_forward'] = function(block) {
  const steps = block.getFieldValue('STEPS');
  return `await player.moveForward(${steps});\n`;
};

Blockly.JavaScript['motion_turn_left'] = function(block) {
  const degrees = block.getFieldValue('DEGREES');
  return `await player.turnLeft(${degrees});\n`;
};

// 控制积木编译
Blockly.JavaScript['control_repeat'] = function(block) {
  const times = block.getFieldValue('TIMES');
  const branch = Blockly.JavaScript.statementToCode(block, 'DO');
  return `for (let i = 0; i < ${times}; i++) {\n${branch}}\n`;
};
```

---

## 8. 执行引擎规范

### 执行流程
```
1. 获取Blockly工作区XML
2. 转换为JavaScript代码
3. 创建异步函数
4. 逐行执行
5. 每行执行更新3D场景
6. 支持停止中断
```

### 执行状态
```typescript
type ExecutionState = 'idle' | 'running' | 'paused' | 'error';

interface ExecutionContext {
  state: ExecutionState;
  currentBlock: string | null;
  isStopping: boolean;
}
```

---

## 9. 3D场景配置

### 场景参数
```typescript
const SCENE_CONFIG = {
  gridSize: 20,
  gridDivisions: 20,
  gridColor: '#334155',
  backgroundColor: '#0F172A',
  cameraPosition: [8, 8, 8],
  cameraTarget: [0, 0, 0],
};
```

### 光照配置
```typescript
const LIGHTING_CONFIG = {
  ambient: {
    intensity: 0.5,
    color: '#ffffff',
  },
  directional: {
    intensity: 1,
    color: '#ffffff',
    position: [5, 10, 5],
    castShadow: true,
  },
};
```

---

## 10. 性能优化策略

### 3D渲染优化
- 使用 `useFrame` 进行动画更新
- 角色使用 `useRef` 避免重渲染
- 阴影质量适中
- 限制同时显示的积木数量

### 代码优化
- 使用 Zustand 进行状态管理
- 避免不必要的重渲染
- 使用 `React.memo` 优化组件
- 延迟加载非关键组件

### 存储优化
- 项目数据本地存储
- 自动保存节流（30秒）
- 图片资源压缩

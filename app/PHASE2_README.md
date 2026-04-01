# 数字孪生AI编程教育平台 - Phase 2: AI集成与智能辅助

## 概述

Phase 2 在 Phase 1 的 3D 编程环境基础上，集成了基于 Ollama 的本地 AI 大模型，为中小学生提供智能化的编程辅助功能。

## 新功能特性

### 1. AI编程助手
- **自然语言转积木代码**: 用中文描述编程意图，AI自动生成对应的积木代码
- **AI对话助手**: 回答编程问题，提供学习指导
- **代码智能补全**: 根据上下文推荐下一个积木

### 2. 错误诊断与修复
- **自动错误检测**: 检测语法错误、逻辑错误、性能问题
- **智能修复建议**: 提供多种修复方案供选择
- **错误原因解释**: 用简单易懂的语言解释错误原因

### 3. 学习分析系统
- **能力雷达图**: 可视化展示基础概念、逻辑思维、创意表达、编程效率
- **学习进度追踪**: 自动记录项目完成情况和学习时长
- **个性化推荐**: 根据学生能力推荐适合的项目和练习

## 技术架构

### 后端 (Flask + Ollama)
```
app/backend/
├── app/
│   ├── __init__.py          # Flask应用工厂
│   ├── routes/
│   │   ├── ai.py            # AI相关API
│   │   ├── learning.py      # 学习分析API
│   │   └── models.py        # 模型管理API
│   └── services/
│       └── ai_service.py    # AI服务管理器
├── requirements.txt         # Python依赖
└── run.py                   # 启动脚本
```

### 前端 (React + TypeScript)
```
src/
├── components/ai/
│   ├── AIChatPanel.tsx      # AI聊天面板
│   ├── CodeGenerator.tsx    # 代码生成预览
│   ├── ErrorDiagnosisPanel.tsx  # 错误诊断面板
│   └── LearningDashboard.tsx    # 学习分析仪表盘
├── services/ai/
│   ├── aiService.ts         # AI服务封装
│   └── types.ts             # 类型定义
└── store/slices/
    └── aiSlice.ts           # AI状态管理
```

## 快速开始

### 1. 安装 Ollama

```bash
# macOS/Linux
curl -fsSL https://ollama.com/install.sh | sh

# Windows
# 从 https://ollama.com/download 下载安装程序
```

### 2. 拉取 AI 模型

```bash
# 代码生成模型（推荐）
ollama pull code-llama:7b

# 中文对话模型
ollama pull qwen2.5:7b

# 推理模型
ollama pull mistral:7b
```

### 3. 启动后端服务

```bash
cd app/backend

# 安装依赖
pip install -r requirements.txt

# 复制环境变量模板
cp .env.example .env

# 启动服务
python run.py
```

后端服务将在 http://localhost:5000 启动

### 4. 启动前端应用

```bash
cd app

# 安装依赖（如果尚未安装）
npm install

# 启动开发服务器
npm run dev
```

前端应用将在 http://localhost:5173 启动

## API 文档

### AI服务

#### 生成代码
```http
POST /api/ai/generate
Content-Type: application/json

{
  "description": "让方块前进5步然后右转90度",
  "context": {
    "age": 10,
    "concepts": ["sequence", "loop"]
  }
}
```

#### 错误诊断
```http
POST /api/ai/diagnose
Content-Type: application/json

{
  "code_blocks": [...],
  "execution_result": {
    "success": false,
    "error": "..."
  }
}
```

#### AI对话
```http
POST /api/ai/chat
Content-Type: application/json

{
  "message": "前进积木怎么用？",
  "context": {
    "age": 10,
    "level": "beginner"
  }
}
```

### 学习分析

#### 记录进度
```http
POST /api/learning/progress
Content-Type: application/json

{
  "student_id": "student_001",
  "session_data": {
    "project_name": "我的项目",
    "blocks_used": ["motion_move_forward"],
    "duration": 300,
    "completed": true
  }
}
```

#### 获取分析
```http
GET /api/learning/analytics?student_id=student_001
```

#### 获取推荐
```http
GET /api/learning/recommendations?student_id=student_001
```

## 支持的积木类型

### 运动积木 (Motion)
- `motion_move_forward` - 前进
- `motion_move_backward` - 后退
- `motion_turn_left` - 左转
- `motion_turn_right` - 右转
- `motion_jump` - 跳跃

### 外观积木 (Looks)
- `looks_show` - 显示
- `looks_hide` - 隐藏
- `looks_say` - 说话
- `looks_set_color` - 换颜色

### 控制积木 (Control)
- `control_repeat` - 重复执行
- `control_wait` - 等待

### 事件积木 (Event)
- `event_when_flag_clicked` - 点击绿旗

## 配置说明

### 环境变量 (.env)

```bash
# Flask配置
FLASK_HOST=localhost
FLASK_PORT=5000
FLASK_DEBUG=True

# Ollama配置
OLLAMA_HOST=http://localhost:11434
OLLAMA_DEFAULT_MODEL=code-llama:7b

# 模型配置
CODE_GENERATION_MODEL=code-llama:7b
ERROR_DIAGNOSIS_MODEL=mistral:7b
LEARNING_ADVISOR_MODEL=llama2:7b-chat
```

### 前端环境变量 (.env)

```bash
VITE_AI_API_URL=http://localhost:5000/api
```

## 使用指南

### 使用AI生成代码

1. 点击顶部工具栏的 "AI助手" 按钮
2. 在聊天面板中输入自然语言描述，例如：
   - "让方块前进5步然后右转90度"
   - "让角色重复跳跃3次"
   - "如果碰到红色方块就停止移动"
3. AI会生成对应的积木代码并显示在预览区
4. 点击 "应用到项目" 将生成的积木添加到工作区

### 查看学习分析

1. 点击右上角的 "学习分析" 按钮
2. 在仪表盘页面可以查看：
   - 能力雷达图
   - 学习进度统计
   - 推荐项目
   - 练习建议

### 错误诊断

当代码执行出错时，AI会自动检测并：
1. 显示错误类型和描述
2. 提供修复建议
3. 解释错误原因
4. 一键应用修复

## 性能指标

| 功能模块 | 目标值 |
|---------|-------|
| AI模型加载 | < 30秒 |
| 文本生成响应 | < 5秒 |
| 代码补全延迟 | < 1秒 |
| 错误诊断时间 | < 2秒 |
| 界面响应 | < 200ms |

## 注意事项

1. **Ollama服务**: 必须先在本地启动 Ollama 服务，AI功能才能正常使用
2. **模型下载**: 首次使用需要下载AI模型，可能需要较长时间
3. **内存要求**: 运行7B参数模型需要至少8GB内存
4. **学生隐私**: 所有AI处理在本地完成，不会上传到云端

## 故障排除

### AI服务不可用
```
错误: Ollama服务未启动
解决: 运行 `ollama serve` 启动Ollama服务
```

### 模型未找到
```
错误: 模型 code-llama:7b 未找到
解决: 运行 `ollama pull code-llama:7b` 下载模型
```

### 响应超时
```
错误: 模型响应超时
解决: 检查Ollama服务状态，或降低模型复杂度
```

## 开发路线图

### Phase 2.1 (已完成)
- ✅ Ollama集成基础
- ✅ 自然语言转积木
- ✅ AI聊天助手
- ✅ 基础错误诊断

### Phase 2.2 (计划中)
- 📝 语音输入支持
- 📝 更智能的代码补全
- 📝 项目模板推荐
- 📝 协作学习功能

### Phase 2.3 (计划中)
- 📝 多模态输入（图像描述转代码）
- 📝 个性化学习路径
- 📝 教师监控面板
- 📝 学习报告导出

## 贡献指南

欢迎提交 Issue 和 PR 来改进 AI 功能和用户体验。

## 许可证

MIT License

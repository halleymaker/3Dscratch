"""
AI服务管理器
集成Ollama本地大模型，提供智能编程辅助功能
"""
import json
import re
import os
from typing import Dict, List, Optional, Any
from dataclasses import dataclass
from datetime import datetime
import requests

# Ollama API配置
OLLAMA_HOST = os.environ.get('OLLAMA_HOST', 'http://localhost:11434')

# 默认模型配置
DEFAULT_MODELS = {
    'code_generation': 'code-llama:7b',
    'error_diagnosis': 'mistral:7b',
    'learning_advisor': 'llama2:7b-chat',
    'chat': 'qwen2.5:7b'
}

@dataclass
class AIResponse:
    """AI响应数据结构"""
    success: bool
    data: Any
    message: str
    confidence: float = 0.0
    processing_time: float = 0.0

class AIServiceManager:
    """
    AI服务管理器
    管理Ollama模型调用，提供代码生成、错误诊断、学习建议等功能
    """
    
    def __init__(self):
        self.ollama_host = OLLAMA_HOST
        self.model_registry = DEFAULT_MODELS.copy()
        self.conversation_history = []
        self.max_history = 10
        
    def is_ollama_ready(self) -> bool:
        """检查Ollama服务是否可用"""
        try:
            response = requests.get(f"{self.ollama_host}/api/tags", timeout=5)
            return response.status_code == 200
        except Exception as e:
            print(f"Ollama服务检查失败: {e}")
            return False
    
    def list_models(self) -> List[Dict]:
        """列出本地可用的Ollama模型"""
        try:
            response = requests.get(f"{self.ollama_host}/api/tags", timeout=10)
            if response.status_code == 200:
                models = response.json().get('models', [])
                return [
                    {
                        'name': m['name'],
                        'size': m.get('size', 0),
                        'modified_at': m.get('modified_at', ''),
                        'digest': m.get('digest', '')
                    }
                    for m in models
                ]
            return []
        except Exception as e:
            print(f"获取模型列表失败: {e}")
            return []
    
    def generate(self, prompt: str, model: str = None, 
                 temperature: float = 0.7, max_tokens: int = 500) -> AIResponse:
        """
        通用生成接口
        
        Args:
            prompt: 提示词
            model: 模型名称，默认使用配置
            temperature: 温度参数
            max_tokens: 最大token数
            
        Returns:
            AIResponse: 包含生成结果的结构化响应
        """
        import time
        start_time = time.time()
        
        if not self.is_ollama_ready():
            return AIResponse(
                success=False,
                data=None,
                message="Ollama服务未启动，请先启动Ollama服务",
                confidence=0.0
            )
        
        try:
            payload = {
                'model': model or self.model_registry['code_generation'],
                'prompt': prompt,
                'stream': False,
                'options': {
                    'temperature': temperature,
                    'num_predict': max_tokens
                }
            }
            
            response = requests.post(
                f"{self.ollama_host}/api/generate",
                json=payload,
                timeout=120
            )
            
            if response.status_code == 200:
                result = response.json()
                response_text = result.get('response', '').strip()
                processing_time = time.time() - start_time
                
                return AIResponse(
                    success=True,
                    data=response_text,
                    message="生成成功",
                    confidence=0.85,
                    processing_time=processing_time
                )
            else:
                return AIResponse(
                    success=False,
                    data=None,
                    message=f"模型调用失败: {response.status_code}",
                    confidence=0.0
                )
                
        except requests.exceptions.Timeout:
            return AIResponse(
                success=False,
                data=None,
                message="模型响应超时，请稍后重试",
                confidence=0.0
            )
        except Exception as e:
            return AIResponse(
                success=False,
                data=None,
                message=f"生成错误: {str(e)}",
                confidence=0.0
            )
    
    def generate_code(self, natural_language: str, context: Dict = None) -> AIResponse:
        """
        自然语言转积木代码
        
        Args:
            natural_language: 自然语言描述
            context: 上下文信息（学生年龄、已学概念等）
            
        Returns:
            AIResponse: 包含积木代码结构
        """
        prompt = self._build_code_generation_prompt(natural_language, context)
        response = self.generate(
            prompt=prompt,
            model=self.model_registry['code_generation'],
            temperature=0.3,
            max_tokens=800
        )
        
        if response.success:
            try:
                # 尝试解析JSON响应
                blocks = self._parse_code_response(response.data)
                response.data = blocks
                response.message = "代码生成成功"
            except Exception as e:
                response.success = False
                response.message = f"解析生成结果失败: {str(e)}"
                response.data = None
        
        return response
    
    def diagnose_errors(self, code_blocks: List[Dict], 
                       execution_result: Dict) -> AIResponse:
        """
        错误诊断与修复建议
        
        Args:
            code_blocks: 积木代码结构
            execution_result: 执行结果（包含错误信息）
            
        Returns:
            AIResponse: 包含错误诊断和修复建议
        """
        prompt = self._build_error_diagnosis_prompt(code_blocks, execution_result)
        response = self.generate(
            prompt=prompt,
            model=self.model_registry['error_diagnosis'],
            temperature=0.5,
            max_tokens=600
        )
        
        if response.success:
            try:
                diagnosis = self._parse_diagnosis_response(response.data)
                response.data = diagnosis
                response.message = "诊断完成"
            except Exception as e:
                response.success = False
                response.message = f"解析诊断结果失败: {str(e)}"
        
        return response
    
    def chat(self, message: str, student_context: Dict = None) -> AIResponse:
        """
        AI对话助手
        
        Args:
            message: 用户消息
            student_context: 学生上下文信息
            
        Returns:
            AIResponse: AI回复
        """
        # 构建系统提示词
        system_prompt = self._build_system_prompt(student_context)
        
        # 构建完整提示词（包含历史对话）
        conversation = self._build_conversation_prompt(system_prompt, message)
        
        response = self.generate(
            prompt=conversation,
            model=self.model_registry['chat'],
            temperature=0.8,
            max_tokens=500
        )
        
        if response.success:
            # 更新对话历史
            self._update_history(message, response.data)
        
        return response
    
    def recommend_learning_path(self, student_profile: Dict) -> AIResponse:
        """
        学习路径推荐
        
        Args:
            student_profile: 学生学习档案
            
        Returns:
            AIResponse: 推荐内容
        """
        prompt = self._build_learning_recommendation_prompt(student_profile)
        response = self.generate(
            prompt=prompt,
            model=self.model_registry['learning_advisor'],
            temperature=0.7,
            max_tokens=600
        )
        
        if response.success:
            try:
                recommendations = self._parse_recommendation_response(response.data)
                response.data = recommendations
                response.message = "推荐生成成功"
            except Exception as e:
                response.success = False
                response.message = f"解析推荐结果失败: {str(e)}"
        
        return response
    
    def _build_code_generation_prompt(self, natural_language: str, 
                                     context: Dict = None) -> str:
        """构建代码生成提示词"""
        context = context or {}
        age = context.get('age', 10)
        concepts = context.get('concepts', [])
        
        prompt = f"""你是一个面向中小学生的3D图形化编程助手。请将以下自然语言描述转换为Scratch风格的积木代码。

学生信息：
- 年龄：{age}岁
- 已学概念：{', '.join(concepts) if concepts else '基础'}

支持的积木类型：
1. 运动积木 (motion): move_forward, move_backward, turn_left, turn_right, jump
2. 外观积木 (looks): show, hide, say, set_color
3. 控制积木 (control): repeat, wait
4. 事件积木 (event): when_flag_clicked

用户描述："{natural_language}"

请输出JSON格式的积木数组，格式如下：
[
  {{"type": "event_when_flag_clicked", "next": "motion_move_forward"}},
  {{"type": "motion_move_forward", "params": {{"steps": 5}}}},
  {{"type": "motion_turn_right", "params": {{"degrees": 90}}}}
]

要求：
- 只返回JSON数组，不要其他解释
- 确保积木顺序正确
- 参数值合理（适合{age}岁学生理解）
- 如果有循环，使用control_repeat
"""
        return prompt
    
    def _build_error_diagnosis_prompt(self, code_blocks: List[Dict], 
                                     execution_result: Dict) -> str:
        """构建错误诊断提示词"""
        prompt = f"""你是一个编程教育助手，请分析以下积木代码的错误并提供修复建议。

积木代码：
{json.dumps(code_blocks, indent=2, ensure_ascii=False)}

执行结果：
{json.dumps(execution_result, indent=2, ensure_ascii=False)}

请输出JSON格式的诊断结果：
{{
  "error_type": "语法错误|逻辑错误|语义错误|性能问题|无错误",
  "description": "错误描述",
  "location": "错误位置",
  "severity": "error|warning|info",
  "suggestions": [
    {{
      "action": "修复操作描述",
      "code_change": {{"type": "积木类型", "params": {{}}}}
    }}
  ],
  "explanation": "错误原因和修复原理的解释（适合学生理解）"
}}

要求：
- 只返回JSON，不要其他内容
- 解释要用简单易懂的语言
- 如果有多种修复方案，都列出来
"""
        return prompt
    
    def _build_learning_recommendation_prompt(self, student_profile: Dict) -> str:
        """构建学习推荐提示词"""
        prompt = f"""你是一个编程教育专家，请根据学生学习档案提供个性化学习建议。

学生档案：
{json.dumps(student_profile, indent=2, ensure_ascii=False)}

请输出JSON格式的推荐内容：
{{
  "next_projects": [
    {{
      "name": "项目名称",
      "difficulty": "beginner|intermediate|advanced",
      "concepts": ["涉及的概念"],
      "reason": "推荐理由"
    }}
  ],
  "practice_recommendations": [
    {{
      "type": "练习类型",
      "description": "练习描述",
      "priority": "high|medium|low"
    }}
  ],
  "weak_areas": ["需要加强的知识点"],
  "strength_areas": ["已掌握的知识点"],
  "learning_path": ["建议的学习顺序"]
}}

要求：
- 只返回JSON，不要其他内容
- 推荐要具体、可操作
- 考虑学生的年龄和水平
"""
        return prompt
    
    def _build_system_prompt(self, student_context: Dict = None) -> str:
        """构建系统提示词"""
        context = student_context or {}
        age = context.get('age', 10)
        level = context.get('level', 'beginner')
        
        return f"""你是"数字孪生AI编程教育平台"的AI助手，专门帮助中小学生学习编程。

学生信息：
- 年龄：{age}岁
- 水平：{level}

你的特点：
1. 使用简单、友好的语言（适合{age}岁学生）
2. 耐心、鼓励性的语气
3. 将复杂概念用比喻和例子解释
4. 一步一步引导，不要给太多信息
5. 关注编程思维的培养，不只是代码

你能做的事：
- 回答编程相关问题
- 解释积木的用途
- 提供学习建议
- 帮助学生思考解决方案

你不能做的事：
- 直接给完整答案（要引导思考）
- 使用过于技术化的术语
- 评价学生的能力
"""
    
    def _build_conversation_prompt(self, system_prompt: str, message: str) -> str:
        """构建包含历史对话的提示词"""
        conversation = f"{system_prompt}\n\n"
        
        # 添加历史对话（最近5轮）
        recent_history = self.conversation_history[-5:]
        for entry in recent_history:
            conversation += f"用户：{entry['user']}\n"
            conversation += f"助手：{entry['assistant']}\n\n"
        
        conversation += f"用户：{message}\n助手："
        return conversation
    
    def _update_history(self, user_msg: str, assistant_msg: str):
        """更新对话历史"""
        self.conversation_history.append({
            'user': user_msg,
            'assistant': assistant_msg,
            'timestamp': datetime.now().isoformat()
        })
        
        # 限制历史长度
        if len(self.conversation_history) > self.max_history:
            self.conversation_history = self.conversation_history[-self.max_history:]
    
    def _parse_code_response(self, response_text: str) -> List[Dict]:
        """解析代码生成响应"""
        # 尝试提取JSON
        try:
            # 查找JSON数组
            match = re.search(r'\[[\s\S]*\]', response_text)
            if match:
                return json.loads(match.group())
            else:
                # 尝试直接解析
                return json.loads(response_text)
        except json.JSONDecodeError:
            # 如果解析失败，返回简单的错误提示
            return [{
                'type': 'looks_say',
                'params': {'text': 'AI生成的代码格式不正确，请重试'}
            }]
    
    def _parse_diagnosis_response(self, response_text: str) -> Dict:
        """解析诊断响应"""
        try:
            match = re.search(r'\{[\s\S]*\}', response_text)
            if match:
                return json.loads(match.group())
            else:
                return json.loads(response_text)
        except json.JSONDecodeError:
            return {
                'error_type': '未知错误',
                'description': '无法解析AI诊断结果',
                'severity': 'warning',
                'suggestions': []
            }
    
    def _parse_recommendation_response(self, response_text: str) -> Dict:
        """解析推荐响应"""
        try:
            match = re.search(r'\{[\s\S]*\}', response_text)
            if match:
                return json.loads(match.group())
            else:
                return json.loads(response_text)
        except json.JSONDecodeError:
            return {
                'next_projects': [],
                'practice_recommendations': [],
                'weak_areas': [],
                'strength_areas': [],
                'learning_path': []
            }


# 单例实例
ai_service = AIServiceManager()

"""
AI相关路由
"""
from flask import Blueprint, request, jsonify
from app.services.ai_service import ai_service

ai_bp = Blueprint('ai', __name__)


@ai_bp.route('/generate', methods=['POST'])
def generate_code():
    """
    自然语言转积木代码
    
    Request Body:
    {
        "description": "让方块前进5步然后右转90度",
        "context": {
            "age": 10,
            "concepts": ["sequence", "loop"]
        }
    }
    
    Response:
    {
        "success": true,
        "data": [...],
        "message": "代码生成成功",
        "confidence": 0.92,
        "processing_time": 2.3
    }
    """
    try:
        data = request.get_json()
        if not data or 'description' not in data:
            return jsonify({
                'success': False,
                'message': '缺少必需的description字段'
            }), 400
        
        description = data['description']
        context = data.get('context', {})
        
        response = ai_service.generate_code(description, context)
        
        return jsonify({
            'success': response.success,
            'data': response.data,
            'message': response.message,
            'confidence': response.confidence,
            'processing_time': response.processing_time
        }), 200 if response.success else 500
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'服务器错误: {str(e)}'
        }), 500


@ai_bp.route('/diagnose', methods=['POST'])
def diagnose_errors():
    """
    错误诊断与修复建议
    
    Request Body:
    {
        "code_blocks": [...],
        "execution_result": {
            "success": false,
            "error": "..."
        }
    }
    
    Response:
    {
        "success": true,
        "data": {
            "error_type": "逻辑错误",
            "description": "存在无限循环风险",
            "suggestions": [...]
        }
    }
    """
    try:
        data = request.get_json()
        if not data:
            return jsonify({
                'success': False,
                'message': '请求体不能为空'
            }), 400
        
        code_blocks = data.get('code_blocks', [])
        execution_result = data.get('execution_result', {})
        
        response = ai_service.diagnose_errors(code_blocks, execution_result)
        
        return jsonify({
            'success': response.success,
            'data': response.data,
            'message': response.message,
            'confidence': response.confidence
        }), 200 if response.success else 500
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'服务器错误: {str(e)}'
        }), 500


@ai_bp.route('/chat', methods=['POST'])
def chat():
    """
    AI对话助手
    
    Request Body:
    {
        "message": "前进积木怎么用？",
        "context": {
            "age": 10,
            "level": "beginner"
        }
    }
    
    Response:
    {
        "success": true,
        "data": "前进积木可以让角色向前移动...",
        "message": "回复成功"
    }
    """
    try:
        data = request.get_json()
        if not data or 'message' not in data:
            return jsonify({
                'success': False,
                'message': '缺少必需的message字段'
            }), 400
        
        message = data['message']
        context = data.get('context', {})
        
        response = ai_service.chat(message, context)
        
        return jsonify({
            'success': response.success,
            'data': response.data,
            'message': response.message,
            'confidence': response.confidence
        }), 200 if response.success else 500
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'服务器错误: {str(e)}'
        }), 500


@ai_bp.route('/complete', methods=['POST'])
def code_complete():
    """
    代码智能补全
    
    Request Body:
    {
        "current_blocks": [...],
        "cursor_position": "end",
        "student_context": {...}
    }
    
    Response:
    {
        "success": true,
        "data": {
            "suggestions": [...],
            "confidence_scores": [...]
        }
    }
    """
    try:
        data = request.get_json()
        current_blocks = data.get('current_blocks', [])
        
        # 基于当前代码上下文生成补全建议
        # 这里可以集成更复杂的补全算法
        suggestions = _generate_completion_suggestions(current_blocks)
        
        return jsonify({
            'success': True,
            'data': {
                'suggestions': suggestions,
                'cursor_context': data.get('cursor_position', 'end')
            },
            'message': '补全建议生成成功'
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'服务器错误: {str(e)}'
        }), 500


def _generate_completion_suggestions(current_blocks: list) -> list:
    """生成代码补全建议"""
    suggestions = []
    
    if not current_blocks:
        # 如果是空代码，建议从事件开始
        suggestions = [
            {'type': 'event_when_flag_clicked', 'reason': '程序入口'},
            {'type': 'motion_move_forward', 'reason': '基础运动'},
        ]
    else:
        last_block = current_blocks[-1] if current_blocks else None
        
        if last_block:
            last_type = last_block.get('type', '')
            
            if last_type.startswith('event'):
                # 事件后面建议运动或控制
                suggestions = [
                    {'type': 'motion_move_forward', 'reason': '继续添加动作'},
                    {'type': 'control_repeat', 'reason': '添加循环'},
                ]
            elif last_type.startswith('motion'):
                # 运动后面建议更多运动或控制
                suggestions = [
                    {'type': 'motion_turn_right', 'reason': '改变方向'},
                    {'type': 'motion_jump', 'reason': '添加跳跃'},
                    {'type': 'control_wait', 'reason': '添加等待'},
                ]
            elif last_type.startswith('control'):
                # 控制积木内建议动作
                suggestions = [
                    {'type': 'motion_move_forward', 'reason': '循环内的动作'},
                    {'type': 'looks_say', 'reason': '添加对话'},
                ]
    
    return suggestions

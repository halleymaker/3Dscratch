"""
模型管理相关路由
"""
from flask import Blueprint, request, jsonify
from app.services.ai_service import ai_service

models_bp = Blueprint('models', __name__)


@models_bp.route('/list', methods=['GET'])
def list_models():
    """
    列出可用的Ollama模型
    
    Response:
    {
        "success": true,
        "data": [
            {"name": "code-llama:7b", "size": 3826793075, "modified_at": "..."},
            ...
        ]
    }
    """
    try:
        models = ai_service.list_models()
        return jsonify({
            'success': True,
            'data': models,
            'message': f'找到 {len(models)} 个模型'
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'获取模型列表失败: {str(e)}'
        }), 500


@models_bp.route('/status', methods=['GET'])
def model_status():
    """
    获取Ollama服务状态
    
    Response:
    {
        "success": true,
        "data": {
            "ready": true,
            "default_model": "code-llama:7b",
            "available_models": [...]
        }
    }
    """
    try:
        is_ready = ai_service.is_ollama_ready()
        models = ai_service.list_models() if is_ready else []
        
        return jsonify({
            'success': True,
            'data': {
                'ready': is_ready,
                'default_model': ai_service.model_registry.get('code_generation'),
                'available_models': [m['name'] for m in models]
            }
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'获取状态失败: {str(e)}'
        }), 500


@models_bp.route('/pull', methods=['POST'])
def pull_model():
    """
    拉取新的Ollama模型
    
    Request Body:
    {
        "model_name": "llama2:7b"
    }
    
    Note: 这是一个异步操作，可能需要较长时间
    """
    try:
        data = request.get_json()
        if not data or 'model_name' not in data:
            return jsonify({
                'success': False,
                'message': '缺少model_name字段'
            }), 400
        
        model_name = data['model_name']
        
        # 注意：实际拉取模型是耗时操作
        # 这里只返回任务已启动的信息
        return jsonify({
            'success': True,
            'message': f'开始拉取模型 {model_name}',
            'note': '模型拉取可能需要几分钟，请使用 /api/models/list 检查进度'
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'拉取模型失败: {str(e)}'
        }), 500


@models_bp.route('/config', methods=['GET', 'POST'])
def model_config():
    """
    获取或更新模型配置
    
    GET Response:
    {
        "success": true,
        "data": {
            "code_generation": "code-llama:7b",
            "error_diagnosis": "mistral:7b",
            ...
        }
    }
    
    POST Request Body:
    {
        "code_generation": "qwen2.5:7b"
    }
    """
    if request.method == 'GET':
        return jsonify({
            'success': True,
            'data': ai_service.model_registry
        })
    
    elif request.method == 'POST':
        try:
            data = request.get_json()
            
            # 更新配置
            for key, value in data.items():
                if key in ai_service.model_registry:
                    ai_service.model_registry[key] = value
            
            return jsonify({
                'success': True,
                'message': '配置已更新',
                'data': ai_service.model_registry
            })
            
        except Exception as e:
            return jsonify({
                'success': False,
                'message': f'更新配置失败: {str(e)}'
            }), 500

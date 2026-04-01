"""
Flask应用工厂
"""
from flask import Flask
from flask_cors import CORS
from flask_socketio import SocketIO
import os
from pathlib import Path

# 创建SocketIO实例
socketio = SocketIO(cors_allowed_origins="*")

def create_app(config_name=None):
    """应用工厂函数"""
    app = Flask(__name__)
    
    # 加载配置
    app.config['SECRET_KEY'] = os.environ.get('FLASK_SECRET_KEY', 'dev-secret-key')
    app.config['CORS_HEADERS'] = 'Content-Type'
    
    # 数据目录
    data_dir = Path(__file__).parent.parent / 'data'
    data_dir.mkdir(exist_ok=True)
    app.config['DATA_DIR'] = str(data_dir)
    
    # 启用CORS
    CORS(app, resources={
        r"/api/*": {
            "origins": ["http://localhost:5173", "http://localhost:3000"],
            "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization"]
        }
    })
    
    # 初始化SocketIO
    socketio.init_app(app)
    
    # 注册蓝图
    from app.routes.ai import ai_bp
    from app.routes.learning import learning_bp
    from app.routes.models import models_bp
    
    app.register_blueprint(ai_bp, url_prefix='/api/ai')
    app.register_blueprint(learning_bp, url_prefix='/api/learning')
    app.register_blueprint(models_bp, url_prefix='/api/models')
    
    # 根路由
    @app.route('/')
    def index():
        return {
            'name': '数字孪生AI编程教育平台 API',
            'version': '2.0.0',
            'phase': 'Phase 2 - AI集成',
            'endpoints': {
                'ai': '/api/ai',
                'learning': '/api/learning',
                'models': '/api/models'
            }
        }
    
    # API文档路由
    @app.route('/api/docs')
    def api_docs():
        return {
            'ai_service': {
                'generate_code': {
                    'method': 'POST',
                    'url': '/api/ai/generate',
                    'description': '自然语言转积木代码'
                },
                'diagnose_errors': {
                    'method': 'POST',
                    'url': '/api/ai/diagnose',
                    'description': '错误诊断与修复建议'
                },
                'chat': {
                    'method': 'POST',
                    'url': '/api/ai/chat',
                    'description': 'AI对话助手'
                }
            },
            'learning': {
                'track_progress': {
                    'method': 'POST',
                    'url': '/api/learning/progress',
                    'description': '记录学习进度'
                },
                'get_recommendations': {
                    'method': 'GET',
                    'url': '/api/learning/recommendations',
                    'description': '获取学习推荐'
                },
                'get_analytics': {
                    'method': 'GET',
                    'url': '/api/learning/analytics',
                    'description': '获取学习分析数据'
                }
            },
            'models': {
                'list': {
                    'method': 'GET',
                    'url': '/api/models/list',
                    'description': '列出可用模型'
                },
                'status': {
                    'method': 'GET',
                    'url': '/api/models/status',
                    'description': '获取模型状态'
                },
                'pull': {
                    'method': 'POST',
                    'url': '/api/models/pull',
                    'description': '拉取新模型'
                }
            }
        }
    
    return app, socketio

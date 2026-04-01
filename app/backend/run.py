#!/usr/bin/env python3
"""
数字孪生AI编程教育平台 - Phase 2 AI服务后端
启动命令: python run.py
"""
import os
import sys
from pathlib import Path

# 添加项目路径
project_root = Path(__file__).parent
sys.path.insert(0, str(project_root))

from app import create_app

def main():
    """主入口函数"""
    app, socketio = create_app()
    
    # 获取配置
    host = os.environ.get('FLASK_HOST', 'localhost')
    port = int(os.environ.get('FLASK_PORT', 5000))
    debug = os.environ.get('FLASK_DEBUG', 'True').lower() == 'true'
    
    print(f"""
╔══════════════════════════════════════════════════════════════╗
║     数字孪生AI编程教育平台 - Phase 2 AI服务                  ║
║                                                              ║
║     服务地址: http://{host}:{port}                          ║
║     调试模式: {debug}                                      ║
║                                                              ║
║     API文档: http://{host}:{port}/api/docs                  ║
╚══════════════════════════════════════════════════════════════╝
    """)
    
    # 启动服务
    socketio.run(
        app,
        host=host,
        port=port,
        debug=debug,
        use_reloader=debug,
        log_output=True
    )

if __name__ == '__main__':
    main()

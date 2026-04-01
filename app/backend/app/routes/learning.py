"""
学习分析相关路由
"""
import json
import os
from datetime import datetime
from pathlib import Path
from flask import Blueprint, request, jsonify

learning_bp = Blueprint('learning', __name__)

# 数据存储路径
DATA_DIR = Path(__file__).parent.parent.parent / 'data' / 'learning'
DATA_DIR.mkdir(parents=True, exist_ok=True)


def get_student_data_path(student_id: str) -> Path:
    """获取学生数据文件路径"""
    return DATA_DIR / f"{student_id}.json"


def load_student_data(student_id: str) -> dict:
    """加载学生学习数据"""
    file_path = get_student_data_path(student_id)
    if file_path.exists():
        with open(file_path, 'r', encoding='utf-8') as f:
            return json.load(f)
    return {
        'student_id': student_id,
        'created_at': datetime.now().isoformat(),
        'projects_completed': 0,
        'concepts_mastered': [],
        'learning_patterns': {
            'preferred_block_types': [],
            'common_errors': [],
            'average_completion_time': 0
        },
        'sessions': []
    }


def save_student_data(student_id: str, data: dict):
    """保存学生学习数据"""
    file_path = get_student_data_path(student_id)
    data['updated_at'] = datetime.now().isoformat()
    with open(file_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


@learning_bp.route('/progress', methods=['POST'])
def track_progress():
    """
    记录学习进度
    
    Request Body:
    {
        "student_id": "student_001",
        "session_data": {
            "project_name": "我的第一个项目",
            "blocks_used": ["motion_move_forward", "control_repeat"],
            "duration": 300,
            "completed": true,
            "errors": []
        }
    }
    """
    try:
        data = request.get_json()
        if not data or 'student_id' not in data:
            return jsonify({
                'success': False,
                'message': '缺少student_id字段'
            }), 400
        
        student_id = data['student_id']
        session_data = data.get('session_data', {})
        
        # 加载现有数据
        student_data = load_student_data(student_id)
        
        # 添加新的会话记录
        session_record = {
            'timestamp': datetime.now().isoformat(),
            **session_data
        }
        student_data['sessions'].append(session_record)
        
        # 更新统计信息
        if session_data.get('completed'):
            student_data['projects_completed'] += 1
        
        # 更新掌握的概念
        blocks_used = session_data.get('blocks_used', [])
        concepts = _extract_concepts_from_blocks(blocks_used)
        for concept in concepts:
            if concept not in student_data['concepts_mastered']:
                student_data['concepts_mastered'].append(concept)
        
        # 更新学习模式
        _update_learning_patterns(student_data, session_data)
        
        # 保存数据
        save_student_data(student_id, student_data)
        
        return jsonify({
            'success': True,
            'message': '学习进度已记录',
            'data': {
                'projects_completed': student_data['projects_completed'],
                'concepts_mastered': student_data['concepts_mastered']
            }
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'记录失败: {str(e)}'
        }), 500


@learning_bp.route('/analytics', methods=['GET'])
def get_analytics():
    """
    获取学习分析数据
    
    Query Parameters:
    - student_id: 学生ID
    
    Response:
    {
        "success": true,
        "data": {
            "basics": 85,
            "logic": 60,
            "creativity": 75,
            "efficiency": 70
        }
    }
    """
    try:
        student_id = request.args.get('student_id')
        if not student_id:
            return jsonify({
                'success': False,
                'message': '缺少student_id参数'
            }), 400
        
        student_data = load_student_data(student_id)
        
        # 计算各项评分
        analytics = _calculate_analytics(student_data)
        
        return jsonify({
            'success': True,
            'data': analytics
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'获取分析失败: {str(e)}'
        }), 500


@learning_bp.route('/recommendations', methods=['GET'])
def get_recommendations():
    """
    获取学习推荐
    
    Query Parameters:
    - student_id: 学生ID
    
    Response:
    {
        "success": true,
        "data": {
            "next_projects": [...],
            "practice_recommendations": [...]
        }
    }
    """
    try:
        student_id = request.args.get('student_id')
        if not student_id:
            return jsonify({
                'success': False,
                'message': '缺少student_id参数'
            }), 400
        
        student_data = load_student_data(student_id)
        
        # 生成推荐
        recommendations = _generate_recommendations(student_data)
        
        return jsonify({
            'success': True,
            'data': recommendations
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'获取推荐失败: {str(e)}'
        }), 500


@learning_bp.route('/profile', methods=['GET'])
def get_profile():
    """
    获取学生学习档案
    
    Query Parameters:
    - student_id: 学生ID
    """
    try:
        student_id = request.args.get('student_id')
        if not student_id:
            return jsonify({
                'success': False,
                'message': '缺少student_id参数'
            }), 400
        
        student_data = load_student_data(student_id)
        
        return jsonify({
            'success': True,
            'data': student_data
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'获取档案失败: {str(e)}'
        }), 500


def _extract_concepts_from_blocks(blocks: list) -> list:
    """从使用的积木中提取概念"""
    concept_map = {
        'motion_': 'sequence',
        'control_repeat': 'loop',
        'control_wait': 'timing',
        'looks_': 'appearance',
        'event_': 'event'
    }
    
    concepts = set()
    for block in blocks:
        block_type = block if isinstance(block, str) else block.get('type', '')
        for prefix, concept in concept_map.items():
            if block_type.startswith(prefix):
                concepts.add(concept)
    
    return list(concepts)


def _update_learning_patterns(student_data: dict, session_data: dict):
    """更新学习模式分析"""
    patterns = student_data.get('learning_patterns', {})
    
    # 更新偏好的积木类型
    blocks_used = session_data.get('blocks_used', [])
    for block in blocks_used:
        block_type = block if isinstance(block, str) else block.get('type', '')
        category = block_type.split('_')[0] if '_' in block_type else 'other'
        if category not in patterns.get('preferred_block_types', []):
            patterns.setdefault('preferred_block_types', []).append(category)
    
    # 更新常见错误
    errors = session_data.get('errors', [])
    for error in errors:
        if error not in patterns.get('common_errors', []):
            patterns.setdefault('common_errors', []).append(error)
    
    # 更新平均完成时间
    duration = session_data.get('duration', 0)
    if duration > 0:
        current_avg = patterns.get('average_completion_time', 0)
        session_count = len(student_data.get('sessions', []))
        if session_count > 0:
            patterns['average_completion_time'] = (
                (current_avg * (session_count - 1) + duration) / session_count
            )
    
    student_data['learning_patterns'] = patterns


def _calculate_analytics(student_data: dict) -> dict:
    """计算学习分析数据"""
    sessions = student_data.get('sessions', [])
    concepts = student_data.get('concepts_mastered', [])
    patterns = student_data.get('learning_patterns', {})
    
    # 基础概念掌握度
    basics_score = min(100, len(concepts) * 20 + 10)
    
    # 逻辑思维能力（基于循环、条件等高级概念）
    logic_concepts = ['loop', 'condition', 'variable']
    logic_count = sum(1 for c in concepts if c in logic_concepts)
    logic_score = min(100, logic_count * 30 + 20)
    
    # 创意表达（基于外观积木使用和项目多样性）
    preferred_types = patterns.get('preferred_block_types', [])
    creativity_score = min(100, len(preferred_types) * 20 + 30)
    
    # 编程效率（基于完成时间和错误率）
    completed_sessions = [s for s in sessions if s.get('completed')]
    total_sessions = len(sessions)
    if total_sessions > 0:
        completion_rate = len(completed_sessions) / total_sessions
        efficiency_score = min(100, int(completion_rate * 100))
    else:
        efficiency_score = 50
    
    return {
        'basics': basics_score,
        'logic': logic_score,
        'creativity': creativity_score,
        'efficiency': efficiency_score,
        'total_sessions': total_sessions,
        'projects_completed': student_data.get('projects_completed', 0),
        'concepts_mastered': concepts
    }


def _generate_recommendations(student_data: dict) -> dict:
    """生成学习推荐"""
    concepts = student_data.get('concepts_mastered', [])
    patterns = student_data.get('learning_patterns', {})
    
    # 下一个项目推荐
    next_projects = []
    if 'sequence' not in concepts:
        next_projects.append({
            'name': '基础移动练习',
            'difficulty': 'beginner',
            'concepts': ['sequence'],
            'reason': '学习基本的顺序执行'
        })
    elif 'loop' not in concepts:
        next_projects.append({
            'name': '重复动作大师',
            'difficulty': 'beginner',
            'concepts': ['loop', 'sequence'],
            'reason': '学习如何重复执行动作'
        })
    else:
        next_projects.append({
            'name': '创意动画制作',
            'difficulty': 'intermediate',
            'concepts': ['loop', 'sequence', 'timing'],
            'reason': '综合运用已学概念'
        })
    
    # 练习建议
    practice_recommendations = []
    common_errors = patterns.get('common_errors', [])
    if 'infinite_loop' in common_errors:
        practice_recommendations.append({
            'type': '错误修复',
            'description': '练习正确设置循环次数',
            'priority': 'high'
        })
    
    if len(concepts) < 3:
        practice_recommendations.append({
            'type': '概念强化',
            'description': '多尝试不同类型的积木',
            'priority': 'medium'
        })
    
    return {
        'next_projects': next_projects,
        'practice_recommendations': practice_recommendations,
        'weak_areas': [c for c in ['loop', 'condition'] if c not in concepts],
        'strength_areas': concepts[:3]
    }

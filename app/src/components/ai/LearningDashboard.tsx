/**
 * 学习分析仪表盘组件
 * 显示学习进度、能力分析和个性化推荐
 */
import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  TrendingUp,
  Target,
  Award,
  Clock,
  BookOpen,
  Star,
  Zap,
  BarChart3,
  Lightbulb,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';
import { useAI, useAIActions } from '@/store/useStore';
import { aiService } from '@/services/ai/aiService';
import { cn } from '@/lib/utils';
import type { LearningAnalytics, LearningRecommendation } from '@/services/ai/types';

// 模拟学习数据（实际应从后端获取）
const generateMockAnalytics = (): LearningAnalytics => ({
  basics: 85,
  logic: 60,
  creativity: 75,
  efficiency: 70,
  total_sessions: 12,
  projects_completed: 8,
  concepts_mastered: ['sequence', 'loop', 'event'],
});

const generateMockRecommendations = (): LearningRecommendation => ({
  next_projects: [
    {
      name: '迷宫探险',
      difficulty: 'intermediate',
      concepts: ['loop', 'condition'],
      reason: '巩固循环和条件判断概念',
    },
    {
      name: '动画制作入门',
      difficulty: 'beginner',
      concepts: ['timing', 'sequence'],
      reason: '学习时间控制和顺序执行',
    },
  ],
  practice_recommendations: [
    {
      type: '概念强化',
      description: '多练习嵌套循环的使用',
      priority: 'high',
    },
    {
      type: '创意挑战',
      description: '尝试使用更多外观积木',
      priority: 'medium',
    },
  ],
  weak_areas: ['condition', 'variable'],
  strength_areas: ['sequence', 'loop'],
});

interface LearningDashboardProps {
  studentId?: string;
  onClose?: () => void;
}

export const LearningDashboard: React.FC<LearningDashboardProps> = ({
  studentId = 'student_001',
  onClose,
}) => {
  const { learning } = useAI();
  const { setAnalytics, setRecommendations, setLearningLoading } = useAIActions();

  const [activeTab, setActiveTab] = useState('overview');

  // 加载学习数据
  useEffect(() => {
    const loadData = async () => {
      setLearningLoading(true);

      try {
        // 尝试从后端获取数据
        const analyticsResponse = await aiService.learning.getAnalytics(studentId);
        const recommendationsResponse = await aiService.learning.getRecommendations(studentId);

        if (analyticsResponse.success) {
          setAnalytics(analyticsResponse.data);
        } else {
          // 使用模拟数据
          setAnalytics(generateMockAnalytics());
        }

        if (recommendationsResponse.success) {
          setRecommendations(recommendationsResponse.data);
        } else {
          // 使用模拟数据
          setRecommendations(generateMockRecommendations());
        }
      } catch (error) {
        // 使用模拟数据
        setAnalytics(generateMockAnalytics());
        setRecommendations(generateMockRecommendations());
      } finally {
        setLearningLoading(false);
      }
    };

    loadData();
  }, [studentId, setAnalytics, setRecommendations, setLearningLoading]);

  const analytics = learning.analytics || generateMockAnalytics();
  const recommendations = learning.recommendations || generateMockRecommendations();

  // 能力雷达图数据
  const radarData = [
    { subject: '基础概念', A: analytics.basics, fullMark: 100 },
    { subject: '逻辑思维', A: analytics.logic, fullMark: 100 },
    { subject: '创意表达', A: analytics.creativity, fullMark: 100 },
    { subject: '编程效率', A: analytics.efficiency, fullMark: 100 },
  ];

  // 积木使用统计（模拟数据）
  const blockUsageData = [
    { name: '运动', count: 45, color: '#3b82f6' },
    { name: '控制', count: 28, color: '#eab308' },
    { name: '外观', count: 15, color: '#a855f7' },
    { name: '事件', count: 12, color: '#d97706' },
  ];

  // 难度标签
  const difficultyLabels: Record<string, { text: string; color: string }> = {
    beginner: { text: '入门', color: 'text-green-400 bg-green-500/10' },
    intermediate: { text: '进阶', color: 'text-yellow-400 bg-yellow-500/10' },
    advanced: { text: '挑战', color: 'text-red-400 bg-red-500/10' },
  };

  // 优先级标签
  const priorityLabels: Record<string, { text: string; color: string }> = {
    high: { text: '高', color: 'text-red-400 bg-red-500/10' },
    medium: { text: '中', color: 'text-yellow-400 bg-yellow-500/10' },
    low: { text: '低', color: 'text-blue-400 bg-blue-500/10' },
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: '100%' }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: '100%' }}
      className="fixed right-0 top-16 bottom-0 w-[480px] bg-slate-800 border-l border-slate-700 z-40 flex flex-col shadow-2xl"
    >
      {/* 头部 */}
      <div className="flex items-center justify-between p-4 border-b border-slate-700 bg-slate-800/95 backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
            <BarChart3 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-100">学习分析</h3>
            <p className="text-xs text-slate-400">个性化学习进度追踪</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="w-5 h-5 text-slate-400" />
        </Button>
      </div>

      {/* 标签页 */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <TabsList className="mx-4 mt-4 grid w-auto grid-cols-3 bg-slate-700/50">
          <TabsTrigger value="overview">概览</TabsTrigger>
          <TabsTrigger value="skills">能力分析</TabsTrigger>
          <TabsTrigger value="recommendations">推荐</TabsTrigger>
        </TabsList>

        <ScrollArea className="flex-1">
          {/* 概览标签 */}
          <TabsContent value="overview" className="m-0 p-4 space-y-4">
            {/* 统计卡片 */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-700/50 rounded-xl p-4">
                <div className="flex items-center gap-2 text-slate-400 mb-2">
                  <BookOpen className="w-4 h-4" />
                  <span className="text-sm">已完成项目</span>
                </div>
                <p className="text-2xl font-bold text-slate-100">
                  {analytics.projects_completed}
                </p>
              </div>
              <div className="bg-slate-700/50 rounded-xl p-4">
                <div className="flex items-center gap-2 text-slate-400 mb-2">
                  <Clock className="w-4 h-4" />
                  <span className="text-sm">学习时长</span>
                </div>
                <p className="text-2xl font-bold text-slate-100">
                  {analytics.total_sessions * 15}分钟
                </p>
              </div>
            </div>

            {/* 概念掌握 */}
            <div className="bg-slate-700/30 rounded-xl p-4">
              <h4 className="text-sm font-medium text-slate-200 mb-3 flex items-center gap-2">
                <Award className="w-4 h-4 text-yellow-400" />
                已掌握概念
              </h4>
              <div className="flex flex-wrap gap-2">
                {analytics.concepts_mastered.map((concept) => (
                  <span
                    key={concept}
                    className="px-3 py-1 bg-green-500/10 text-green-400 rounded-full text-sm"
                  >
                    {concept === 'sequence' && '顺序执行'}
                    {concept === 'loop' && '循环'}
                    {concept === 'event' && '事件'}
                    {concept === 'condition' && '条件判断'}
                    {concept === 'variable' && '变量'}
                    {!['sequence', 'loop', 'event', 'condition', 'variable'].includes(concept) && concept}
                  </span>
                ))}
              </div>
            </div>

            {/* 积木使用统计 */}
            <div className="bg-slate-700/30 rounded-xl p-4">
              <h4 className="text-sm font-medium text-slate-200 mb-3">积木使用分布</h4>
              <div className="h-40">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={blockUsageData} layout="vertical">
                    <XAxis type="number" hide />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={50}
                      tick={{ fill: '#94a3b8', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        border: '1px solid #334155',
                        borderRadius: '8px',
                      }}
                      labelStyle={{ color: '#e2e8f0' }}
                    />
                    <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                      {blockUsageData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </TabsContent>

          {/* 能力分析标签 */}
          <TabsContent value="skills" className="m-0 p-4 space-y-4">
            {/* 雷达图 */}
            <div className="bg-slate-700/30 rounded-xl p-4">
              <h4 className="text-sm font-medium text-slate-200 mb-3 text-center">
                能力雷达图
              </h4>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                    <PolarGrid stroke="#334155" />
                    <PolarAngleAxis
                      dataKey="subject"
                      tick={{ fill: '#94a3b8', fontSize: 12 }}
                    />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} />
                    <Radar
                      name="能力值"
                      dataKey="A"
                      stroke="#8b5cf6"
                      strokeWidth={2}
                      fill="#8b5cf6"
                      fillOpacity={0.3}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        border: '1px solid #334155',
                        borderRadius: '8px',
                      }}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 各项能力进度 */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-slate-200">详细评分</h4>
              {[
                { label: '基础概念掌握', value: analytics.basics, icon: BookOpen },
                { label: '逻辑思维能力', value: analytics.logic, icon: Target },
                { label: '创意表达能力', value: analytics.creativity, icon: Zap },
                { label: '编程效率', value: analytics.efficiency, icon: TrendingUp },
              ].map((item) => (
                <div key={item.label} className="bg-slate-700/30 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <item.icon className="w-4 h-4 text-slate-400" />
                      <span className="text-sm text-slate-300">{item.label}</span>
                    </div>
                    <span className="text-sm font-medium text-slate-200">
                      {item.value}分
                    </span>
                  </div>
                  <Progress value={item.value} className="h-2" />
                </div>
              ))}
            </div>

            {/* 优劣势分析 */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-green-500/5 border border-green-500/20 rounded-xl p-3">
                <h5 className="text-sm font-medium text-green-400 mb-2 flex items-center gap-1">
                  <Star className="w-3 h-3" />
                  优势领域
                </h5>
                <ul className="space-y-1">
                  {recommendations.strength_areas.map((area) => (
                    <li key={area} className="text-xs text-slate-400">
                      • {area === 'sequence' ? '顺序执行' : area === 'loop' ? '循环' : area}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-3">
                <h5 className="text-sm font-medium text-red-400 mb-2 flex items-center gap-1">
                  <Target className="w-3 h-3" />
                  待提升
                </h5>
                <ul className="space-y-1">
                  {recommendations.weak_areas.map((area) => (
                    <li key={area} className="text-xs text-slate-400">
                      • {area === 'condition' ? '条件判断' : area === 'variable' ? '变量' : area}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </TabsContent>

          {/* 推荐标签 */}
          <TabsContent value="recommendations" className="m-0 p-4 space-y-4">
            {/* 下一个项目推荐 */}
            <div>
              <h4 className="text-sm font-medium text-slate-200 mb-3 flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-yellow-400" />
                推荐项目
              </h4>
              <div className="space-y-3">
                {recommendations.next_projects.map((project, index) => {
                  const difficulty = difficultyLabels[project.difficulty];
                  return (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="bg-slate-700/30 rounded-xl p-4 hover:bg-slate-700/50 transition-colors cursor-pointer group"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <h5 className="font-medium text-slate-100 group-hover:text-blue-400 transition-colors">
                          {project.name}
                        </h5>
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded text-xs',
                            difficulty.color
                          )}
                        >
                          {difficulty.text}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mb-2">{project.reason}</p>
                      <div className="flex items-center gap-2">
                        {project.concepts.map((concept) => (
                          <span
                            key={concept}
                            className="px-2 py-0.5 bg-slate-600/50 text-slate-300 rounded text-xs"
                          >
                            {concept === 'loop'
                              ? '循环'
                              : concept === 'condition'
                              ? '条件'
                              : concept === 'sequence'
                              ? '顺序'
                              : concept === 'timing'
                              ? '时间'
                              : concept === 'event'
                              ? '事件'
                              : concept}
                          </span>
                        ))}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* 练习建议 */}
            <div>
              <h4 className="text-sm font-medium text-slate-200 mb-3 flex items-center gap-2">
                <Target className="w-4 h-4 text-purple-400" />
                练习建议
              </h4>
              <div className="space-y-2">
                {recommendations.practice_recommendations.map((rec, index) => {
                  const priority = priorityLabels[rec.priority];
                  return (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 bg-slate-700/30 rounded-lg"
                    >
                      <div>
                        <p className="text-sm text-slate-200">{rec.type}</p>
                        <p className="text-xs text-slate-400">{rec.description}</p>
                      </div>
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded text-xs',
                          priority.color
                        )}
                      >
                        {priority.text}优先级
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </TabsContent>
        </ScrollArea>
      </Tabs>
    </motion.div>
  );
};

export default LearningDashboard;

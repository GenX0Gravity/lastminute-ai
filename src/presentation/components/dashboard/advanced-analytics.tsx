'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  BarChart2, Flame, TrendingUp, Calendar, Clock, CheckCircle2, 
  AlertCircle, ShieldAlert, Sparkles, Zap, Award, Compass 
} from 'lucide-react';
import { useTasks } from '../../../application/hooks/use-tasks-query';
import { useCommitments } from '../../../application/hooks/use-commitments-query';
import { useAuthStore } from '../../../application/stores/use-auth-store';
import { GlassCard } from '../glass/glass-card';

export function AdvancedAnalytics() {
  const { user } = useAuthStore();
  const { data: tasks = [] } = useTasks(user?.uid);
  const { data: commitments = [] } = useCommitments(user?.uid);

  // Tab state
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'trends' | 'workload'>('overview');

  // Compute Core Metrics
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const activeTasks = totalTasks - completedTasks;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 100;
  
  const overdueTasks = tasks.filter(
    (t) => t.status !== 'completed' && new Date(t.deadline) < new Date()
  ).length;

  // Mock Focus block hours (accumulated focus sessions)
  const focusMinutes = 480; // 8 hours of focus
  const focusHours = (focusMinutes / 60).toFixed(1);

  // Mock Habit Consistency score
  const habitConsistency = 82;

  // Calculate Burnout Index (based on active volume, high difficulty tasks, and overdue items)
  const calculateBurnout = () => {
    if (activeTasks === 0) return 10;
    const highDifficultyCount = tasks.filter((t) => t.difficulty === 'hard' && t.status !== 'completed').length;
    const rawScore = (activeTasks * 5) + (overdueTasks * 20) + (highDifficultyCount * 15);
    return Math.min(100, Math.max(5, rawScore));
  };

  const burnoutIndex = calculateBurnout();

  // Group task workload by Category
  const getWorkloadCategories = () => {
    const categories: Record<string, number> = { Work: 0, Study: 0, Health: 0, General: 0 };
    tasks.forEach((t) => {
      const cat = t.category || 'General';
      if (categories[cat] !== undefined) {
        categories[cat]++;
      } else {
        categories['General']++;
      }
    });
    return Object.entries(categories);
  };

  const workloadCategories = getWorkloadCategories();
  const maxCategoryCount = Math.max(...workloadCategories.map(([_, count]) => count), 1);

  // Group task distribution by Energy Levels
  const getEnergyDistribution = () => {
    const energy: Record<string, number> = { high: 0, medium: 0, low: 0 };
    tasks.forEach((t) => {
      const e = t.energyLevel || 'medium';
      if (energy[e] !== undefined) {
        energy[e]++;
      }
    });
    return Object.entries(energy);
  };

  const energyDistribution = getEnergyDistribution();

  // SVG parameters for Burnout gauge
  const radius = 40;
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (burnoutIndex / 100) * circumference;

  // Get color for Burnout Gauge
  const getBurnoutColor = (score: number) => {
    if (score >= 70) return 'stroke-rose-500';
    if (score >= 40) return 'stroke-amber-500';
    return 'stroke-emerald-500';
  };

  return (
    <div className="space-y-6 text-left">
      
      {/* Sub navigation bar */}
      <div className="flex justify-between items-center border-b border-black/5 dark:border-white/5 pb-3">
        <div className="flex gap-2">
          {(['overview', 'trends', 'workload'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveSubTab(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                activeSubTab === tab
                  ? 'bg-accent text-accent-foreground shadow-sm shadow-accent/25'
                  : 'hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 text-accent text-xs font-bold">
          <Sparkles className="w-4 h-4 animate-pulse-slow" />
          <span>Interactive Visual Insights</span>
        </div>
      </div>

      {/* Render subtabs */}
      {activeSubTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Burnout Index Gauge */}
          <GlassCard className="p-6 flex flex-col items-center justify-center text-center space-y-4">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1 justify-center">
                <Flame className="w-3.5 h-3.5 text-rose-500 animate-pulse-slow" />
                Burnout Risk Index
              </span>
              <h4 className="text-xs font-bold text-foreground">Stress & Complexity Ratio</h4>
            </div>

            <div className="relative w-24 h-24 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="48" cy="48" r={radius} className="stroke-black/5 dark:stroke-white/5 fill-transparent" strokeWidth={strokeWidth} />
                <motion.circle
                  cx="48"
                  cy="48"
                  r={radius}
                  className={`fill-transparent transition-all ${getBurnoutColor(burnoutIndex)}`}
                  strokeWidth={strokeWidth}
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-lg font-black">{burnoutIndex}%</span>
                <span className="text-[7px] font-bold text-muted-foreground uppercase">Risk</span>
              </div>
            </div>

            <div className="text-[10px] text-muted-foreground leading-relaxed max-w-[200px]">
              {burnoutIndex >= 70
                ? 'High danger! Overdue loads or high complexity is straining your schedule. Delegate tasks immediately.'
                : burnoutIndex >= 40
                ? 'Moderate workload stress. Schedule focus breaks and avoid piling extra high-priority tasks.'
                : 'Workload is highly optimized. You have sufficient timeline bandwidth.'}
            </div>
          </GlassCard>

          {/* Productivity & Focus stats */}
          <GlassCard className="p-6 space-y-5">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-accent" />
                Focus Duration & Habits
              </span>
              <h4 className="text-xs font-bold text-foreground font-semibold">Routine Performance Summary</h4>
            </div>

            <div className="space-y-4">
              
              {/* Focus Hours row */}
              <div className="flex justify-between items-center p-3 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5">
                <div>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase block">Focus Sessions</span>
                  <span className="text-sm font-extrabold text-foreground">{focusHours} hrs completed</span>
                </div>
                <div className="p-2 rounded-xl bg-accent/15 text-accent">
                  <Clock className="w-4 h-4" />
                </div>
              </div>

              {/* Habit consistency row */}
              <div className="flex justify-between items-center p-3 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5">
                <div>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase block">Habit Consistency</span>
                  <span className="text-sm font-extrabold text-foreground">{habitConsistency}% adherence</span>
                </div>
                <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-500">
                  <Award className="w-4 h-4" />
                </div>
              </div>

            </div>
          </GlassCard>

          {/* Task Completion Ratios */}
          <GlassCard className="p-6 space-y-5">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                Task Completion Metrics
              </span>
              <h4 className="text-xs font-bold text-foreground">Completion Rate & Overdues</h4>
            </div>

            <div className="space-y-3.5">
              
              {/* Completed Ratio */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-bold text-muted-foreground uppercase">
                  <span>Rate: {completionRate}%</span>
                  <span>{completedTasks}/{totalTasks} tasks</span>
                </div>
                <div className="h-2 w-full bg-black/5 dark:bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500" style={{ width: `${completionRate}%` }} />
                </div>
              </div>

              {/* Overdue alert */}
              <div className="p-3 rounded-2xl bg-rose-500/5 border border-rose-500/10 flex items-center gap-3 text-rose-500 text-xs">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <div>
                  <span className="font-extrabold block">{overdueTasks} Missed Deadlines</span>
                  <span className="text-[10px] text-muted-foreground block mt-0.5">Tasks currently past their due dates.</span>
                </div>
              </div>

            </div>
          </GlassCard>

        </div>
      )}

      {activeSubTab === 'trends' && (
        <GlassCard className="p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-black/5 dark:border-white/5 pb-3">
            <div>
              <h4 className="text-xs font-bold text-foreground">Task Completion vs Missed Deadlines Trends</h4>
              <p className="text-[8px] text-muted-foreground uppercase tracking-wider">Historical curve representation (Last 7 Days)</p>
            </div>
            
            <div className="flex items-center gap-4 text-[9px] font-bold text-muted-foreground uppercase">
              <span className="flex items-center gap-1">
                <span className="inline-block w-2.5 h-0.5 bg-emerald-500" />
                <span>Completed Tasks</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block w-2.5 h-0.5 bg-rose-500" />
                <span>Missed Deadlines</span>
              </span>
            </div>
          </div>

          {/* Premium Custom SVG Area Chart */}
          <div className="relative w-full h-48">
            <svg viewBox="0 0 500 150" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="missedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              <line x1="50" y1="20" x2="450" y2="20" className="stroke-black/5 dark:stroke-white/5" strokeDasharray="4 4" />
              <line x1="50" y1="70" x2="450" y2="70" className="stroke-black/5 dark:stroke-white/5" strokeDasharray="4 4" />
              <line x1="50" y1="120" x2="450" y2="120" className="stroke-black/5 dark:stroke-white/5" strokeDasharray="4 4" />

              {/* Area filled paths */}
              <path d="M 50 120 Q 116 90, 183 70 T 316 80 T 450 40 L 450 120 L 50 120 Z" fill="url(#completedGrad)" />
              <path d="M 50 120 Q 116 110, 183 115 T 316 100 T 450 110 L 450 120 L 50 120 Z" fill="url(#missedGrad)" />

              {/* Line paths */}
              <path
                d="M 50 120 Q 116 90, 183 70 T 316 80 T 450 40"
                fill="none"
                className="stroke-emerald-500"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d="M 50 120 Q 116 110, 183 115 T 316 100 T 450 110"
                fill="none"
                className="stroke-rose-500"
                strokeWidth="2"
                strokeLinecap="round"
              />

              {/* Dots on nodes */}
              <circle cx="183" cy="70" r="4.5" className="fill-emerald-500 stroke-background" strokeWidth="1.5" />
              <circle cx="316" cy="80" r="4.5" className="fill-emerald-500 stroke-background" strokeWidth="1.5" />
              <circle cx="450" cy="40" r="4.5" className="fill-emerald-500 stroke-background" strokeWidth="1.5" />

              <circle cx="183" cy="115" r="4" className="fill-rose-500 stroke-background" strokeWidth="1.5" />
              <circle cx="316" cy="100" r="4" className="fill-rose-500 stroke-background" strokeWidth="1.5" />
              <circle cx="450" cy="110" r="4" className="fill-rose-500 stroke-background" strokeWidth="1.5" />
            </svg>

            {/* X-Axis labels */}
            <div className="flex justify-between px-8 text-[8px] font-bold text-muted-foreground uppercase mt-2">
              <span>Mon</span>
              <span>Tue</span>
              <span>Wed</span>
              <span>Thu</span>
              <span>Fri</span>
              <span>Sat</span>
              <span>Sun</span>
            </div>
          </div>
        </GlassCard>
      )}

      {activeSubTab === 'workload' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Workload Distribution */}
          <GlassCard className="p-6 space-y-4">
            <div className="border-b border-black/5 dark:border-white/5 pb-2">
              <h4 className="text-xs font-bold text-foreground">Task Category Workload Distribution</h4>
              <p className="text-[8px] text-muted-foreground uppercase mt-0.5">Active tasks classified by category type</p>
            </div>

            <div className="space-y-4 pt-1">
              {workloadCategories.map(([cat, count]) => {
                const percent = Math.round((count / maxCategoryCount) * 100);
                return (
                  <div key={cat} className="space-y-1 text-xs">
                    <div className="flex justify-between font-bold text-foreground text-[10px]">
                      <span>{cat}</span>
                      <span className="text-muted-foreground font-medium">{count} tasks ({percent}%)</span>
                    </div>
                    <div className="h-2 w-full bg-black/5 dark:bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full bg-accent" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassCard>

          {/* Energy Usage Profile */}
          <GlassCard className="p-6 space-y-4">
            <div className="border-b border-black/5 dark:border-white/5 pb-2">
              <h4 className="text-xs font-bold text-foreground">Energy Demand Profile</h4>
              <p className="text-[8px] text-muted-foreground uppercase mt-0.5">Task distribution matching user focus energies</p>
            </div>

            <div className="space-y-4 pt-1">
              {energyDistribution.map(([level, count]) => (
                <div key={level} className="flex justify-between items-center p-3 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5">
                  <div className="flex items-center gap-2 text-xs">
                    <Zap className={`w-4 h-4 ${
                      level === 'high' ? 'text-rose-500 fill-rose-500' : level === 'medium' ? 'text-amber-500 fill-amber-500' : 'text-emerald-500 fill-emerald-500'
                    }`} />
                    <span className="font-bold text-foreground uppercase text-[10px] tracking-wider">{level} energy</span>
                  </div>

                  <span className="text-xs font-extrabold text-foreground">{count} active tasks</span>
                </div>
              ))}
            </div>
          </GlassCard>

        </div>
      )}

    </div>
  );
}

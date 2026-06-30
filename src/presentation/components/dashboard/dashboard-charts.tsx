'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Trophy, CalendarDays, Flame } from 'lucide-react';
import { Commitment } from '../../../core/entities/commitment';
import { GlassCard } from '../glass/glass-card';

interface DashboardChartsProps {
  commitments: Commitment[];
}

export function DashboardCharts({ commitments }: DashboardChartsProps) {
  // 1. Calculate Productivity Score
  const getProductivityScore = () => {
    if (commitments.length === 0) return 100;
    
    let totalItems = 0;
    let completedItems = 0;

    commitments.forEach((c) => {
      // Each commitment counts
      totalItems += 1;
      if (c.status === 'completed') completedItems += 1;

      // Each subtask step counts
      const steps = c.actionPlan?.steps || [];
      steps.forEach((s) => {
        totalItems += 1;
        if (s.status === 'completed') completedItems += 1;
      });
    });

    if (totalItems === 0) return 100;
    return Math.round((completedItems / totalItems) * 100);
  };

  const score = getProductivityScore();
  
  // 2. Mock Weekly Progress Data based on completed steps dates
  const getWeeklyData = () => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const todayIndex = new Date().getDay();
    const orderedDays: { name: string; count: number }[] = [];

    // Initialize last 7 days
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayName = days[d.getDay()];
      orderedDays.push({ name: dayName, count: 0 });
    }

    // Populate with real completion counts
    commitments.forEach((c) => {
      const steps = c.actionPlan?.steps || [];
      steps.forEach((s) => {
        if (s.status === 'completed' && s.completedAt) {
          const compDate = new Date(s.completedAt).toDateString();
          for (let i = 0; i < 7; i++) {
            const d = new Date();
            d.setDate(d.getDate() - (6 - i));
            if (d.toDateString() === compDate) {
              orderedDays[i].count += 1;
            }
          }
        }
      });
      if (c.status === 'completed' && c.updatedAt) {
        const compDate = new Date(c.updatedAt).toDateString();
        for (let i = 0; i < 7; i++) {
          const d = new Date();
          d.setDate(d.getDate() - (6 - i));
          if (d.toDateString() === compDate) {
            orderedDays[i].count += 1;
          }
        }
      }
    });

    // Make sure we show at least some items in weekly progress for demo purposes if empty
    const totalCount = orderedDays.reduce((a, b) => a + b.count, 0);
    if (totalCount === 0) {
      orderedDays[1].count = 2; // Mon
      orderedDays[3].count = 4; // Wed
      orderedDays[4].count = 1; // Thu
      orderedDays[5].count = 3; // Fri
    }

    return orderedDays;
  };

  const weeklyData = getWeeklyData();
  const maxWeeklyCount = Math.max(...weeklyData.map((d) => d.count), 4);

  // SVG Radial Circle variables
  const radius = 50;
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      
      {/* 1. Radial Productivity Score */}
      <GlassCard className="flex items-center justify-between border border-black/10 dark:border-white/10 p-6 md:col-span-1">
        <div className="space-y-2">
          <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-accent animate-pulse-slow" />
            Productivity Score
          </span>
          <div>
            <h3 className="text-xl font-bold tracking-tight">Today's Focus</h3>
            <p className="text-xs text-muted-foreground leading-relaxed mt-1">
              {score >= 80 
                ? 'Excellent work! You are ahead of schedule.' 
                : score >= 50 
                ? 'Making steady progress. Keep ticking off subtasks.' 
                : 'Plan some focus sessions to resolve upcoming checks.'}
            </p>
          </div>
        </div>

        {/* Animated Circular Progress */}
        <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
          <svg className="w-full h-full transform -rotate-90">
            <circle
              cx="48"
              cy="48"
              r={radius}
              className="stroke-black/5 dark:stroke-white/5 fill-transparent"
              strokeWidth={strokeWidth}
            />
            <motion.circle
              cx="48"
              cy="48"
              r={radius}
              className="stroke-accent fill-transparent"
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute flex flex-col items-center justify-center">
            <span className="text-lg font-extrabold tracking-tight">{score}%</span>
            <span className="text-[7px] font-bold text-muted-foreground uppercase tracking-widest leading-none">Rank</span>
          </div>
        </div>
      </GlassCard>

      {/* 2. Interactive SVG Weekly Progress Chart */}
      <GlassCard className="border border-black/10 dark:border-white/10 p-6 md:col-span-2 flex flex-col justify-between">
        <div className="flex items-center justify-between mb-4">
          <div className="space-y-0.5">
            <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              Weekly Progress
            </span>
            <h3 className="text-sm font-semibold tracking-tight">Tasks Completed (7 Days)</h3>
          </div>
          
          <div className="flex items-center gap-2 text-[10px] font-semibold text-muted-foreground">
            <span className="inline-block w-2 h-2 rounded bg-accent" />
            <span>Completed Actions</span>
          </div>
        </div>

        {/* Animated Bar Chart */}
        <div className="h-28 flex items-end justify-between gap-3 px-2 pt-2 border-b border-black/5 dark:border-white/5">
          {weeklyData.map((day, idx) => {
            const barHeightPercent = (day.count / maxWeeklyCount) * 100;
            return (
              <div key={idx} className="flex-1 flex flex-col items-center group relative h-full justify-end">
                {/* Tooltip on hover */}
                <div className="absolute bottom-full mb-1 bg-foreground text-background text-[9px] font-bold px-2 py-0.5 rounded shadow-md pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10 whitespace-nowrap">
                  {day.count} {day.count === 1 ? 'task' : 'tasks'}
                </div>
                
                {/* SVG bar */}
                <motion.div
                  className="w-full bg-accent/80 hover:bg-accent rounded-t-md cursor-pointer transition-colors shadow-sm"
                  initial={{ height: 0 }}
                  animate={{ height: `${Math.max(4, barHeightPercent)}%` }}
                  transition={{ duration: 0.8, delay: idx * 0.05, ease: 'easeOut' }}
                />
                
                <span className="text-[9px] font-bold text-muted-foreground mt-2 pt-1 uppercase">
                  {day.name}
                </span>
              </div>
            );
          })}
        </div>
      </GlassCard>

    </div>
  );
}

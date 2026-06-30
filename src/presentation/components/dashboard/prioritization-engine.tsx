'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, BrainCircuit, AlertCircle, Info, ChevronRight, CheckSquare, 
  HelpCircle, Eye, RefreshCw, Flame, Target, Compass, Ban
} from 'lucide-react';
import { Task, TaskStatus } from '../../../core/entities/task';
import { Commitment } from '../../../core/entities/commitment';
import { AppUser } from '../../../application/stores/use-auth-store';
import { usePrioritizeTasks } from '../../../application/hooks/use-tasks-query';
import { GlassCard } from '../glass/glass-card';

interface PrioritizationEngineProps {
  tasks: Task[];
  commitments: Commitment[];
  user: AppUser;
  onSelectTask: (task: Task) => void;
}

export function PrioritizationEngine({ tasks, commitments, user, onSelectTask }: PrioritizationEngineProps) {
  const prioritizeMutation = usePrioritizeTasks();
  const [selectedReasoningTaskId, setSelectedReasoningTaskId] = useState<string | null>(null);

  // Group tasks by Eisenhower Quadrant
  const getTasksByQuadrant = () => {
    const q1: Task[] = []; // Critical (Q1)
    const q2: Task[] = []; // Important (Q2)
    const q3: Task[] = []; // Can Wait / Delegate (Q3)
    const q4: Task[] = []; // Eliminate (Q4)
    const unclassified: Task[] = [];

    tasks.forEach((t) => {
      if (t.status === 'completed') return; // Only prioritize active tasks
      
      const q = t.aiEstimates?.quadrant;
      if (q === 'q1') q1.push(t);
      else if (q === 'q2') q2.push(t);
      else if (q === 'q3') q3.push(t);
      else if (q === 'q4') q4.push(t);
      else {
        // Run heuristics for default values if not prioritized yet
        const diffMs = new Date(t.deadline).getTime() - new Date().getTime();
        const diffDays = diffMs / (1000 * 60 * 60 * 24);
        const isUrgent = diffDays <= 2;
        const isImportant = t.priority === 'high' || t.difficulty === 'hard';

        if (isUrgent && isImportant) q1.push(t);
        else if (!isUrgent && isImportant) q2.push(t);
        else if (isUrgent && !isImportant) q3.push(t);
        else q4.push(t);
      }
    });

    // Sort each array by priorityScore or deadline
    const sortByScore = (arr: Task[]) => 
      arr.sort((a, b) => (b.aiEstimates?.priorityScore || 0) - (a.aiEstimates?.priorityScore || 0));

    return {
      q1: sortByScore(q1),
      q2: sortByScore(q2),
      q3: sortByScore(q3),
      q4: sortByScore(q4),
    };
  };

  const { q1, q2, q3, q4 } = getTasksByQuadrant();

  const handleRunPrioritization = async () => {
    try {
      await prioritizeMutation.mutateAsync({
        userId: user.uid,
        tasks,
        commitments,
        onboarding: user.onboarding,
      });
    } catch (e) {
      console.error(e);
    }
  };

  const QUADRANTS = [
    {
      id: 'q1',
      title: 'Critical (Q1)',
      subtitle: 'Urgent & Important (Do First)',
      color: 'border-rose-500/20 bg-rose-500/5',
      badgeColor: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
      icon: Flame,
      tasks: q1,
    },
    {
      id: 'q2',
      title: 'Important (Q2)',
      subtitle: 'Not Urgent & Important (Plan)',
      color: 'border-purple-500/20 bg-purple-500/5',
      badgeColor: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
      icon: Target,
      tasks: q2,
    },
    {
      id: 'q3',
      title: 'Can Wait / Delegate (Q3)',
      subtitle: 'Urgent & Not Important (Schedule)',
      color: 'border-blue-500/20 bg-blue-500/5',
      badgeColor: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
      icon: Compass,
      tasks: q3,
    },
    {
      id: 'q4',
      title: 'Eliminate / Avoid (Q4)',
      subtitle: 'Not Urgent & Not Important (Drop)',
      color: 'border-slate-500/20 bg-slate-500/5',
      badgeColor: 'bg-slate-500/10 text-slate-500 border-slate-500/20',
      icon: Ban,
      tasks: q4,
    },
  ];

  return (
    <div className="space-y-6">
      
      {/* Engine trigger bar */}
      <GlassCard className="border border-black/10 dark:border-white/10 p-5 flex flex-col sm:flex-row justify-between items-center gap-4 text-left">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-accent font-bold text-sm">
            <BrainCircuit className="w-4 h-4 animate-pulse-slow" />
            <span>AI Eisenhower Prioritization Engine</span>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed max-w-xl">
            Automatically categorizes and reorders your checklist items into the 4 Eisenhower Quadrants by analyzing deadlines, personal working hours, focus style and task difficulty.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRunPrioritization}
          disabled={prioritizeMutation.isPending || tasks.length === 0}
          className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-accent text-accent-foreground text-xs font-semibold hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(99,102,241,0.2)] shrink-0"
        >
          {prioritizeMutation.isPending ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Prioritizing Tasks...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Analyze & Prioritize Matrix</span>
            </>
          )}
        </button>
      </GlassCard>

      {/* Eisenhower Matrix 2x2 Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {QUADRANTS.map((quad) => (
          <div
            key={quad.id}
            className={`glass-panel p-5 rounded-2xl border ${quad.color} flex flex-col min-h-[320px] text-left`}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3.5 border-b border-black/5 dark:border-white/5 mb-4">
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${quad.badgeColor}`}>
                  <quad.icon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-extrabold tracking-tight">{quad.title}</h3>
                  <span className="text-[9px] text-muted-foreground font-semibold leading-none">{quad.subtitle}</span>
                </div>
              </div>

              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/5 text-muted-foreground">
                {quad.tasks.length} active
              </span>
            </div>

            {/* Tasks inside quadrant */}
            <div className="flex-1 space-y-3 overflow-y-auto max-h-[380px] pr-0.5">
              {quad.tasks.map((task) => {
                const isSelected = selectedReasoningTaskId === task.id;
                
                return (
                  <div
                    key={task.id}
                    className="relative flex flex-col gap-1.5 p-3.5 rounded-xl bg-black/[0.01] dark:bg-white/[0.01] border border-black/10 dark:border-white/10 hover:border-black/20 dark:hover:border-white/20 transition-all"
                  >
                    <div className="flex justify-between items-start gap-1">
                      <h4 
                        onClick={() => onSelectTask(task)}
                        className="text-xs font-bold leading-tight hover:text-accent cursor-pointer line-clamp-1"
                      >
                        {task.title}
                      </h4>
                      
                      <div className="flex items-center gap-1.5 shrink-0">
                        {task.aiEstimates?.priorityScore && (
                          <span className="text-[8px] font-semibold bg-black/5 dark:bg-white/10 px-1.5 py-0.5 rounded leading-none">
                            Score: {task.aiEstimates.priorityScore}
                          </span>
                        )}
                        <button
                          onClick={() => setSelectedReasoningTaskId(isSelected ? null : task.id)}
                          className="p-0.5 rounded hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground hover:text-foreground"
                          title="Show AI Reasoning"
                        >
                          <Info className="w-3.5 h-3.5 text-accent" />
                        </button>
                      </div>
                    </div>

                    <p className="text-[10px] text-muted-foreground line-clamp-1 leading-normal">
                      {task.description || 'No description.'}
                    </p>

                    {/* Expandable Reasoning panel */}
                    <AnimatePresence>
                      {isSelected && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="mt-2.5 p-2.5 rounded-lg bg-accent/5 border border-accent/10 text-[10px] leading-relaxed text-muted-foreground flex gap-1.5 text-left">
                            <BrainCircuit className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold text-foreground">AI Reasoning:</span>{' '}
                              {task.aiEstimates?.reasoning || 'Task prioritized based on deadline calculations and energy thresholds.'}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Footer stats row */}
                    <div className="flex justify-between items-center text-[9px] text-muted-foreground font-semibold pt-1">
                      <span>Due: {new Date(task.deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                      <button
                        onClick={() => onSelectTask(task)}
                        className="text-[8px] font-bold text-accent uppercase tracking-wider flex items-center gap-0.5 hover:underline"
                      >
                        <span>Edit</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>

                  </div>
                );
              })}

              {quad.tasks.length === 0 && (
                <div className="flex flex-col items-center justify-center p-8 border border-dashed border-black/5 dark:border-white/5 rounded-xl text-[10px] text-muted-foreground/60 py-12">
                  No active tasks in this quadrant
                </div>
              )}
            </div>

          </div>
        ))}
      </div>

    </div>
  );
}

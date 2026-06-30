'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, ShieldAlert, CheckCircle, RefreshCw, Trash2, Calendar, 
  ArrowRight, Play, UserPlus, Info, Check, HelpCircle, ChevronDown, ChevronUp
} from 'lucide-react';
import { useTasks, useDeleteTask, useUpdateTask } from '../../../application/hooks/use-tasks-query';
import { useAuthStore } from '../../../application/stores/use-auth-store';
import { GlassCard } from '../glass/glass-card';

interface Decision {
  taskId: string;
  classification: 'do_first' | 'schedule' | 'delegate' | 'eliminate';
  confidenceScore: number;
  reasoningChain: string[];
  explanation: string;
  recommendedAction: string;
}

export function DecisionEngine() {
  const { user } = useAuthStore();
  const { data: tasks = [], refetch: refetchTasks } = useTasks(user?.uid);
  
  const deleteTaskMutation = useDeleteTask();
  const updateTaskMutation = useUpdateTask();

  // Engine states
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<string>('');

  const runDecisionEngine = async () => {
    if (tasks.length === 0) return;
    setLoading(true);
    try {
      const response = await fetch('/api/ai/decide-tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tasks }),
      });

      if (response.ok) {
        const data = await response.json();
        setDecisions(data.decisions);
        setInfoMsg('AI Decision analysis complete! 4 quadrants updated.');
        setTimeout(() => setInfoMsg(null), 4000);
      }
    } catch (e) {
      console.error(e);
      setInfoMsg('Failed to execute AI analysis.');
    } finally {
      setLoading(false);
    }
  };

  // Run on mount once tasks are loaded
  useEffect(() => {
    if (tasks.length > 0 && decisions.length === 0) {
      runDecisionEngine();
    }
  }, [tasks]);

  const handleDelete = async (taskId: string) => {
    if (!user) return;
    try {
      await deleteTaskMutation.mutateAsync({
        userId: user.uid,
        taskId,
      });
      setDecisions((prev) => prev.filter((d) => d.taskId !== taskId));
      setInfoMsg('Task removed successfully based on AI recommendation.');
      setTimeout(() => setInfoMsg(null), 3000);
    } catch (e) {
      console.error(e);
    }
  };

  const handleReschedule = async (taskId: string) => {
    if (!user || !rescheduleDate) return;
    try {
      await updateTaskMutation.mutateAsync({
        userId: user.uid,
        taskId,
        updates: { deadline: rescheduleDate },
      });
      refetchTasks();
      setInfoMsg('Task scheduled successfully.');
      setRescheduleDate('');
      setTimeout(() => setInfoMsg(null), 3000);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelegate = async (taskId: string) => {
    if (!user) return;
    try {
      // Mock delegation: append tag 'delegated' to database
      const match = tasks.find((t) => t.id === taskId);
      if (match) {
        const updatedTags = [...(match.tags || []), 'Delegated'];
        await updateTaskMutation.mutateAsync({
          userId: user.uid,
          taskId,
          updates: { tags: updatedTags },
        });
        refetchTasks();
        setInfoMsg(`Task marked for delegation!`);
        setTimeout(() => setInfoMsg(null), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const toggleExpand = (taskId: string) => {
    setExpandedTaskId((prev) => (prev === taskId ? null : taskId));
  };

  // Group tasks by classification
  const getTasksByClass = (classification: Decision['classification']) => {
    return decisions
      .filter((d) => d.classification === classification)
      .map((d) => {
        const task = tasks.find((t) => t.id === d.taskId);
        return task ? { ...task, decision: d } : null;
      })
      .filter(Boolean) as any[];
  };

  const doFirstTasks = getTasksByClass('do_first');
  const scheduleTasks = getTasksByClass('schedule');
  const delegateTasks = getTasksByClass('delegate');
  const eliminateTasks = getTasksByClass('eliminate');

  return (
    <div className="space-y-6 text-left">
      
      {/* Header controls card */}
      <GlassCard className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-accent animate-pulse-slow" />
          <div>
            <h3 className="text-sm font-bold text-foreground">AI Priority Decision Engine</h3>
            <p className="text-[9px] text-muted-foreground uppercase tracking-widest">Cognitive triage & Eisenhower matrix diagnostics</p>
          </div>
        </div>

        <button
          onClick={runDecisionEngine}
          disabled={loading || tasks.length === 0}
          className="px-4 py-2 rounded-xl bg-accent text-accent-foreground text-xs font-semibold hover:opacity-90 active:scale-95 transition-all flex items-center gap-1.5 shrink-0 disabled:opacity-50"
        >
          {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          <span>Run AI Decision Engine</span>
        </button>
      </GlassCard>

      {/* Success banner notifications */}
      <AnimatePresence>
        {infoMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="p-3 rounded-xl bg-accent/15 border border-accent/20 text-foreground text-xs font-semibold"
          >
            {infoMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {tasks.length === 0 ? (
        <GlassCard className="p-8 flex flex-col items-center justify-center text-center text-muted-foreground">
          <Info className="w-8 h-8 opacity-25" />
          <h4 className="text-xs font-bold uppercase tracking-widest mt-2">No active tasks to analyze</h4>
          <p className="text-xs max-w-sm mt-1">Please create tasks in your board or Planner before running the priority analysis.</p>
        </GlassCard>
      ) : loading ? (
        <div className="h-64 flex flex-col items-center justify-center text-center space-y-4">
          <RefreshCw className="w-8 h-8 text-accent animate-spin" />
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-foreground">Analyzing priorities...</h4>
            <p className="text-[10px] text-muted-foreground mt-1 max-w-xs leading-relaxed">
              Evaluating deadlines, complexity ratios, and energy levels to formulate Eisenhower recommendations.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Quadrant 1: DO FIRST */}
          <GlassCard className="p-5 border-l-4 border-l-rose-500 space-y-4">
            <div className="border-b border-black/5 dark:border-white/5 pb-2">
              <h4 className="text-xs font-black text-rose-500 uppercase tracking-widest flex items-center gap-1.5">
                🔴 Quadrant I: Do First
              </h4>
              <p className="text-[8px] text-muted-foreground uppercase mt-0.5">Urgent & Important • Execute immediately</p>
            </div>
            
            <div className="space-y-3">
              {doFirstTasks.length === 0 ? (
                <p className="text-[10px] text-muted-foreground italic">No urgent tasks classified in Q1.</p>
              ) : (
                doFirstTasks.map((t) => renderTaskCard(t))
              )}
            </div>
          </GlassCard>

          {/* Quadrant 2: SCHEDULE */}
          <GlassCard className="p-5 border-l-4 border-l-accent space-y-4">
            <div className="border-b border-black/5 dark:border-white/5 pb-2">
              <h4 className="text-xs font-black text-accent uppercase tracking-widest flex items-center gap-1.5">
                🔵 Quadrant II: Schedule
              </h4>
              <p className="text-[8px] text-muted-foreground uppercase mt-0.5">Important, Not Urgent • Plan daily blocks</p>
            </div>
            
            <div className="space-y-3">
              {scheduleTasks.length === 0 ? (
                <p className="text-[10px] text-muted-foreground italic">No tasks recommended for scheduling.</p>
              ) : (
                scheduleTasks.map((t) => renderTaskCard(t))
              )}
            </div>
          </GlassCard>

          {/* Quadrant 3: DELEGATE */}
          <GlassCard className="p-5 border-l-4 border-l-amber-500 space-y-4">
            <div className="border-b border-black/5 dark:border-white/5 pb-2">
              <h4 className="text-xs font-black text-amber-500 uppercase tracking-widest flex items-center gap-1.5">
                🟡 Quadrant III: Delegate
              </h4>
              <p className="text-[8px] text-muted-foreground uppercase mt-0.5">Urgent, Not Important • Automate or handoff</p>
            </div>
            
            <div className="space-y-3">
              {delegateTasks.length === 0 ? (
                <p className="text-[10px] text-muted-foreground italic">No administrative delegation matches.</p>
              ) : (
                delegateTasks.map((t) => renderTaskCard(t))
              )}
            </div>
          </GlassCard>

          {/* Quadrant 4: ELIMINATE */}
          <GlassCard className="p-5 border-l-4 border-l-muted-foreground/30 space-y-4">
            <div className="border-b border-black/5 dark:border-white/5 pb-2">
              <h4 className="text-xs font-black text-muted-foreground uppercase tracking-widest flex items-center gap-1.5">
                ⚫ Quadrant IV: Eliminate
              </h4>
              <p className="text-[8px] text-muted-foreground uppercase mt-0.5">Neither • Remove to prevent procrastination</p>
            </div>
            
            <div className="space-y-3">
              {eliminateTasks.length === 0 ? (
                <p className="text-[10px] text-muted-foreground italic">No high-risk distractions detected.</p>
              ) : (
                eliminateTasks.map((t) => renderTaskCard(t))
              )}
            </div>
          </GlassCard>

        </div>
      )}

    </div>
  );

  function renderTaskCard(task: any) {
    const isExpanded = expandedTaskId === task.id;
    const dec = task.decision;

    return (
      <div 
        key={task.id} 
        className="p-3.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.01] dark:bg-white/[0.01] flex flex-col gap-2.5 transition-all text-left"
      >
        <div className="flex justify-between items-start gap-2">
          <div>
            <span className="text-[11px] font-bold text-foreground leading-tight block">{task.title}</span>
            <div className="flex items-center gap-2 mt-0.5 text-[8px] font-bold text-muted-foreground uppercase">
              <span>📅 {new Date(task.deadline).toLocaleDateString()}</span>
              <span>•</span>
              <span>🔥 {task.priority}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Confidence Badge */}
            <div className="px-1.5 py-0.5 rounded bg-accent/10 border border-accent/20 text-accent text-[8px] font-black uppercase">
              {dec.confidenceScore}% conf
            </div>

            <button 
              onClick={() => toggleExpand(task.id)}
              className="p-0.5 rounded hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground"
            >
              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Rationale explanation */}
        <p className="text-[10px] text-muted-foreground leading-relaxed">
          {dec.explanation}
        </p>

        {/* Expanded Reasoning Chain */}
        {isExpanded && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-3 rounded-lg bg-black/5 dark:bg-white/5 space-y-1.5 border border-black/5 dark:border-white/5 text-[9px]"
          >
            <span className="font-bold text-foreground block uppercase tracking-wider text-[8px]">AI Decision Reasoning Chain:</span>
            {dec.reasoningChain.map((step: string, sIdx: number) => (
              <p key={sIdx} className="text-muted-foreground flex items-start gap-1">
                <span className="text-accent">→</span>
                <span>{step}</span>
              </p>
            ))}
          </motion.div>
        )}

        {/* Action Executors Footer */}
        <div className="flex justify-between items-center border-t border-black/5 dark:border-white/5 pt-2.5 mt-1">
          <div className="text-[8px] font-bold uppercase text-accent tracking-wider max-w-[200px]">
            👉 Action: {dec.recommendedAction}
          </div>
          
          <div className="flex gap-2">
            {dec.classification === 'eliminate' && (
              <button
                onClick={() => handleDelete(task.id)}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-rose-500 text-white text-[9px] font-bold uppercase hover:opacity-90 active:scale-95 transition-all"
              >
                <Trash2 className="w-3 h-3" />
                <span>Remove</span>
              </button>
            )}

            {dec.classification === 'delegate' && (
              <button
                onClick={() => handleDelegate(task.id)}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 text-white text-[9px] font-bold uppercase hover:opacity-90 active:scale-95 transition-all"
              >
                <UserPlus className="w-3 h-3" />
                <span>Delegate</span>
              </button>
            )}

            {dec.classification === 'schedule' && (
              <div className="flex items-center gap-1">
                <input
                  type="date"
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded px-1.5 py-0.5 text-[9px] text-foreground focus:outline-none"
                />
                <button
                  onClick={() => handleReschedule(task.id)}
                  disabled={!rescheduleDate}
                  className="px-2 py-1 rounded bg-accent text-accent-foreground text-[9px] font-bold uppercase hover:opacity-90 active:scale-95 transition-all disabled:opacity-50"
                >
                  <Check className="w-3 h-3" />
                </button>
              </div>
            )}

            {dec.classification === 'do_first' && (
              <button
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-rose-500 text-white text-[9px] font-bold uppercase hover:opacity-90 active:scale-95 transition-all"
                onClick={() => {
                  setInfoMsg(`Starting focus session for: ${task.title}`);
                  setTimeout(() => setInfoMsg(null), 3000);
                }}
              >
                <Play className="w-3 h-3 fill-white" />
                <span>Focus</span>
              </button>
            )}
          </div>
        </div>

      </div>
    );
  }
}

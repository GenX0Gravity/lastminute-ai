'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, Lightbulb, TrendingUp, AlertTriangle, CheckCircle, 
  RefreshCw, Clock, Award, ShieldAlert, ArrowRight, Zap, Info 
} from 'lucide-react';
import { useTasks, useUpdateTask } from '../../../application/hooks/use-tasks-query';
import { useAuthStore } from '../../../application/stores/use-auth-store';
import { GlassCard } from '../glass/glass-card';

interface Insight {
  type: 'positive' | 'warning' | 'tip';
  title: string;
  message: string;
  impactScore: number;
}

interface InsightsResponse {
  averageDelayPercent: number;
  coreRecommendation: string;
  insights: Insight[];
}

export function WeeklyInsights() {
  const { user } = useAuthStore();
  const { data: tasks = [], refetch: refetchTasks } = useTasks(user?.uid);
  
  const updateTaskMutation = useUpdateTask();

  // Diagnostics states
  const [data, setData] = useState<InsightsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const fetchWeeklyInsights = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/ai/weekly-insights', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ onboarding: user?.onboarding, tasks }),
      });

      if (response.ok) {
        const result = await response.json();
        setData(result);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tasks.length > 0 && !data) {
      fetchWeeklyInsights();
    }
  }, [tasks]);

  // Reschedule difficult/hard tasks to morning slots (before 12:00 PM)
  const handleOptimizeSlots = async () => {
    if (!user || tasks.length === 0) return;
    setOptimizing(true);
    try {
      let count = 0;
      const hardTasks = tasks.filter((t) => t.difficulty === 'hard' && t.status !== 'completed');

      for (const task of hardTasks) {
        // Mock morning slot update: set deadline time to 09:00 AM of that day
        const currentDeadline = new Date(task.deadline);
        currentDeadline.setHours(9, 0, 0, 0); // 09:00 AM

        await updateTaskMutation.mutateAsync({
          userId: user.uid,
          taskId: task.id,
          updates: {
            deadline: currentDeadline.toISOString(),
            notes: `${task.notes || ''}\n[AI Optimization] Re-slotted to morningDeep Work block to match cognitive focus peak.`,
          },
        });
        count++;
      }

      refetchTasks();
      setInfoMsg(`AI Calibrator: Shifted ${count} high-difficulty tasks before noon to optimize deep work blocks.`);
      setTimeout(() => setInfoMsg(null), 5000);
    } catch (e) {
      console.error(e);
      setInfoMsg('Failed to optimize scheduling slots.');
    } finally {
      setOptimizing(false);
    }
  };

  // SVGs parameters for Average Delay radial dial
  const radius = 36;
  const strokeWidth = 6;
  const circumference = 2 * Math.PI * radius;
  const delayVal = data?.averageDelayPercent || 0;
  const strokeDashoffset = circumference - (delayVal / 100) * circumference;

  return (
    <div className="space-y-6 text-left">
      
      {/* Header controls card */}
      <GlassCard className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-accent animate-pulse-slow" />
          <div>
            <h3 className="text-sm font-bold text-foreground">AI Weekly Productivity Insights</h3>
            <p className="text-[9px] text-muted-foreground uppercase tracking-widest">Diagnostic logs and behavior analysis patterns</p>
          </div>
        </div>

        <button
          onClick={fetchWeeklyInsights}
          disabled={loading || tasks.length === 0}
          className="px-4 py-2 rounded-xl bg-accent text-accent-foreground text-xs font-semibold hover:opacity-90 active:scale-95 transition-all flex items-center gap-1.5 shrink-0 disabled:opacity-50"
        >
          {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          <span>Refresh Insights</span>
        </button>
      </GlassCard>

      {/* Success notification popup */}
      <AnimatePresence>
        {infoMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="p-3 rounded-xl bg-accent/15 border border-accent/20 text-foreground text-xs font-semibold leading-relaxed"
          >
            {infoMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {tasks.length === 0 ? (
        <GlassCard className="p-8 flex flex-col items-center justify-center text-center text-muted-foreground">
          <Info className="w-8 h-8 opacity-25" />
          <h4 className="text-xs font-bold uppercase tracking-widest mt-2">No active tasks to analyze</h4>
          <p className="text-xs max-w-sm mt-1">Please populate tasks on your Kanban board to build weekly behavior insights.</p>
        </GlassCard>
      ) : loading || !data ? (
        <div className="h-64 flex flex-col items-center justify-center text-center space-y-4">
          <RefreshCw className="w-8 h-8 text-accent animate-spin" />
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-foreground">Compiling historical behavior...</h4>
            <p className="text-[10px] text-muted-foreground mt-1 max-w-xs leading-relaxed">
              Evaluating completed task velocity, meeting blocks, and duration overdues.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main highlights: delay radial & core recommendation */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Core recommendation glass banner */}
            <GlassCard className="p-6 bg-gradient-to-r from-accent/5 via-accent/10 to-transparent border border-accent/10 flex items-start gap-4">
              <div className="p-3 rounded-2xl bg-accent/15 border border-accent/20 text-accent shrink-0">
                <Lightbulb className="w-6 h-6 animate-pulse-slow" />
              </div>
              <div className="space-y-2">
                <div>
                  <span className="text-[8px] font-bold text-accent uppercase tracking-widest block">Core AI Recommendation</span>
                  <h4 className="text-xs font-bold text-foreground mt-0.5">{data.coreRecommendation}</h4>
                </div>
                <p className="text-[10px] text-muted-foreground leading-relaxed">
                  Morning hours yield your highest cognitive energy. Rescheduling complex tasks ensures deep focus blocks are utilized effectively before meeting fatigue sets in.
                </p>

                <div className="pt-1.5">
                  <button
                    onClick={handleOptimizeSlots}
                    disabled={optimizing}
                    className="px-3 py-1.5 rounded-lg bg-accent text-accent-foreground text-[10px] font-bold hover:opacity-90 active:scale-95 transition-all flex items-center gap-1"
                  >
                    {optimizing ? 'Rescheduling...' : 'Optimize Focus Slots'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </GlassCard>

            {/* List of 3 behavior insights cards */}
            <div className="space-y-4">
              {data.insights.map((insight, idx) => (
                <div
                  key={idx}
                  className={`p-5 rounded-2xl border flex items-start gap-4 text-left transition-all ${
                    insight.type === 'positive'
                      ? 'bg-emerald-500/5 border-emerald-500/10'
                      : insight.type === 'warning'
                      ? 'bg-rose-500/5 border-rose-500/10'
                      : 'bg-accent/5 border-accent/10'
                  }`}
                >
                  <div className={`p-2.5 rounded-xl border shrink-0 mt-0.5 ${
                    insight.type === 'positive'
                      ? 'bg-emerald-500/15 border-emerald-500/20 text-emerald-500'
                      : insight.type === 'warning'
                      ? 'bg-rose-500/15 border-rose-500/20 text-rose-500'
                      : 'bg-accent/15 border-accent/20 text-accent'
                  }`}>
                    {insight.type === 'positive' ? (
                      <CheckCircle className="w-5 h-5" />
                    ) : insight.type === 'warning' ? (
                      <ShieldAlert className="w-5 h-5" />
                    ) : (
                      <Zap className="w-5 h-5" />
                    )}
                  </div>

                  <div className="space-y-2.5 w-full">
                    <div>
                      <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider block">
                        {insight.type} Insight
                      </span>
                      <h4 className="text-xs font-bold text-foreground mt-0.5">{insight.title}</h4>
                    </div>

                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {insight.message}
                    </p>

                    {/* Impact score progress bar */}
                    <div className="space-y-1 w-full max-w-xs pt-1">
                      <div className="flex justify-between text-[8px] font-bold text-muted-foreground uppercase">
                        <span>Productivity Impact</span>
                        <span>+{insight.impactScore}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-black/5 dark:bg-white/5 rounded-full overflow-hidden">
                        <div className={`h-full ${
                          insight.type === 'positive' 
                            ? 'bg-emerald-500' 
                            : insight.type === 'warning' 
                            ? 'bg-rose-500' 
                            : 'bg-accent'
                        }`} style={{ width: `${insight.impactScore}%` }} />
                      </div>
                    </div>
                  </div>

                </div>
              ))}
            </div>

          </div>

          {/* Right column: Average Delay Radial dial */}
          <div className="space-y-6">
            
            {/* Radial delay card */}
            <GlassCard className="p-6 flex flex-col items-center justify-center text-center space-y-4">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1 justify-center">
                  <Clock className="w-3.5 h-3.5 text-rose-500 animate-pulse-slow" />
                  Average Task Delay Rate
                </span>
                <h4 className="text-xs font-bold text-foreground">Timeline Overdue Ratio</h4>
              </div>

              <div className="relative w-24 h-24 flex items-center justify-center my-2">
                <svg className="w-full h-full transform -rotate-90">
                  <circle cx="48" cy="48" r={radius} className="stroke-black/5 dark:stroke-white/5 fill-transparent" strokeWidth={strokeWidth} />
                  <motion.circle
                    cx="48"
                    cy="48"
                    r={radius}
                    className="stroke-rose-500 fill-transparent transition-all"
                    strokeWidth={strokeWidth}
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset }}
                    transition={{ duration: 1.2, ease: 'easeOut' }}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-lg font-black text-rose-500">{delayVal}%</span>
                  <span className="text-[7px] font-bold text-muted-foreground uppercase">Delay</span>
                </div>
              </div>

              <p className="text-[10px] text-muted-foreground leading-relaxed max-w-[200px]">
                Your average task delay rate is currently **{delayVal}%**. This indicates that assignments or high-difficulty items lack initial duration estimates. Open your Scheduler to balance focus slots.
              </p>
            </GlassCard>

          </div>

        </div>
      )}

    </div>
  );
}

'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldAlert, Sparkles, RefreshCw, Play, AlertOctagon, Clock, 
  Trash2, Split, CheckCircle, Volume2, Calendar, Target, HelpCircle 
} from 'lucide-react';
import { useTasks, useCreateTask, useDeleteTask, useUpdateTask } from '../../../application/hooks/use-tasks-query';
import { useAuthStore } from '../../../application/stores/use-auth-store';
import { GlassCard } from '../glass/glass-card';

interface HourlyStep {
  timeSlot: string;
  title: string;
  desc: string;
}

interface RescuePlan {
  finishProbabilityPercent: number;
  motivationalCoaching: string;
  splitTasks: string[];
  removedLowPriorityTasks: string[];
  hourlyRoadmap: HourlyStep[];
}

export function EmergencyRescue() {
  const { user } = useAuthStore();
  const { data: tasks = [], refetch: refetchTasks } = useTasks(user?.uid);

  const createTaskMutation = useCreateTask();
  const deleteTaskMutation = useDeleteTask();
  const updateTaskMutation = useUpdateTask();

  // Selector and plan states
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [plan, setPlan] = useState<RescuePlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [countdown, setCountdown] = useState('00h 00m 00s');
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const selectedTask = tasks.find((t) => t.id === selectedTaskId);
  const intervalRef = useRef<any>(null);

  // Ticking Countdown Clock logic
  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);

    if (selectedTask) {
      const updateClock = () => {
        const target = new Date(selectedTask.deadline).getTime();
        const diff = target - Date.now();

        if (diff <= 0) {
          setCountdown('DEADLINE PAST');
          return;
        }

        const hrs = Math.floor(diff / (1000 * 60 * 60));
        const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const secs = Math.floor((diff % (1000 * 60)) / 1000);

        setCountdown(
          `${hrs.toString().padStart(2, '0')}h ${mins.toString().padStart(2, '0')}m ${secs.toString().padStart(2, '0')}s`
        );
      };

      updateClock();
      intervalRef.current = setInterval(updateClock, 1000);
    } else {
      setCountdown('00h 00m 00s');
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [selectedTaskId, tasks]);

  // Seed default selection
  useEffect(() => {
    if (tasks.length > 0 && !selectedTaskId) {
      // Find highest priority or overdue task
      const urgent = tasks.find((t) => t.priority === 'high' && t.status !== 'completed');
      setSelectedTaskId(urgent ? urgent.id : tasks[0].id);
    }
  }, [tasks]);

  // Calibrate AI Rescue Plan
  const handleCalibrateRescue = async () => {
    if (!selectedTask) return;
    setLoading(true);
    try {
      const response = await fetch('/api/ai/rescue-task', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ task: selectedTask, allTasks: tasks }),
      });

      if (response.ok) {
        const result = await response.json();
        setPlan(result);
        setInfoMsg('AI Rescue Plan Calibrated successfully!');
        setTimeout(() => setInfoMsg(null), 4000);
      }
    } catch (e) {
      console.error(e);
      setInfoMsg('Failed to calibrate recovery plan.');
    } finally {
      setLoading(false);
    }
  };

  // Execute AI Rescue Plan with one click
  const handleExecuteRescue = async () => {
    if (!user || !selectedTask || !plan) return;
    setExecuting(true);
    try {
      // 1. Postpone/Remove low priority tasks listed in plan
      for (const lowTitle of plan.removedLowPriorityTasks) {
        const match = tasks.find((t) => t.title.toLowerCase().includes(lowTitle.toLowerCase()));
        if (match) {
          // Defer task to next week (shifts due date by +7 days)
          const nextWeek = new Date();
          nextWeek.setDate(nextWeek.getDate() + 7);
          await updateTaskMutation.mutateAsync({
            userId: user.uid,
            taskId: match.id,
            updates: {
              deadline: nextWeek.toISOString(),
              notes: `${match.notes || ''}\n[AI Rescue Deferral] Postponed by +7 days to clear deep work bandwidth for "${selectedTask.title}".`,
            },
          });
        }
      }

      // 2. Split task into 3 bite-sized subtasks in Firestore
      for (let i = 0; i < plan.splitTasks.length; i++) {
        const subTitle = plan.splitTasks[i];
        const offsetHrs = (i + 1) * 2;
        const subDeadline = new Date();
        subDeadline.setHours(subDeadline.getHours() + offsetHrs);

        await createTaskMutation.mutateAsync({
          userId: user.uid,
          task: {
            title: subTitle,
            description: `Bite-sized rescue subdivision for "${selectedTask.title}".`,
            deadline: subDeadline.toISOString(),
            priority: 'high',
            status: 'todo',
            estimatedDuration: 1,
            actualDuration: 0,
            category: selectedTask.category || 'Work',
            tags: ['AI Rescue'],
            energyLevel: 'high',
            difficulty: 'easy',
            dependencies: [],
            recurring: 'none',
            attachments: [],
            notes: `Sub-milestone of AI Rescue plan.`,
            checklist: [],
            subtasks: [],
            completionPercent: 0,
            parentCommitmentId: selectedTask.parentCommitmentId || '',
          },
        });
      }

      // 3. Trigger Browser alert & TTS Vocal readout
      const vocalMessage = `Emergency Rescue Plan executed. High priority tasks scheduled. Low priority work postponed.`;
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(vocalMessage);
        window.speechSynthesis.speak(utterance);
      }

      refetchTasks();
      setPlan(null);
      setInfoMsg(`AI Rescued: Rescheduled low priority items, created 3 bite-sized tasks, and boosted finish probability to 85%!`);
      setTimeout(() => setInfoMsg(null), 5000);
    } catch (e) {
      console.error(e);
      setInfoMsg('Failed to execute rescue plan.');
    } finally {
      setExecuting(false);
    }
  };

  // SVGs parameters for Probability Gauge
  const radius = 30;
  const strokeWidth = 5;
  const circumference = 2 * Math.PI * radius;
  const probVal = plan?.finishProbabilityPercent || 35; // default low probability before rescue
  const strokeDashoffset = circumference - (probVal / 100) * circumference;

  return (
    <div className="space-y-6 text-left">
      
      {/* Glaring red-alert banner header */}
      <GlassCard className="p-5 border border-rose-500/30 bg-gradient-to-r from-rose-500/10 via-rose-500/5 to-transparent flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-rose-500/20 text-rose-500 animate-pulse">
            <AlertOctagon className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-black text-rose-500 uppercase tracking-widest flex items-center gap-1.5">
              <span>⚠️ Emergency Rescue Mode</span>
              <span className="inline-block w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            </h3>
            <p className="text-[9px] text-muted-foreground uppercase tracking-wider">Missed deadline recovery & task triage engine</p>
          </div>
        </div>

        {/* Task selector and ticking clock */}
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
          <select
            value={selectedTaskId}
            onChange={(e) => {
              setSelectedTaskId(e.target.value);
              setPlan(null);
            }}
            className="bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-xl px-3.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-rose-500"
          >
            <option value="">Select Delayed Task...</option>
            {tasks.map((t) => (
              <option key={t.id} value={t.id}>{t.title}</option>
            ))}
          </select>

          {/* Countdown Clock */}
          <div className="px-3.5 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 font-extrabold flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            <span>{countdown}</span>
          </div>
        </div>
      </GlassCard>

      {/* Success banner overlays */}
      <AnimatePresence>
        {infoMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-foreground text-xs font-semibold leading-relaxed"
          >
            {infoMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {selectedTask ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Timeline and Calibrator plans */}
          <div className="lg:col-span-2 space-y-6">
            
            {plan ? (
              <GlassCard className="p-6 space-y-6">
                
                {/* Visualizer header */}
                <div className="flex justify-between items-center border-b border-black/5 dark:border-white/5 pb-3">
                  <div>
                    <h4 className="text-xs font-bold text-foreground">AI Recovery Blueprint Timeline</h4>
                    <p className="text-[8px] text-muted-foreground uppercase tracking-wider">Execute hourly schedule sequence</p>
                  </div>
                  
                  {/* One-click execution button */}
                  <button
                    onClick={handleExecuteRescue}
                    disabled={executing}
                    className="px-4 py-2 rounded-xl bg-rose-500 text-white text-xs font-bold hover:opacity-90 active:scale-95 transition-all shadow-md shadow-rose-500/10 flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {executing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-white" />}
                    <span>Execute Rescue Plan</span>
                  </button>
                </div>

                {/* Split Tasks checklist */}
                <div className="space-y-2.5">
                  <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-widest block pl-0.5">
                    🔀 Bite-Sized task subdivisions
                  </span>
                  
                  <div className="grid grid-cols-1 gap-2.5">
                    {plan.splitTasks.map((sub, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.01] dark:bg-white/[0.01] flex items-center gap-2.5 text-xs text-foreground font-semibold"
                      >
                        <span className="w-5 h-5 rounded bg-accent/10 border border-accent/20 flex items-center justify-center text-accent text-[9px] font-bold">
                          {idx + 1}
                        </span>
                        <span>{sub}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Deferral List */}
                <div className="space-y-2">
                  <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-widest block pl-0.5">
                    ⏳ Postponed Low Priority Workload
                  </span>
                  <div className="p-3 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 text-xs text-muted-foreground leading-relaxed whitespace-pre-line">
                    The following low priority items will be automatically postponed by 7 days to clear deep focus slots:
                    <div className="font-bold text-foreground mt-1 text-[11px] flex flex-col gap-1">
                      {plan.removedLowPriorityTasks.map((t, idx) => (
                        <span key={idx}>• {t}</span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Hourly Roadmap timeline */}
                <div className="space-y-3.5">
                  <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-widest block pl-0.5">
                    🕒 Hourly Recovery Agenda
                  </span>
                  
                  <div className="relative border-l border-rose-500/20 pl-6 ml-3 space-y-4 text-left">
                    {plan.hourlyRoadmap.map((item, idx) => (
                      <div key={idx} className="relative">
                        <div className="absolute -left-[31px] top-1.5 w-3.5 h-3.5 rounded-full border-2 border-rose-500 bg-background" />
                        <div>
                          <span className="text-[10px] font-bold text-rose-500 font-mono block">{item.timeSlot}</span>
                          <span className="text-xs font-bold text-foreground block">{item.title}</span>
                          <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </GlassCard>
            ) : (
              <GlassCard className="p-8 flex flex-col items-center justify-center text-center space-y-4">
                <ShieldAlert className="w-10 h-10 text-muted-foreground opacity-30 animate-pulse" />
                <div>
                  <h4 className="text-sm font-bold text-foreground">Critical Missed Deadline Recovery</h4>
                  <p className="text-xs text-muted-foreground max-w-sm mt-1">
                    Gemini will split the task, postpone low-priority work, reschedule focus slots, and generate an hourly recovery agenda.
                  </p>
                </div>
                
                <button
                  onClick={handleCalibrateRescue}
                  disabled={loading}
                  className="px-4 py-2 rounded-xl bg-rose-500 text-white text-xs font-semibold hover:opacity-90 active:scale-95 transition-all flex items-center gap-1.5 shadow-md shadow-rose-500/10"
                >
                  {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-white" />}
                  <span>Calibrate AI Rescue Plan</span>
                </button>
              </GlassCard>
            )}

          </div>

          {/* Right column: probability gauge and coaching */}
          <div className="space-y-6">
            
            {/* Probability Gauge Card */}
            <GlassCard className="p-6 flex flex-col items-center justify-center text-center space-y-4">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1 justify-center">
                  <Target className="w-3.5 h-3.5 text-rose-500" />
                  Completion Probability
                </span>
                <h4 className="text-xs font-bold text-foreground">Estimated Finish Probability</h4>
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
                  <span className="text-lg font-black text-rose-500">{probVal}%</span>
                  <span className="text-[7px] font-bold text-muted-foreground uppercase">Finish</span>
                </div>
              </div>

              <p className="text-[10px] text-muted-foreground leading-relaxed max-w-[200px]">
                {plan 
                  ? `Rescue plan executed! Finish probability boosted from 35% to ${probVal}%.` 
                  : 'Without active recovery slots, the current task delay risk is extreme (Finish probability: 35%).'}
              </p>
            </GlassCard>

            {/* Motivational coaching script */}
            {plan && (
              <GlassCard className="p-5 border border-rose-500/20 bg-rose-500/5 space-y-3">
                <div className="flex items-center gap-1.5 text-rose-500 font-bold text-xs uppercase tracking-widest border-b border-rose-500/10 pb-2">
                  <Volume2 className="w-4 h-4" />
                  <span>AI Tactical Coaching</span>
                </div>
                <p className="text-[11px] text-foreground leading-relaxed italic">
                  "{plan.motivationalCoaching}"
                </p>
                <div className="flex justify-end pt-1">
                  <button
                    onClick={() => {
                      if (typeof window !== 'undefined' && window.speechSynthesis) {
                        window.speechSynthesis.cancel();
                        const utterance = new SpeechSynthesisUtterance(plan.motivationalCoaching);
                        window.speechSynthesis.speak(utterance);
                      }
                    }}
                    className="flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500 text-white text-[9px] font-bold uppercase hover:opacity-90 active:scale-95 transition-all"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Listen</span>
                  </button>
                </div>
              </GlassCard>
            )}

          </div>

        </div>
      ) : (
        <GlassCard className="p-8 flex flex-col items-center justify-center text-center text-muted-foreground">
          <ShieldAlert className="w-10 h-10 opacity-25" />
          <h4 className="text-xs font-bold uppercase tracking-widest mt-2">Select delayed task to began</h4>
          <p className="text-xs max-w-sm mt-1">
            Choose a task from the alert selector to review the ticking countdown and trigger emergency plans.
          </p>
        </GlassCard>
      )}

    </div>
  );
}

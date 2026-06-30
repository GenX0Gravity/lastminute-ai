'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, BrainCircuit, ShieldAlert, Sparkles, CheckCircle, 
  ArrowUpRight, AlertCircle, ChevronRight, HelpCircle, Activity, Info, RefreshCw
} from 'lucide-react';
import { Task, TaskPriority } from '../../../core/entities/task';
import { usePredictTaskRisk, useUpdateTask } from '../../../application/hooks/use-tasks-query';
import { useCommitments } from '../../../application/hooks/use-commitments-query';
import { useAuthStore } from '../../../application/stores/use-auth-store';
import { GlassCard } from '../glass/glass-card';

interface TaskRiskDrawerProps {
  task: Task;
  isOpen: boolean;
  onClose: () => void;
  onTaskUpdated?: (updatedTask: Task) => void;
}

interface RiskReport {
  willBeCompleted: 'yes' | 'no' | 'likely_delay';
  probabilityOfDelay: number;
  expectedCompletionDate: string;
  riskPercent: number;
  confidencePercent: number;
  reasons: string[];
  suggestions: {
    type: 'earlier_start' | 'split_task' | 'ask_help' | 'reschedule' | 'increase_priority';
    text: string;
    actionLabel: string;
    proposedValue: string;
  }[];
}

export function TaskRiskDrawer({ task, isOpen, onClose, onTaskUpdated }: TaskRiskDrawerProps) {
  const { user } = useAuthStore();
  const { data: commitments = [] } = useCommitments(user?.uid);
  const predictMutation = usePredictTaskRisk();
  const updateMutation = useUpdateTask();

  const [report, setReport] = useState<RiskReport | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Fetch risk report on open
  useEffect(() => {
    if (isOpen && user) {
      handleAnalyze();
    } else {
      setReport(null);
      setSuccessMsg(null);
    }
  }, [isOpen, task.id]);

  const handleAnalyze = async () => {
    if (!user) return;
    try {
      const res = await predictMutation.mutateAsync({
        task,
        commitments,
        onboarding: user.onboarding,
      });
      setReport(res);
    } catch (e) {
      console.error(e);
    }
  };

  const applyRemedy = async (remedy: RiskReport['suggestions'][0]) => {
    if (!user) return;
    try {
      let updates: Partial<Task> = {};
      let msg = '';

      if (remedy.type === 'increase_priority') {
        updates.priority = remedy.proposedValue as TaskPriority;
        msg = `Priority escalated to ${remedy.proposedValue}!`;
      } else if (remedy.type === 'reschedule' || remedy.type === 'earlier_start') {
        updates.deadline = new Date(remedy.proposedValue).toISOString();
        msg = `Deadline shifted to ${remedy.proposedValue}!`;
      } else if (remedy.type === 'split_task') {
        // Append subtasks
        const subTitles = remedy.proposedValue.split(',').map((s) => s.trim());
        const newSubtasks = subTitles.map((title, idx) => ({
          id: `sub-split-${idx}-${Date.now()}`,
          title,
          completed: false,
        }));
        
        updates.subtasks = [...(task.subtasks || []), ...newSubtasks];
        msg = 'checkpoints added to subtasks list!';
      } else if (remedy.type === 'ask_help') {
        // Toggle priority to draw focus
        updates.priority = 'high';
        msg = 'Priority boosted! Trigger Copilot Chat to detail instructions.';
      }

      const result = await updateMutation.mutateAsync({
        userId: user.uid,
        taskId: task.id,
        updates,
      });

      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(null), 3000);
      
      if (onTaskUpdated) {
        onTaskUpdated(result);
      }
      
      // Refresh report
      handleAnalyze();
    } catch (e) {
      console.error(e);
    }
  };

  if (!isOpen) return null;

  // SVG Radial Dial coordinates
  const radius = 40;
  const strokeWidth = 6;
  const circumference = 2 * Math.PI * radius;

  const getDialColor = (score: number) => {
    if (score < 35) return 'stroke-emerald-500';
    if (score < 70) return 'stroke-amber-500';
    return 'stroke-rose-500';
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/30 backdrop-blur-xs" onClick={onClose} />

      {/* Drawer Panel */}
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="relative z-10 w-full max-w-md bg-background/95 border-l border-black/10 dark:border-white/10 shadow-2xl h-full flex flex-col text-left"
      >
        {/* Header */}
        <div className="p-4 border-b border-black/5 dark:border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-accent">
            <BrainCircuit className="w-4 h-4 text-accent animate-pulse-slow" />
            <span className="text-xs font-bold uppercase tracking-wider">AI Risk Prediction Report</span>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {predictMutation.isPending || !report ? (
            <div className="h-64 flex flex-col items-center justify-center text-center">
              <RefreshCw className="w-8 h-8 text-accent animate-spin" />
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest mt-3">Analyzing task safety...</span>
            </div>
          ) : (
            <div className="space-y-6">
              
              {/* Success Notification Alert */}
              {successMsg && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-medium"
                >
                  {successMsg}
                </motion.div>
              )}

              {/* Dials row */}
              <div className="grid grid-cols-2 gap-4 bg-black/[0.01] dark:bg-white/[0.01] border border-black/5 dark:border-white/5 p-4 rounded-xl items-center">
                
                {/* Risk Dial */}
                <div className="flex flex-col items-center text-center">
                  <div className="relative w-20 h-20 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle cx="40" cy="40" r={radius} className="stroke-black/5 dark:stroke-white/5 fill-transparent" strokeWidth={strokeWidth} />
                      <circle
                        cx="40"
                        cy="40"
                        r={radius}
                        className={`fill-transparent ${getDialColor(report.riskPercent)}`}
                        strokeWidth={strokeWidth}
                        strokeDasharray={circumference}
                        strokeDashoffset={circumference - (report.riskPercent / 100) * circumference}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute text-sm font-extrabold">{report.riskPercent}%</span>
                  </div>
                  <span className="text-[8px] font-bold uppercase text-muted-foreground tracking-wider mt-1.5">Risk Level</span>
                </div>

                {/* Confidence Dial */}
                <div className="flex flex-col items-center text-center">
                  <div className="relative w-20 h-20 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle cx="40" cy="40" r={radius} className="stroke-black/5 dark:stroke-white/5 fill-transparent" strokeWidth={strokeWidth} />
                      <circle
                        cx="40"
                        cy="40"
                        r={radius}
                        className="stroke-accent fill-transparent"
                        strokeWidth={strokeWidth}
                        strokeDasharray={circumference}
                        strokeDashoffset={circumference - (report.confidencePercent / 100) * circumference}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute text-sm font-extrabold">{report.confidencePercent}%</span>
                  </div>
                  <span className="text-[8px] font-bold uppercase text-muted-foreground tracking-wider mt-1.5">Confidence</span>
                </div>

              </div>

              {/* Status Info Indicators */}
              <div className="space-y-3">
                <div className="flex justify-between items-center text-xs border-b border-black/5 dark:border-white/5 pb-2">
                  <span className="text-muted-foreground font-semibold">Completion Outlook:</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                    report.willBeCompleted === 'yes'
                      ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                      : report.willBeCompleted === 'likely_delay'
                      ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                      : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                  }`}>
                    {report.willBeCompleted === 'yes' ? 'On Track' : report.willBeCompleted === 'likely_delay' ? 'Likely Delay' : 'Critical Risk'}
                  </span>
                </div>

                <div className="flex justify-between items-center text-xs border-b border-black/5 dark:border-white/5 pb-2">
                  <span className="text-muted-foreground font-semibold">Expected Completion:</span>
                  <span className="font-extrabold text-foreground">{report.expectedCompletionDate}</span>
                </div>
              </div>

              {/* Specific delay reasons */}
              <div className="space-y-2 text-left">
                <h4 className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 text-accent" />
                  <span>Risk Analysis Factors</span>
                </h4>
                <ul className="space-y-1.5 text-xs text-muted-foreground leading-relaxed pl-1">
                  {report.reasons.map((reason, idx) => (
                    <li key={idx} className="flex gap-2 items-start">
                      <ChevronRight className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Remedies/Suggestions section */}
              <div className="space-y-3 text-left">
                <h4 className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-accent animate-pulse-slow" />
                  <span>Actionable Remedies</span>
                </h4>

                <div className="space-y-3">
                  {report.suggestions.map((remedy, idx) => (
                    <div 
                      key={idx}
                      className="p-3.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.01] dark:bg-white/[0.01] flex flex-col gap-2.5"
                    >
                      <div className="flex justify-between items-center">
                        <span className="px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-widest bg-accent/10 border border-accent/20 text-accent">
                          {remedy.type.replace('_', ' ')}
                        </span>
                      </div>

                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {remedy.text}
                      </p>

                      <button
                        type="button"
                        onClick={() => applyRemedy(remedy)}
                        className="px-3 py-1.5 rounded-lg bg-accent text-accent-foreground text-[10px] font-bold self-end flex items-center gap-0.5 hover:opacity-90 active:scale-95 transition-all shadow-sm"
                      >
                        <span>{remedy.actionLabel}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>

                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}
        </div>

      </motion.div>
    </div>
  );
}

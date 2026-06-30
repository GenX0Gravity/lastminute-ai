'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { 
  X, Calendar, Clock, Trash2, CheckCircle2, Circle, Sparkles, 
  BookOpen, HelpCircle, CheckCircle, RefreshCw, AlertCircle
} from 'lucide-react';
import { useAuthStore } from '@/application/stores/use-auth-store';
import { useCommitmentStore } from '@/application/stores/use-commitment-store';
import { 
  useCommitments, 
  useUpdateCommitment, 
  useDeleteCommitment, 
  useUpdateStepStatus, 
  useGenerateActionPlan 
} from '@/application/hooks/use-commitments-query';
import { GlassCard } from '@/presentation/components/glass/glass-card';

export function CommitmentDetail() {
  const { user } = useAuthStore();
  const { activeCommitmentId, setActiveCommitmentId } = useCommitmentStore();
  const { data: commitments = [] } = useCommitments(user?.uid);
  
  const updateMutation = useUpdateCommitment();
  const deleteMutation = useDeleteCommitment();
  const stepMutation = useUpdateStepStatus();
  const aiMutation = useGenerateActionPlan();

  const commitment = commitments.find((c) => c.id === activeCommitmentId);

  if (!commitment) {
    return (
      <div className="hidden lg:flex flex-col items-center justify-center text-center p-8 h-full min-h-[400px] border border-dashed border-black/10 dark:border-white/10 rounded-2xl bg-black/[0.01] dark:bg-white/[0.01]">
        <HelpCircle className="w-10 h-10 text-muted-foreground opacity-30 mb-3" />
        <h4 className="font-medium text-sm text-muted-foreground">Select a commitment</h4>
        <p className="text-xs text-muted-foreground/60 max-w-xs mt-1">
          Click on any item in your list to view its details, monitor synchronized assets, and execute the proactive AI action plan.
        </p>
      </div>
    );
  }

  const handleDelete = async () => {
    if (!user) return;
    if (confirm('Are you sure you want to delete this commitment? All associated calendar events will be cleared.')) {
      try {
        await deleteMutation.mutateAsync({ userId: user.uid, commitmentId: commitment.id });
        setActiveCommitmentId(null);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleToggleStatus = async () => {
    if (!user) return;
    const newStatus = commitment.status === 'completed' ? 'pending' : 'completed';
    try {
      await updateMutation.mutateAsync({
        userId: user.uid,
        commitmentId: commitment.id,
        updates: { status: newStatus },
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleStepToggle = async (stepId: string, currentStatus: string) => {
    if (!user) return;
    const newStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    try {
      await stepMutation.mutateAsync({
        userId: user.uid,
        commitmentId: commitment.id,
        stepId,
        status: newStatus,
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleGeneratePlan = async () => {
    if (!user) return;
    try {
      await aiMutation.mutateAsync({ userId: user.uid, commitment });
    } catch (err) {
      console.error(err);
    }
  };

  const steps = commitment.actionPlan?.steps || [];
  const completedSteps = steps.filter((s) => s.status === 'completed').length;
  const progressPercent = steps.length > 0 ? Math.round((completedSteps / steps.length) * 100) : 0;

  // Format date nicely
  const formattedDeadline = new Date(commitment.deadline).toLocaleString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <GlassCard className="relative flex flex-col h-full border border-black/10 dark:border-white/10 p-6 overflow-hidden">
      {/* Mobile back / Close header */}
      <div className="flex items-center justify-between border-b border-black/5 dark:border-white/5 pb-4 mb-4">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
          <span>Commitment details</span>
          {commitment.calendarEventId && (
            <span className="inline-flex items-center gap-1 text-[8px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/10">
              Synced with Google
            </span>
          )}
        </h3>
        <button
          onClick={() => setActiveCommitmentId(null)}
          className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Detail Body */}
      <div className="flex-1 space-y-5 overflow-y-auto pr-1">
        {/* Title & Core Details */}
        <div className="space-y-2">
          <h2 className="text-xl font-bold tracking-tight text-foreground">{commitment.title}</h2>
          <p className="text-sm text-muted-foreground whitespace-pre-line leading-relaxed">
            {commitment.description || 'No notes added.'}
          </p>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/5 dark:border-white/5 text-xs">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Date & Time</span>
            <div className="flex items-center gap-1.5 text-foreground">
              <Calendar className="w-3.5 h-3.5 text-accent" />
              <span className="font-medium truncate" title={formattedDeadline}>
                {new Date(commitment.deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Priority</span>
            <div className="flex items-center gap-1.5">
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                commitment.priority === 'high'
                  ? 'bg-rose-500/10 text-rose-500 border border-rose-500/10'
                  : commitment.priority === 'medium'
                  ? 'bg-blue-500/10 text-blue-500 border border-blue-500/10'
                  : 'bg-slate-500/10 text-slate-500 border border-slate-500/10'
              }`}>
                {commitment.priority}
              </span>
            </div>
          </div>
        </div>

        {/* Action Plan Block */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-accent" />
              <span>AI Proactive Action Plan</span>
            </h3>
            {commitment.actionPlan && (
              <button
                onClick={handleGeneratePlan}
                disabled={aiMutation.isPending}
                className="text-xs flex items-center gap-1 text-accent hover:underline disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${aiMutation.isPending ? 'animate-spin' : ''}`} />
                <span>Regenerate plan</span>
              </button>
            )}
          </div>

          {commitment.actionPlan ? (
            <div className="space-y-4">
              {/* AI Analysis Quote */}
              <div className="p-4 rounded-xl border border-accent/15 bg-accent/[0.02] text-xs leading-relaxed text-foreground flex gap-2.5 items-start">
                <BookOpen className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <p className="italic text-muted-foreground">"{commitment.actionPlan.analysis}"</p>
              </div>

              {/* Progress Summary */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs font-semibold text-muted-foreground">
                  <span>Milestones Complete: {completedSteps}/{steps.length}</span>
                  <span>{progressPercent}%</span>
                </div>
                <div className="h-2 w-full bg-black/5 dark:bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-accent transition-all duration-500" style={{ width: `${progressPercent}%` }} />
                </div>
              </div>

              {/* Step Checklist */}
              <div className="space-y-2.5">
                {steps.map((step) => {
                  const isCompleted = step.status === 'completed';
                  const isDoing = step.status === 'in_progress';
                  const stepDate = new Date(step.dueDate).toLocaleDateString(undefined, { 
                    month: 'short', 
                    day: 'numeric' 
                  });

                  return (
                    <div
                      key={step.id}
                      onClick={() => handleStepToggle(step.id, step.status)}
                      className={`flex gap-3 p-3 rounded-xl border transition-all cursor-pointer text-left ${
                        isCompleted 
                          ? 'bg-black/[0.01] dark:bg-white/[0.01] border-black/5 dark:border-white/5 opacity-60' 
                          : isDoing
                          ? 'border-accent bg-accent/[0.01] dark:bg-accent/[0.01]'
                          : 'border-black/10 dark:border-white/10 hover:border-black/20 dark:hover:border-white/20 hover:bg-black/[0.01] dark:hover:bg-white/[0.01]'
                      }`}
                    >
                      <button className="pt-0.5 text-muted-foreground hover:text-foreground focus:outline-none shrink-0">
                        {isCompleted ? (
                          <CheckCircle2 className="w-4 h-4 text-accent fill-accent/10" />
                        ) : (
                          <Circle className="w-4 h-4 text-black/20 dark:text-white/20" />
                        )}
                      </button>

                      <div className="flex-1 space-y-0.5">
                        <h4 className={`text-xs font-semibold leading-none text-foreground ${isCompleted ? 'line-through text-muted-foreground' : ''}`}>
                          {step.title}
                        </h4>
                        <p className={`text-[10px] text-muted-foreground leading-normal ${isCompleted ? 'line-through' : ''}`}>
                          {step.description}
                        </p>
                        <div className="flex gap-2.5 pt-1 text-[9px] font-semibold text-muted-foreground/80">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-2.5 h-2.5 text-accent" />
                            By {stepDate}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5 text-purple-500" />
                            {step.estimatedHours} hrs
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="text-center p-8 border border-dashed border-black/10 dark:border-white/10 rounded-xl space-y-4">
              {aiMutation.isPending ? (
                <div className="flex flex-col items-center justify-center py-4 space-y-2">
                  <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
                  <p className="text-xs text-muted-foreground">Gemini is structuring a proactive plan...</p>
                </div>
              ) : (
                <>
                  <div className="w-10 h-10 rounded-full bg-accent/5 flex items-center justify-center mx-auto text-accent">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-semibold">Generate Proactive Steps</p>
                    <p className="text-[10px] text-muted-foreground max-w-[200px] mx-auto">
                      Analyze the deadline and receive a breakdown of checkpoints to avoid cramming.
                    </p>
                  </div>
                  <button
                    onClick={handleGeneratePlan}
                    className="mx-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent text-accent-foreground text-xs font-semibold hover:opacity-90 transition-all shadow-sm"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Create AI Action Plan</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Control Actions footer */}
      <div className="flex gap-3 border-t border-black/5 dark:border-white/5 pt-4 mt-4">
        <button
          onClick={handleToggleStatus}
          className={`flex-1 flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
            commitment.status === 'completed'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-950 dark:bg-emerald-950/20 dark:text-emerald-400'
              : 'border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5'
          }`}
        >
          <CheckCircle className="w-4 h-4" />
          <span>{commitment.status === 'completed' ? 'Done' : 'Mark Complete'}</span>
        </button>
        <button
          onClick={handleDelete}
          className="px-4 py-2 rounded-xl border border-rose-200 text-rose-600 dark:border-rose-950 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-all"
          title="Delete commitment"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </GlassCard>
  );
}

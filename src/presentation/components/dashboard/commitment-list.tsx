'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Clock, AlertTriangle, CheckCircle, ArrowRight, ShieldAlert, Check } from 'lucide-react';
import { Commitment, CommitmentType } from '@/core/entities/commitment';
import { useCommitments } from '@/application/hooks/use-commitments-query';
import { useAuthStore } from '@/application/stores/use-auth-store';
import { useCommitmentStore } from '@/application/stores/use-commitment-store';
import { GlassCard } from '@/presentation/components/glass/glass-card';

const TYPE_DECORATOR: Record<CommitmentType, { emoji: string; label: string; bg: string; text: string }> = {
  exam: { emoji: '📝', label: 'Exam', bg: 'bg-amber-500/10 dark:bg-amber-500/20', text: 'text-amber-600 dark:text-amber-400' },
  assignment: { emoji: '💻', label: 'Assignment', bg: 'bg-blue-500/10 dark:bg-blue-500/20', text: 'text-blue-600 dark:text-blue-400' },
  bill_payment: { emoji: '💵', label: 'Bill Payment', bg: 'bg-green-500/10 dark:bg-green-500/20', text: 'text-green-600 dark:text-green-400' },
  meeting: { emoji: '🤝', label: 'Meeting', bg: 'bg-purple-500/10 dark:bg-purple-500/20', text: 'text-purple-600 dark:text-purple-400' },
  interview: { emoji: '👔', label: 'Interview', bg: 'bg-rose-500/10 dark:bg-rose-500/20', text: 'text-rose-600 dark:text-rose-400' },
  other: { emoji: '🔔', label: 'Commitment', bg: 'bg-slate-500/10 dark:bg-slate-500/20', text: 'text-slate-600 dark:text-slate-400' },
};

export function CommitmentList() {
  const { user } = useAuthStore();
  const { data: commitments = [], isLoading, error } = useCommitments(user?.uid);
  const { activeCommitmentId, setActiveCommitmentId, filterType, searchQuery } = useCommitmentStore();

  const getDaysRemainingStr = (deadlineStr: string, status: string) => {
    if (status === 'completed') return 'Completed';
    
    const diffMs = new Date(deadlineStr).getTime() - new Date().getTime();
    if (diffMs < 0) return 'Overdue';

    const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHrs < 24) {
      if (diffHrs === 0) {
        const diffMins = Math.floor(diffMs / (1000 * 60));
        return `${diffMins}m left`;
      }
      return `${diffHrs}h left`;
    }

    const diffDays = Math.ceil(diffHrs / 24);
    return `${diffDays}d left`;
  };

  const getUrgencyColor = (deadlineStr: string, status: string) => {
    if (status === 'completed') return 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400 border-emerald-500/10';
    
    const diffMs = new Date(deadlineStr).getTime() - new Date().getTime();
    if (diffMs < 0) return 'bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400 border-rose-500/10 animate-pulse';

    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    if (diffDays <= 2) {
      return 'bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400 border-amber-500/10';
    }

    return 'bg-black/5 dark:bg-white/5 text-muted-foreground border-transparent';
  };

  // Filter & Search Commitments
  const filteredCommitments = commitments.filter((c) => {
    const matchesFilter = filterType === 'all' || c.type === filterType;
    const matchesSearch =
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.description && c.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2, 3].map((n) => (
          <div key={n} className="h-44 rounded-2xl bg-black/5 dark:bg-white/5 animate-pulse border border-black/5 dark:border-white/5" />
        ))}
      </div>
    );
  }

  if (filteredCommitments.length === 0) {
    return (
      <GlassCard className="flex flex-col items-center justify-center text-center p-12 py-16">
        <div className="w-14 h-14 rounded-2xl bg-accent/5 flex items-center justify-center mb-4 text-accent border border-accent/10">
          <Calendar className="w-6 h-6" />
        </div>
        <h3 className="font-semibold text-base mb-1">All clear for now!</h3>
        <p className="text-sm text-muted-foreground max-w-sm">
          No commitments found. Click "Add Commitment" to schedule one and generate an AI plan.
        </p>
      </GlassCard>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <AnimatePresence mode="popLayout">
        {filteredCommitments.map((c) => {
          const decorator = TYPE_DECORATOR[c.type] || TYPE_DECORATOR.other;
          
          // Calculate steps completed
          const steps = c.actionPlan?.steps || [];
          const completedSteps = steps.filter((s) => s.status === 'completed').length;
          const totalSteps = steps.length;
          const progressPercent = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;
          
          const isSelected = activeCommitmentId === c.id;

          return (
            <motion.div
              key={c.id}
              layoutId={`commitment-card-${c.id}`}
              onClick={() => setActiveCommitmentId(c.id)}
              className="cursor-pointer text-left"
            >
              <GlassCard
                hoverEffect
                className={`h-full flex flex-col justify-between border transition-all ${
                  isSelected 
                    ? 'border-accent bg-accent/[0.03] dark:bg-accent/[0.03] shadow-[0_4px_20px_rgba(99,102,241,0.1)]' 
                    : 'border-black/10 dark:border-white/10'
                }`}
              >
                <div>
                  {/* Top Header Row */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${decorator.bg} ${decorator.text}`}>
                      <span className="mr-1">{decorator.emoji}</span>
                      {decorator.label}
                    </span>

                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border transition-colors ${getUrgencyColor(c.deadline, c.status)}`}>
                      {c.status === 'completed' ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      <span>{getDaysRemainingStr(c.deadline, c.status)}</span>
                    </span>
                  </div>

                  {/* Title & Description */}
                  <h3 className="font-semibold text-base line-clamp-1 mb-1 tracking-tight text-foreground">
                    {c.title}
                  </h3>
                  <p className="text-xs text-muted-foreground line-clamp-2 min-h-[32px] mb-4">
                    {c.description || 'No notes added.'}
                  </p>
                </div>

                {/* Bottom Stats Row */}
                <div className="space-y-3 pt-3 border-t border-black/5 dark:border-white/5">
                  {totalSteps > 0 ? (
                    <div className="space-y-1">
                      <div className="flex justify-between items-center text-[10px] font-semibold text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <span className="inline-block w-1.5 h-1.5 rounded-full bg-accent animate-pulse-slow" />
                          Proactive Steps: {completedSteps}/{totalSteps}
                        </span>
                        <span>{progressPercent}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-black/5 dark:bg-white/5 rounded-full overflow-hidden">
                        <motion.div
                          className="h-full bg-accent"
                          initial={{ width: 0 }}
                          animate={{ width: `${progressPercent}%` }}
                          transition={{ duration: 0.5, ease: 'easeOut' }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-between items-center text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                      <span className="flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        AI plan missing
                      </span>
                      <span className="flex items-center gap-0.5 text-accent hover:underline">
                        Generate plan
                        <ArrowRight className="w-2.5 h-2.5" />
                      </span>
                    </div>
                  )}

                  {/* Date format */}
                  <div className="flex justify-between items-center text-[10px] text-muted-foreground">
                    <span>
                      Due: {new Date(c.deadline).toLocaleDateString(undefined, { 
                        month: 'short', 
                        day: 'numeric', 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </span>
                    {c.priority === 'high' && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-500 font-bold uppercase tracking-wider text-[8px]">
                        High
                      </span>
                    )}
                  </div>
                </div>
              </GlassCard>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

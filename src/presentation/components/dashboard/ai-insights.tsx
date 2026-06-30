'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, BrainCircuit, Lightbulb, Compass, AlertCircle, ArrowRight } from 'lucide-react';
import { Commitment } from '../../../core/entities/commitment';
import { AppUser } from '../../../application/stores/use-auth-store';
import { GlassCard } from '../glass/glass-card';

interface AIInsightsProps {
  commitments: Commitment[];
  user: AppUser | null;
}

export function AIInsights({ commitments, user }: AIInsightsProps) {
  const onboarding = user?.onboarding;

  // 1. Generate Proactive AI suggestion based on timeline and routine
  const getAISuggestion = () => {
    const pendingCommitments = commitments.filter((c) => c.status !== 'completed');
    
    // Check for Overdue items first
    const overdueCommitments = commitments.filter(
      (c) => c.status !== 'completed' && new Date(c.deadline).getTime() < new Date().getTime()
    );
    if (overdueCommitments.length > 0) {
      return {
        type: 'danger',
        title: 'Overdue Commitments Detected',
        text: `You have ${overdueCommitments.length} overdue milestones (e.g. "${overdueCommitments[0].title}"). Use the AI action plan details card to reschedule them immediately to keep your calendar organized.`,
        action: 'View Overdue'
      };
    }

    if (pendingCommitments.length === 0) {
      return {
        type: 'success',
        title: 'Timeline is completely clear',
        text: 'Sensational job! You are 100% caught up. Rest up or schedule a self-care slot to recharge your energy.',
        action: 'Schedule Break'
      };
    }

    // Check for close high-priority commitment
    const nextHigh = pendingCommitments.find((c) => c.priority === 'high');
    if (nextHigh) {
      const steps = nextHigh.actionPlan?.steps || [];
      const nextStep = steps.find((s) => s.status !== 'completed');
      
      const workHoursText = onboarding 
        ? `during your active hours today (${onboarding.workingHoursStart} - ${onboarding.workingHoursEnd})` 
        : 'today';

      if (nextStep) {
        return {
          type: 'info',
          title: `Focus on ${nextHigh.title}`,
          text: `With the deadline approaching, dedicate some time ${workHoursText} to complete the step: "${nextStep.title}" (${nextStep.estimatedHours}h estimated).`,
          action: 'Go to Plan'
        };
      }
    }

    // Default general advice
    const nextCommitment = pendingCommitments[0];
    return {
      type: 'info',
      title: 'Ready for your next milestone?',
      text: `Let's tackle "${nextCommitment.title}". Spaced checkpoints will prevent any stressful last-minute cramming sessions.`,
      action: 'Open Checklist'
    };
  };

  const suggestion = getAISuggestion();

  // 2. Productivity Style-based Motivation Insight
  const getMotivationalInsight = () => {
    const style = onboarding?.productivityStyle || 'deep_work';
    
    switch (style) {
      case 'deep_work':
        return {
          title: 'Deep Work Philosophy',
          quote: '“Focus on the wildly important.” Block out a single 90-minute slot this morning. Close all browser tabs, silence your phone, and build uninterrupted momentum.',
          tip: 'Tip: Work best during peak hours.'
        };
      case 'pomodoro':
        return {
          title: 'Pomodoro Flow State',
          quote: 'Do not look at the size of the final project. Just commit to doing one single 25-minute segment. Once the timer starts, the resistance to work fades away.',
          tip: 'Tip: 5-min breaks prevent burnout.'
        };
      case 'time_blocking':
        return {
          title: 'Time Blocking Mastery',
          quote: 'A schedule blocks distractions. By assigning a specific time block for your commitments today, you free up mental space. Focus only on the blocked task.',
          tip: 'Tip: Leave buffer blocks for spillover.'
        };
      default:
        return {
          title: 'Adaptive Flow State',
          quote: 'Listen to your body. Tackle high-energy writing or design tasks when you feel refreshed, and save admin work or bill payments for low-energy dips.',
          tip: 'Tip: Progress is progress, no matter how small.'
        };
    }
  };

  const motivation = getMotivationalInsight();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      
      {/* AI Suggestion Card */}
      <GlassCard className="border border-black/10 dark:border-white/10 p-6 flex flex-col justify-between">
        <div className="space-y-3 text-left">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
              suggestion.type === 'danger'
                ? 'bg-rose-500/10 border-rose-500/20 text-rose-500'
                : suggestion.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
                : 'bg-accent/10 border-accent/20 text-accent'
            }`}>
              <BrainCircuit className="w-4 h-4 animate-pulse-slow" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">AI Suggestion</span>
              <h3 className="text-sm font-semibold tracking-tight text-foreground">{suggestion.title}</h3>
            </div>
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed">
            {suggestion.text}
          </p>
        </div>

        <button 
          className={`flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider mt-4 w-fit hover:underline ${
            suggestion.type === 'danger' ? 'text-rose-500' : 'text-accent'
          }`}
        >
          <span>{suggestion.action}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </GlassCard>

      {/* Motivational Insights Card */}
      <GlassCard className="border border-black/10 dark:border-white/10 p-6 flex flex-col justify-between">
        <div className="space-y-3 text-left">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500">
              <Lightbulb className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Motivational Insights</span>
              <h3 className="text-sm font-semibold tracking-tight text-foreground">{motivation.title}</h3>
            </div>
          </div>

          <p className="text-xs italic text-muted-foreground leading-relaxed">
            {motivation.quote}
          </p>
        </div>

        <span className="text-[9px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-widest mt-4">
          {motivation.tip}
        </span>
      </GlassCard>

    </div>
  );
}

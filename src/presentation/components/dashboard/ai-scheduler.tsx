'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, Calendar, Trash2, ArrowUp, ArrowDown, Info, 
  BrainCircuit, CheckCircle, RefreshCw, AlertCircle, Coffee, Clock
} from 'lucide-react';
import { useAuthStore } from '../../../application/stores/use-auth-store';
import { useTasks, useGenerateDailySchedule, useSyncScheduleToGoogle } from '../../../application/hooks/use-tasks-query';
import { useCommitments } from '../../../application/hooks/use-commitments-query';
import { GlassCard } from '../glass/glass-card';

interface TimeBlock {
  id: string;
  title: string;
  type: 'work_session' | 'break' | 'commitment';
  startHour: number;
  startMin: number;
  endHour: number;
  endMin: number;
  taskId?: string;
  reasoning: string;
}

export function AIScheduler() {
  const { user } = useAuthStore();
  const { data: tasks = [] } = useTasks(user?.uid);
  const { data: commitments = [] } = useCommitments(user?.uid);

  const generateMutation = useGenerateDailySchedule();
  const syncMutation = useSyncScheduleToGoogle();

  const [schedule, setSchedule] = useState<TimeBlock[]>([]);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [syncSuccess, setSyncSuccess] = useState(false);

  const onboarding = user?.onboarding;
  const wakeHour = onboarding ? parseInt(onboarding.wakeTime.split(':')[0]) : 7;
  const sleepHour = onboarding ? parseInt(onboarding.sleepTime.split(':')[0]) : 23;

  // Load schedule from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined' && user) {
      const saved = localStorage.getItem(`lastminute_schedule_${user.uid}`);
      if (saved) {
        setSchedule(JSON.parse(saved));
      }
    }
  }, [user]);

  // Helper to save schedule
  const saveSchedule = (newSchedule: TimeBlock[]) => {
    setSchedule(newSchedule);
    if (typeof window !== 'undefined' && user) {
      localStorage.setItem(`lastminute_schedule_${user.uid}`, JSON.stringify(newSchedule));
    }
  };

  const handleGenerate = async () => {
    if (!user) return;
    try {
      const blocks = await generateMutation.mutateAsync({
        tasks,
        commitments,
        onboarding: user.onboarding,
      });
      saveSchedule(blocks);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSyncToGoogle = async () => {
    if (!user || schedule.length === 0) return;
    try {
      await syncMutation.mutateAsync({
        userId: user.uid,
        timeBlocks: schedule,
      });
      setSyncSuccess(true);
      setTimeout(() => setSyncSuccess(false), 3000);
    } catch (e) {
      console.error(e);
    }
  };

  const handleClear = () => {
    saveSchedule([]);
    setSelectedBlockId(null);
  };

  // Shift Block Hour bounds (interactive time editing)
  const shiftBlock = (blockId: string, dir: 'up' | 'down') => {
    const amount = dir === 'up' ? -1 : 1;
    const updated = schedule.map((block) => {
      if (block.id !== blockId) return block;

      let newStartH = block.startHour + amount;
      let newEndH = block.endHour + amount;

      // Bound bounds within wake and sleep limits
      if (newStartH < wakeHour) {
        newStartH = wakeHour;
        newEndH = wakeHour + (block.endHour - block.startHour);
      }
      if (newEndH > sleepHour) {
        newEndH = sleepHour;
        newStartH = sleepHour - (block.endHour - block.startHour);
      }

      return {
        ...block,
        startHour: newStartH,
        endHour: newEndH,
      };
    });

    // Sort chronologically by startHour and startMin
    updated.sort((a, b) => (a.startHour * 60 + a.startMin) - (b.startHour * 60 + b.startMin));
    saveSchedule(updated);
  };

  const deleteBlock = (blockId: string) => {
    const filtered = schedule.filter((b) => b.id !== blockId);
    saveSchedule(filtered);
    if (selectedBlockId === blockId) setSelectedBlockId(null);
  };

  const formatTime = (h: number, m: number) => {
    const ampm = h >= 12 ? 'PM' : 'AM';
    const displayH = h === 0 ? 12 : h > 12 ? h - 12 : h;
    const displayM = m < 10 ? `0${m}` : m;
    return `${displayH}:${displayM} ${ampm}`;
  };

  const hoursRange = Array.from(
    { length: sleepHour - wakeHour + 1 },
    (_, i) => wakeHour + i
  );

  return (
    <div className="space-y-6">
      
      {/* Configuration Header controls */}
      <GlassCard className="border border-black/10 dark:border-white/10 p-5 flex flex-col sm:flex-row justify-between items-center gap-4 text-left">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-accent font-bold text-sm">
            <BrainCircuit className="w-4 h-4 animate-pulse-slow" />
            <span>AI Daily Scheduler Workspace</span>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed max-w-xl">
            Auto-generate a conflict-free daily focus schedule based on task difficulties, deadlines, and active hours. Shift slots dynamically and sync directly with Google Calendar.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 w-full sm:w-auto">
          {schedule.length > 0 && (
            <button
              onClick={handleClear}
              className="px-3.5 py-2 rounded-xl border border-black/10 dark:border-white/10 text-muted-foreground text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 active:scale-[0.98] transition-all"
            >
              Clear
            </button>
          )}
          
          {schedule.length > 0 && (
            <button
              onClick={handleSyncToGoogle}
              disabled={syncMutation.isPending}
              className="px-3.5 py-2 rounded-xl border border-accent/20 bg-accent/5 hover:bg-accent/10 text-accent text-xs font-semibold active:scale-[0.98] transition-all flex items-center gap-1.5"
            >
              {syncMutation.isPending ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : syncSuccess ? (
                <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Calendar className="w-3.5 h-3.5" />
              )}
              <span>{syncSuccess ? 'Synced!' : 'Sync to Google Calendar'}</span>
            </button>
          )}

          <button
            onClick={handleGenerate}
            disabled={generateMutation.isPending || tasks.length === 0}
            className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-accent text-accent-foreground text-xs font-semibold hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(99,102,241,0.2)]"
          >
            {generateMutation.isPending ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Generating plan...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate Today's Plan</span>
              </>
            )}
          </button>
        </div>
      </GlassCard>

      {/* Main Timeline Board */}
      <GlassCard className="border border-black/10 dark:border-white/10 p-6 flex flex-col min-h-[500px] text-left">
        
        {schedule.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-12 py-24">
            <Calendar className="w-10 h-10 text-muted-foreground opacity-30 mb-3" />
            <h4 className="font-semibold text-xs text-muted-foreground">No daily schedule generated yet</h4>
            <p className="text-[10px] text-muted-foreground/60 max-w-[240px] mt-0.5 leading-relaxed">
              Ensure you have pending tasks in your Granular Task Boards, then click "Generate Today's Plan" to formulate focus sessions and recharge breaks.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            
            {/* Loop through each active hour */}
            {hoursRange.map((hour) => {
              const hourBlocks = schedule.filter((b) => b.startHour === hour);
              const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
              const ampm = hour >= 12 ? 'PM' : 'AM';

              return (
                <div key={hour} className="flex gap-4 group relative items-start">
                  
                  {/* Left: Hour label */}
                  <div className="w-12 text-right shrink-0 pt-2 text-[9px] font-bold text-muted-foreground uppercase tracking-widest">
                    {displayHour} {ampm}
                  </div>

                  {/* Middle track dot/line */}
                  <div className="relative flex flex-col items-center shrink-0 self-stretch">
                    <div className="w-2 h-2 rounded-full border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 group-hover:bg-accent transition-colors mt-3" />
                    <div className="w-px flex-1 bg-black/5 dark:bg-white/5 min-h-[60px]" />
                  </div>

                  {/* Right: Scheduled time slots */}
                  <div className="flex-1 space-y-3 pb-4">
                    {hourBlocks.map((block) => {
                      const isSelected = selectedBlockId === block.id;
                      
                      let cardColor = 'border-accent/20 bg-accent/5 text-accent';
                      let badge = 'Focus Session';
                      let icon = Clock;

                      if (block.type === 'break') {
                        cardColor = 'border-emerald-500/20 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400';
                        badge = 'Break';
                        icon = Coffee;
                      }

                      return (
                        <div
                          key={block.id}
                          className={`relative flex flex-col gap-1.5 p-4 rounded-xl border transition-all ${cardColor}`}
                        >
                          {/* Title and Badge row */}
                          <div className="flex justify-between items-start gap-1">
                            <div>
                              <h4 className="text-xs font-bold leading-tight text-foreground flex items-center gap-1.5">
                                {React.createElement(icon, { className: "w-3.5 h-3.5 shrink-0" })}
                                <span>{block.title}</span>
                              </h4>
                              <span className="text-[8px] font-bold opacity-75 block mt-1">
                                {formatTime(block.startHour, block.startMin)} - {formatTime(block.endHour, block.endMin)}
                              </span>
                            </div>

                            {/* Interactive shift/action controls */}
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => shiftBlock(block.id, 'up')}
                                className="p-1 rounded bg-black/5 dark:bg-white/10 hover:bg-black/10 text-muted-foreground hover:text-foreground"
                                title="Move time up"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => shiftBlock(block.id, 'down')}
                                className="p-1 rounded bg-black/5 dark:bg-white/10 hover:bg-black/10 text-muted-foreground hover:text-foreground"
                                title="Move time down"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => deleteBlock(block.id)}
                                className="p-1 rounded hover:bg-rose-500/10 text-muted-foreground hover:text-rose-500 ml-1"
                                title="Remove slot"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          {/* Reasoning expander */}
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => setSelectedBlockId(isSelected ? null : block.id)}
                              className="text-[9px] font-bold uppercase tracking-wider text-accent hover:underline flex items-center gap-0.5"
                            >
                              <Info className="w-3 h-3" />
                              <span>AI Reasoning</span>
                            </button>
                          </div>

                          <AnimatePresence>
                            {isSelected && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="overflow-hidden"
                              >
                                <div className="mt-2 p-2.5 rounded-lg bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 text-[9px] leading-relaxed text-muted-foreground">
                                  {block.reasoning}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>

                        </div>
                      );
                    })}

                    {hourBlocks.length === 0 && (
                      <div className="h-6 flex items-center">
                        <span className="text-[9px] text-muted-foreground/30 italic group-hover:text-muted-foreground/50 transition-colors">
                          Empty block
                        </span>
                      </div>
                    )}

                  </div>

                </div>
              );
            })}

          </div>
        )}

      </GlassCard>

    </div>
  );
}

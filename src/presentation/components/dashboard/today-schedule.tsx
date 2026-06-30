'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { useAuthStore } from '../../../application/stores/use-auth-store';
import { useCommitmentStore } from '../../../application/stores/use-commitment-store';
import { Commitment } from '../../../core/entities/commitment';
import { useUpdateStepStatus } from '../../../application/hooks/use-commitments-query';
import { Clock, Calendar, CheckSquare, Sparkles } from 'lucide-react';
import { GlassCard } from '../glass/glass-card';

interface TodayScheduleProps {
  commitments: Commitment[];
}

interface TimelineItem {
  id: string;
  commitmentId: string;
  title: string;
  type: 'commitment' | 'step';
  hour: number;
  timeStr: string;
  color: string;
  status: 'pending' | 'in_progress' | 'completed';
  description?: string;
  originalStep?: any;
}

export function TodaySchedule({ commitments }: TodayScheduleProps) {
  const { user } = useAuthStore();
  const { selectedDate, setSelectedDate, setActiveCommitmentId } = useCommitmentStore();
  const stepMutation = useUpdateStepStatus();

  const onboarding = user?.onboarding;
  
  // Active hours bounds
  const wakeHour = onboarding ? parseInt(onboarding.wakeTime.split(':')[0]) : 7;
  const sleepHour = onboarding ? parseInt(onboarding.sleepTime.split(':')[0]) : 23;

  // 1. Generate Week Days Slider
  const getWeekDays = () => {
    const days: { dateStr: string; dayName: string; dayNum: number }[] = [];
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const isoString = d.toISOString().split('T')[0];
      days.push({
        dateStr: isoString,
        dayName: i === 0 ? 'Today' : weekdays[d.getDay()],
        dayNum: d.getDate(),
      });
    }
    return days;
  };

  const weekDays = getWeekDays();

  // 2. Filter & Organize items for the selected day
  const getTimelineItems = (): TimelineItem[] => {
    const items: TimelineItem[] = [];

    commitments.forEach((c) => {
      const cDate = new Date(c.deadline);
      const cDateStr = c.deadline.split('T')[0];

      // Add commitment if due on selected date
      if (cDateStr === selectedDate) {
        items.push({
          id: c.id,
          commitmentId: c.id,
          title: c.title,
          type: 'commitment',
          hour: cDate.getHours(),
          timeStr: cDate.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }),
          color: 'border-accent bg-accent/5 text-accent',
          status: c.status === 'completed' ? 'completed' : 'pending',
          description: c.description,
        });
      }

      // Add subtask steps if due on selected date
      const steps = c.actionPlan?.steps || [];
      steps.forEach((s) => {
        const sDate = new Date(s.dueDate);
        const sDateStr = s.dueDate.split('T')[0];

        if (sDateStr === selectedDate) {
          items.push({
            id: s.id,
            commitmentId: c.id,
            title: s.title,
            type: 'step',
            hour: sDate.getHours(),
            timeStr: sDate.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }),
            color: 'border-purple-500 bg-purple-500/5 text-purple-600 dark:text-purple-400',
            status: s.status,
            description: s.description,
            originalStep: s,
          });
        }
      });
    });

    // Sort chronologically by hour
    return items.sort((a, b) => a.hour - b.hour);
  };

  const timelineItems = getTimelineItems();

  const handleItemClick = (item: TimelineItem) => {
    if (item.type === 'commitment') {
      setActiveCommitmentId(item.id);
    } else {
      // For subtasks, clicking toggles status
      if (user) {
        const newStatus = item.status === 'completed' ? 'pending' : 'completed';
        stepMutation.mutate({
          userId: user.uid,
          commitmentId: item.commitmentId,
          stepId: item.id,
          status: newStatus,
        });
      }
    }
  };

  // Generate hour slots from wakeHour to sleepHour
  const hoursRange = Array.from(
    { length: sleepHour - wakeHour + 1 },
    (_, i) => wakeHour + i
  );

  return (
    <GlassCard className="border border-black/10 dark:border-white/10 p-6 flex flex-col h-full min-h-[500px]">
      
      {/* 1. Week Day Slider */}
      <div className="flex items-center justify-between pb-4 border-b border-black/5 dark:border-white/5 mb-5 overflow-x-auto scrollbar-none gap-2">
        {weekDays.map((day) => {
          const isSelected = selectedDate === day.dateStr;
          return (
            <button
              key={day.dateStr}
              onClick={() => setSelectedDate(day.dateStr)}
              className={`flex flex-col items-center justify-center p-2.5 rounded-xl border min-w-[50px] transition-all ${
                isSelected
                  ? 'bg-foreground border-foreground text-background scale-[1.04] shadow-sm'
                  : 'bg-black/[0.01] dark:bg-white/[0.01] border-black/5 dark:border-white/5 text-muted-foreground hover:bg-black/[0.03] dark:hover:bg-white/[0.03]'
              }`}
            >
              <span className="text-[9px] font-bold uppercase tracking-wider">{day.dayName}</span>
              <span className="text-sm font-extrabold mt-0.5">{day.dayNum}</span>
            </button>
          );
        })}
      </div>

      {/* 2. Timeline Grid */}
      <div className="flex-1 overflow-y-auto pr-1">
        
        {timelineItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center p-12 h-full min-h-[300px]">
            <Calendar className="w-8 h-8 text-muted-foreground opacity-30 mb-2" />
            <h4 className="font-semibold text-xs text-muted-foreground">Nothing scheduled for this day</h4>
            <p className="text-[10px] text-muted-foreground/60 max-w-[200px] mt-0.5">
              Add commitments or tasks using the command bar above to schedule study or preparation checkpoints.
            </p>
          </div>
        ) : (
          <div className="relative space-y-4">
            
            {/* Timeline hour items */}
            {hoursRange.map((hour) => {
              // Find items matching this hour
              const hourItems = timelineItems.filter((item) => item.hour === hour);
              const ampm = hour >= 12 ? 'PM' : 'AM';
              const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;

              return (
                <div key={hour} className="flex gap-4 group relative text-left">
                  {/* Left Side: Time */}
                  <div className="w-12 text-right shrink-0 pt-1 text-[9px] font-bold text-muted-foreground uppercase tracking-wider">
                    {displayHour} {ampm}
                  </div>

                  {/* Divider line */}
                  <div className="relative flex flex-col items-center shrink-0">
                    <div className="w-1.5 h-1.5 rounded-full border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 group-hover:bg-accent transition-colors mt-2" />
                    <div className="w-px flex-1 bg-black/5 dark:bg-white/5 min-h-[50px]" />
                  </div>

                  {/* Right Side: Event Card */}
                  <div className="flex-1 space-y-2">
                    {hourItems.map((item) => {
                      const isComp = item.status === 'completed';

                      return (
                        <div
                          key={item.id}
                          onClick={() => handleItemClick(item)}
                          className={`p-3 rounded-xl border text-left cursor-pointer transition-all hover:translate-x-0.5 ${item.color} ${
                            isComp ? 'opacity-50 line-through' : ''
                          }`}
                        >
                          <div className="flex justify-between items-start gap-1">
                            <h4 className="text-xs font-semibold leading-tight">
                              {item.title}
                            </h4>
                            <span className="text-[8px] font-semibold shrink-0 uppercase tracking-widest bg-black/5 dark:bg-white/10 px-1.5 py-0.5 rounded leading-none">
                              {item.type === 'commitment' ? 'Deadline' : 'Subtask'}
                            </span>
                          </div>
                          
                          {item.description && (
                            <p className="text-[10px] text-muted-foreground line-clamp-1 mt-1 font-normal leading-normal">
                              {item.description}
                            </p>
                          )}
                          
                          <span className="text-[8px] font-semibold opacity-70 block mt-1.5">
                            Scheduled at {item.timeStr}
                          </span>
                        </div>
                      );
                    })}
                    
                    {hourItems.length === 0 && (
                      <div className="h-6 flex items-center">
                        <span className="text-[9px] text-muted-foreground/30 italic group-hover:text-muted-foreground/50 transition-colors">
                          Free slot
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

          </div>
        )}
      </div>

    </GlassCard>
  );
}

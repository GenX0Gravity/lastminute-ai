'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Task } from '../../core/entities/task';
import { useTasks, useUpdateTask } from '../../application/hooks/use-tasks-query';
import { useAuthStore } from '../../application/stores/use-auth-store';

export interface IntelligentReminder {
  id: string;
  type: 
    | 'deadline_approaching' 
    | 'calendar_conflict' 
    | 'task_longer' 
    | 'idle' 
    | 'location' 
    | 'morning' 
    | 'night' 
    | 'context' 
    | 'escalation';
  title: string;
  reason: string;
  suggestedAction: {
    label: string;
    type: 'reschedule' | 'increase_priority' | 'split_task' | 'take_break' | 'none';
    proposedValue?: string;
    taskId?: string;
  };
  estCompletionTime: string;
  nextBestTask: string;
  timestamp: Date;
  read: boolean;
}

interface IntelligentReminderContextType {
  reminders: IntelligentReminder[];
  unreadCount: number;
  markAllAsRead: () => void;
  speakReminder: (reminder: IntelligentReminder) => void;
  applyAction: (reminder: IntelligentReminder) => Promise<void>;
  generateDemoReminders: () => void;
}

const IntelligentReminderContext = createContext<IntelligentReminderContextType | undefined>(undefined);

export function IntelligentReminderProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuthStore();
  const { data: tasks = [] } = useTasks(user?.uid);
  const updateMutation = useUpdateTask();

  const [reminders, setReminders] = useState<IntelligentReminder[]>([]);
  const unreadCount = reminders.filter((r) => !r.read).length;

  // Background diagnostics checking tasks list
  useEffect(() => {
    if (tasks.length === 0) return;

    const newReminders: IntelligentReminder[] = [];

    // Check 1: Task taking longer
    const runningLongTasks = tasks.filter(
      (t) => t.status === 'in_progress' && t.actualDuration > t.estimatedDuration
    );
    runningLongTasks.forEach((t) => {
      const id = `longer-${t.id}`;
      if (!reminders.some((r) => r.id === id)) {
        newReminders.push({
          id,
          type: 'task_longer',
          title: `Overtime alert: ${t.title}`,
          reason: `Task "${t.title}" is running overtime. Actual duration (${t.actualDuration}h) has exceeded estimated focus block (${t.estimatedDuration}h).`,
          suggestedAction: {
            label: 'Take 5-Minute Recharge Break',
            type: 'take_break',
            taskId: t.id,
          },
          estCompletionTime: `${t.estimatedDuration} hours`,
          nextBestTask: getNextBestTaskSuggestion(t.id),
          timestamp: new Date(),
          read: false,
        });
      }
    });

    // Check 2: Deadline approaching
    const today = new Date();
    const urgentTasks = tasks.filter((t) => {
      if (t.status === 'completed') return false;
      const due = new Date(t.deadline);
      const diffHrs = (due.getTime() - today.getTime()) / (1000 * 60 * 60);
      return diffHrs > 0 && diffHrs < 12 && t.completionPercent < 30;
    });

    urgentTasks.forEach((t) => {
      const id = `urgent-${t.id}`;
      if (!reminders.some((r) => r.id === id)) {
        newReminders.push({
          id,
          type: 'deadline_approaching',
          title: `Imminent Deadline: ${t.title}`,
          reason: `Task "${t.title}" is due in less than 12 hours and completion progress is critically low (${t.completionPercent}%).`,
          suggestedAction: {
            label: 'Escalate Priority to High',
            type: 'increase_priority',
            proposedValue: 'high',
            taskId: t.id,
          },
          estCompletionTime: `${t.estimatedDuration || 1} hours`,
          nextBestTask: getNextBestTaskSuggestion(t.id),
          timestamp: new Date(),
          read: false,
        });
      }
    });

    // Check 3: Escalation for Overdue tasks
    const overdueTasks = tasks.filter(
      (t) => t.status !== 'completed' && new Date(t.deadline) < today && t.priority === 'high'
    );
    overdueTasks.forEach((t) => {
      const id = `escalate-${t.id}`;
      if (!reminders.some((r) => r.id === id)) {
        // Compute reschedule date (+2 days)
        const nextD = new Date();
        nextD.setDate(nextD.getDate() + 2);
        const nextDStr = nextD.toISOString().split('T')[0];

        newReminders.push({
          id,
          type: 'escalation',
          title: `Overdue Critical Task: ${t.title}`,
          reason: `Overdue alert. Critical high-priority task "${t.title}" is clogging up your planner timeline.`,
          suggestedAction: {
            label: 'Reschedule Deadline +2 Days',
            type: 'reschedule',
            proposedValue: nextDStr,
            taskId: t.id,
          },
          estCompletionTime: `${t.estimatedDuration || 1.5} hours`,
          nextBestTask: getNextBestTaskSuggestion(t.id),
          timestamp: new Date(),
          read: false,
        });
      }
    });

    if (newReminders.length > 0) {
      setReminders((prev) => [...newReminders, ...prev]);
    }
  }, [tasks]);

  // Find next best task (excluding the active one)
  const getNextBestTaskSuggestion = (excludeId?: string) => {
    const candidate = tasks.find(
      (t) => t.id !== excludeId && t.status !== 'completed' && t.priority === 'high'
    );
    const fallback = tasks.find((t) => t.id !== excludeId && t.status !== 'completed');
    
    if (candidate) {
      return `${candidate.title} (Priority: ${candidate.priority})`;
    } else if (fallback) {
      return `${fallback.title} (Priority: ${fallback.priority})`;
    }
    return 'Create more focus targets in planner';
  };

  const markAllAsRead = () => {
    setReminders((prev) => prev.map((r) => ({ ...r, read: true })));
  };

  // Browser Speech Synthesis Voice read out support
  const speakReminder = (reminder: IntelligentReminder) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    // Stop current speech
    window.speechSynthesis.cancel();

    const voiceText = `
      Attention. ${reminder.title}.
      Reason: ${reminder.reason}.
      Suggested Action: ${reminder.suggestedAction.label}.
      Estimated time: ${reminder.estCompletionTime}.
      Next best task: ${reminder.nextBestTask}.
    `;

    const utterance = new SpeechSynthesisUtterance(voiceText);
    utterance.rate = 0.95; // Slightly slower for readability
    window.speechSynthesis.speak(utterance);
  };

  // Apply action and update database
  const applyAction = async (reminder: IntelligentReminder) => {
    if (!user || !reminder.suggestedAction.taskId) return;
    const { taskId, type, proposedValue } = reminder.suggestedAction;

    try {
      let updates: Partial<Task> = {};
      
      if (type === 'increase_priority' && proposedValue) {
        updates.priority = proposedValue as any;
      } else if (type === 'reschedule' && proposedValue) {
        updates.deadline = new Date(proposedValue).toISOString();
      } else if (type === 'take_break') {
        // Mock shifting active working session
        updates.status = 'todo';
      }

      await updateMutation.mutateAsync({
        userId: user.uid,
        taskId,
        updates,
      });

      // Remove this reminder since remedy is applied
      setReminders((prev) => prev.filter((r) => r.id !== reminder.id));
    } catch (e) {
      console.error('Failed to apply reminder remedy:', e);
    }
  };

  // Generate demo alerts for verification
  const generateDemoReminders = () => {
    const demo: IntelligentReminder[] = [
      {
        id: 'demo-conflict',
        type: 'calendar_conflict',
        title: 'Timeline Schedule Overlap',
        reason: 'Conflict detected: "Submit Code Audit" overlaps with your Google Calendar event "Product Sprint Sync" at 14:30.',
        suggestedAction: {
          label: 'Shift focus block by 1 hour',
          type: 'none',
        },
        estCompletionTime: '2.0 hours',
        nextBestTask: getNextBestTaskSuggestion(),
        timestamp: new Date(),
        read: false,
      },
      {
        id: 'demo-idle',
        type: 'idle',
        title: 'Idle Time Alert',
        reason: 'Inactive Focus Detected: You have been idle for 20 minutes outside your routine recharge breaks.',
        suggestedAction: {
          label: 'Launch Focus Block now',
          type: 'none',
        },
        estCompletionTime: '45 minutes',
        nextBestTask: getNextBestTaskSuggestion(),
        timestamp: new Date(),
        read: false,
      },
    ];

    setReminders((prev) => [...demo, ...prev]);
  };

  return (
    <IntelligentReminderContext.Provider
      value={{
        reminders,
        unreadCount,
        markAllAsRead,
        speakReminder,
        applyAction,
        generateDemoReminders,
      }}
    >
      {children}
    </IntelligentReminderContext.Provider>
  );
}

export function useIntelligentReminders() {
  const context = useContext(IntelligentReminderContext);
  if (!context) {
    throw new Error('useIntelligentReminders must be used within an IntelligentReminderProvider');
  }
  return context;
}

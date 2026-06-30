'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, Bell, AlertTriangle, Calendar, Clock, Volume2, 
  ArrowRight, ShieldAlert, Zap, Compass, CheckCircle
} from 'lucide-react';
import { useIntelligentReminders, IntelligentReminder } from '../../providers/intelligent-reminder-provider';

interface ReminderDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ReminderDrawer({ isOpen, onClose }: ReminderDrawerProps) {
  const { 
    reminders, 
    markAllAsRead, 
    speakReminder, 
    applyAction,
    generateDemoReminders
  } = useIntelligentReminders();

  if (!isOpen) return null;

  const getTypeIcon = (type: IntelligentReminder['type']) => {
    switch (type) {
      case 'deadline_approaching':
        return <ShieldAlert className="w-4 h-4 text-rose-500" />;
      case 'calendar_conflict':
        return <Calendar className="w-4 h-4 text-amber-500" />;
      case 'task_longer':
        return <Clock className="w-4 h-4 text-amber-500" />;
      case 'idle':
        return <Zap className="w-4 h-4 text-sky-500" />;
      case 'escalation':
        return <AlertTriangle className="w-4 h-4 text-rose-500 animate-pulse-slow" />;
      default:
        return <Bell className="w-4 h-4 text-accent" />;
    }
  };

  const getTypeBadgeStyle = (type: IntelligentReminder['type']) => {
    switch (type) {
      case 'deadline_approaching':
      case 'escalation':
        return 'bg-rose-500/10 text-rose-500 border-rose-500/20';
      case 'calendar_conflict':
      case 'task_longer':
        return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      case 'idle':
        return 'bg-sky-500/10 text-sky-500 border-sky-500/20';
      default:
        return 'bg-accent/10 text-accent border-accent/20';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/30 backdrop-blur-xs" onClick={onClose} />

      {/* Drawer panel */}
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="relative z-10 w-full max-w-md bg-background/95 border-l border-black/10 dark:border-white/10 shadow-2xl h-full flex flex-col text-left"
      >
        {/* Header */}
        <div className="p-4 border-b border-black/5 dark:border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Bell className="w-4 h-4 text-accent animate-pulse-slow" />
            <span className="text-xs font-bold uppercase tracking-wider">Intelligent Alerts Center</span>
          </div>
          
          <div className="flex items-center gap-2">
            <button 
              onClick={generateDemoReminders}
              className="px-2 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-[9px] font-bold uppercase text-accent border border-accent/15"
            >
              Test Diagnostics
            </button>
            <button onClick={onClose} className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Action Controls row */}
        {reminders.length > 0 && (
          <div className="px-6 py-3 bg-black/[0.01] dark:bg-white/[0.01] border-b border-black/5 dark:border-white/5 flex justify-between items-center text-xs">
            <span className="text-muted-foreground font-semibold">{reminders.length} active alerts</span>
            <button onClick={markAllAsRead} className="text-accent hover:underline font-bold text-[10px] uppercase">
              Mark all as read
            </button>
          </div>
        )}

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <AnimatePresence initial={false}>
            {reminders.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-center text-muted-foreground space-y-2">
                <Bell className="w-8 h-8 opacity-25" />
                <span className="text-[10px] font-bold uppercase tracking-widest">No active alerts</span>
                <p className="text-xs max-w-[200px]">AI Diagnostics will warn you when deadlines overlap or tasks overrun.</p>
              </div>
            ) : (
              reminders.map((reminder) => (
                <motion.div
                  key={reminder.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 50 }}
                  className={`p-4 rounded-2xl border transition-all ${
                    reminder.read 
                      ? 'bg-black/[0.01] dark:bg-white/[0.01] border-black/5 dark:border-white/5 opacity-80' 
                      : 'bg-accent/[0.01] border-accent/20 shadow-xs'
                  }`}
                >
                  {/* Top line type badge & timestamp */}
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-widest border flex items-center gap-1 ${getTypeBadgeStyle(reminder.type)}`}>
                      {getTypeIcon(reminder.type)}
                      <span>{reminder.type.replace('_', ' ')}</span>
                    </span>
                    <span className="text-[8px] text-muted-foreground font-semibold">
                      {new Date(reminder.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  {/* Title & Reason */}
                  <h4 className="text-xs font-bold text-foreground mb-1">{reminder.title}</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed mb-3">
                    {reminder.reason}
                  </p>

                  {/* Metadata fields: Est. Completion & Next Best Task */}
                  <div className="grid grid-cols-1 gap-2 bg-black/5 dark:bg-white/5 p-3 rounded-xl mb-4 text-[10px] border border-black/5 dark:border-white/5">
                    <div className="flex justify-between items-center border-b border-black/5 dark:border-white/5 pb-1.5">
                      <span className="text-muted-foreground font-semibold">Time Footprint:</span>
                      <span className="font-extrabold text-foreground">{reminder.estCompletionTime}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground font-semibold flex items-center gap-0.5">
                        <Compass className="w-3.5 h-3.5 text-accent" />
                        <span>Next Best Task:</span>
                      </span>
                      <span className="font-extrabold text-accent truncate max-w-[180px]">{reminder.nextBestTask}</span>
                    </div>
                  </div>

                  {/* Footer control actions */}
                  <div className="flex justify-between items-center">
                    
                    {/* Speak voice synthesizer */}
                    <button
                      onClick={() => speakReminder(reminder)}
                      className="p-1.5 rounded-lg border border-black/5 dark:border-white/5 hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground hover:text-foreground transition-all flex items-center gap-1"
                      title="Hear reminder spoken aloud"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span className="text-[8px] font-bold uppercase tracking-wider">Listen</span>
                    </button>

                    {/* Remedy button */}
                    {reminder.suggestedAction.type !== 'none' && (
                      <button
                        onClick={() => applyAction(reminder)}
                        className="px-3 py-1.5 rounded-lg bg-accent text-accent-foreground text-[10px] font-bold flex items-center gap-0.5 hover:opacity-90 active:scale-95 transition-all shadow-sm"
                      >
                        <span>{reminder.suggestedAction.label}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}

                  </div>

                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>

      </motion.div>
    </div>
  );
}

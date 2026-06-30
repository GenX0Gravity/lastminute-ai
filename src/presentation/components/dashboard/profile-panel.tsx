'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, User, Clock, Target, Bell, Briefcase, Check } from 'lucide-react';
import { useAuthStore } from '../../../application/stores/use-auth-store';
import { GlassCard } from '../glass/glass-card';

interface ProfilePanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProfilePanel({ isOpen, onClose }: ProfilePanelProps) {
  const { user, updateProfile } = useAuthStore();
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // States
  const [name, setName] = useState(user?.onboarding?.name || user?.displayName || '');
  const [profession, setProfession] = useState<'student' | 'employee' | 'freelancer'>(user?.onboarding?.profession || 'student');
  const [professionTitle, setProfessionTitle] = useState(user?.onboarding?.professionTitle || '');
  
  const [wakeTime, setWakeTime] = useState(user?.onboarding?.wakeTime || '07:00');
  const [sleepTime, setSleepTime] = useState(user?.onboarding?.sleepTime || '23:00');
  const [workingHoursStart, setWorkingHoursStart] = useState(user?.onboarding?.workingHoursStart || '09:00');
  const [workingHoursEnd, setWorkingHoursEnd] = useState(user?.onboarding?.workingHoursEnd || '17:00');

  const [productivityStyle, setProductivityStyle] = useState<'pomodoro' | 'deep_work' | 'time_blocking' | 'other'>(user?.onboarding?.productivityStyle || 'deep_work');
  const [goals, setGoals] = useState(user?.onboarding?.goals || '');
  const [deadlineBufferDays, setDeadlineBufferDays] = useState(user?.onboarding?.deadlineBufferDays || 3);

  const [emailNotif, setEmailNotif] = useState(user?.onboarding?.notifications?.email ?? true);
  const [browserNotif, setBrowserNotif] = useState(user?.onboarding?.notifications?.browser ?? false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSaving(true);
    setSavedSuccess(false);

    try {
      await updateProfile({
        name,
        profession,
        professionTitle,
        workingHoursStart,
        workingHoursEnd,
        wakeTime,
        sleepTime,
        productivityStyle,
        goals,
        deadlineBufferDays,
        notifications: {
          email: emailNotif,
          browser: browserNotif,
        },
      });

      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (error) {
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/25 backdrop-blur-xs"
          />

          {/* Settings Drawer Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 220 }}
            className="fixed top-0 right-0 z-50 h-full w-full max-w-md glass-panel border-l border-black/10 dark:border-white/10 shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-black/5 dark:border-white/5 bg-black/[0.01] dark:bg-white/[0.01]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
                  <User className="w-4 h-4" />
                </div>
                <h3 className="font-semibold text-sm leading-none text-foreground">Workspace Settings</h3>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable form body */}
            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-6 text-left">
              {/* Success feedback */}
              {savedSuccess && (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  <span>Settings updated successfully!</span>
                </div>
              )}

              {/* SECTION 1: Personal Details */}
              <div className="space-y-3.5">
                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  Personal details
                </span>
                
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-muted-foreground">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-muted-foreground">Role</label>
                    <select
                      value={profession}
                      onChange={(e) => setProfession(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent text-xs"
                    >
                      <option value="student">Student</option>
                      <option value="employee">Employee</option>
                      <option value="freelancer">Freelancer</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-muted-foreground">Title</label>
                    <input
                      type="text"
                      value={professionTitle}
                      onChange={(e) => setProfessionTitle(e.target.value)}
                      placeholder="e.g. Designer"
                      className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 2: Daily Routine */}
              <div className="space-y-3.5 pt-2 border-t border-black/5 dark:border-white/5">
                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  Routine schedules
                </span>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-muted-foreground">Wake Up</label>
                    <input
                      type="time"
                      value={wakeTime}
                      onChange={(e) => setWakeTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-muted-foreground">Sleep Time</label>
                    <input
                      type="time"
                      value={sleepTime}
                      onChange={(e) => setSleepTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-muted-foreground">Work Hours Start</label>
                    <input
                      type="time"
                      value={workingHoursStart}
                      onChange={(e) => setWorkingHoursStart(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-muted-foreground">Work Hours End</label>
                    <input
                      type="time"
                      value={workingHoursEnd}
                      onChange={(e) => setWorkingHoursEnd(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 3: Productivity */}
              <div className="space-y-3.5 pt-2 border-t border-black/5 dark:border-white/5">
                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5" />
                  Productivity goals
                </span>

                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-muted-foreground">Style</label>
                  <select
                    value={productivityStyle}
                    onChange={(e) => setProductivityStyle(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent text-xs"
                  >
                    <option value="pomodoro">Pomodoro</option>
                    <option value="deep_work">Deep Work</option>
                    <option value="time_blocking">Time Blocking</option>
                    <option value="other">Flow State</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-muted-foreground">Deadline margin (buffer days)</label>
                  <input
                    type="number"
                    min={1}
                    max={14}
                    value={deadlineBufferDays}
                    onChange={(e) => setDeadlineBufferDays(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-muted-foreground">Primary Goals</label>
                  <textarea
                    value={goals}
                    onChange={(e) => setGoals(e.target.value)}
                    rows={2}
                    className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent text-xs resize-none"
                  />
                </div>
              </div>

              {/* SECTION 4: Alerts */}
              <div className="space-y-3.5 pt-2 border-t border-black/5 dark:border-white/5 pb-4">
                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5" />
                  Notifications
                </span>

                <div className="space-y-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer py-1">
                    <input
                      type="checkbox"
                      checked={emailNotif}
                      onChange={(e) => setEmailNotif(e.target.checked)}
                      className="rounded border-black/10 dark:border-white/10 accent-accent"
                    />
                    <span>Email updates & summaries</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer py-1">
                    <input
                      type="checkbox"
                      checked={browserNotif}
                      onChange={(e) => setBrowserNotif(e.target.checked)}
                      className="rounded border-black/10 dark:border-white/10 accent-accent"
                    />
                    <span>Browser push notifications</span>
                  </label>
                </div>
              </div>
            </form>

            {/* Save footer */}
            <div className="p-6 border-t border-black/5 dark:border-white/5 bg-black/[0.02] dark:bg-white/[0.02]">
              <button
                type="submit"
                onClick={handleSave}
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-accent-foreground text-xs font-semibold hover:opacity-90 active:scale-98 transition-all disabled:opacity-50 shadow-sm"
              >
                {saving ? (
                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

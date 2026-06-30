'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore, OnboardingData } from '../../../application/stores/use-auth-store';
import { 
  Sparkles, ArrowRight, ArrowLeft, Check, User, Briefcase, 
  Clock, Compass, Target, Bell, HelpCircle
} from 'lucide-react';
import { GlassCard } from '../glass/glass-card';

const STYLES = [
  { value: 'pomodoro', label: 'Pomodoro Technique', desc: 'Work in 25-minute blocks with short 5-minute rests. Great for quick tasks.' },
  { value: 'deep_work', label: 'Deep Work Focus', desc: 'Undivided 90-120 minute study sessions. Best for hard concepts & coding.' },
  { value: 'time_blocking', label: 'Time Blocking', desc: 'Pre-schedule every hour of the day in segments. Best for busy, varied roles.' },
  { value: 'other', label: 'Adaptive flow', desc: 'Unstructured task lists that adapt to energy levels. Best for freelancers.' }
];

export function OnboardingWizard() {
  const { user, submitOnboarding } = useAuthStore();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [name, setName] = useState(user?.displayName || '');
  const [profession, setProfession] = useState<'student' | 'employee' | 'freelancer'>('student');
  const [professionTitle, setProfessionTitle] = useState('');
  
  const [wakeTime, setWakeTime] = useState('07:00');
  const [sleepTime, setSleepTime] = useState('23:00');
  const [workingHoursStart, setWorkingHoursStart] = useState('09:00');
  const [workingHoursEnd, setWorkingHoursEnd] = useState('17:00');

  const [productivityStyle, setProductivityStyle] = useState<'pomodoro' | 'deep_work' | 'time_blocking' | 'other'>('deep_work');
  const [goals, setGoals] = useState('');
  const [deadlineBufferDays, setDeadlineBufferDays] = useState(3);

  const [emailNotif, setEmailNotif] = useState(true);
  const [browserNotif, setBrowserNotif] = useState(false);

  const handleNext = () => {
    if (step === 1 && !name.trim()) return;
    setStep((prev) => prev + 1);
  };

  const handleBack = () => {
    setStep((prev) => Math.max(1, prev - 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSubmitting(true);
    const data: OnboardingData = {
      name,
      profession,
      professionTitle: professionTitle || (profession === 'student' ? 'Student' : profession === 'employee' ? 'Employee' : 'Freelancer'),
      workingHoursStart,
      workingHoursEnd,
      wakeTime,
      sleepTime,
      productivityStyle,
      goals: goals || 'Complete tasks before deadline.',
      deadlineBufferDays: Number(deadlineBufferDays) || 3,
      notifications: {
        email: emailNotif,
        browser: browserNotif
      }
    };

    try {
      await submitOnboarding(data);
    } catch (error) {
      console.error('Onboarding failed:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const slideVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? 100 : -100,
      opacity: 0
    }),
    center: {
      x: 0,
      opacity: 1
    },
    exit: (dir: number) => ({
      x: dir < 0 ? 100 : -100,
      opacity: 0
    })
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative bg-background text-foreground overflow-hidden">
      
      {/* Dynamic ambient lights */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-accent/5 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-80 h-80 rounded-full bg-violet-500/5 blur-[100px] pointer-events-none" />

      <div className="w-full max-w-lg relative z-10 space-y-6">
        
        {/* Progress header */}
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-accent" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-accent">Onboarding Flow</span>
          </div>
          <span className="text-xs font-semibold text-muted-foreground">Step {step} of 4</span>
        </div>

        {/* Outer step container */}
        <GlassCard className="border border-black/10 dark:border-white/10 shadow-2xl p-8 relative overflow-hidden">
          
          {/* Progress bar */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-black/5 dark:bg-white/5">
            <motion.div 
              className="h-full bg-accent"
              initial={{ width: '0%' }}
              animate={{ width: `${(step / 4) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* STEP 1: Basic Info */}
            {step === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-5"
              >
                <div className="space-y-1">
                  <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                    <User className="w-5 h-5 text-accent" />
                    <span>Let's personalize your assistant</span>
                  </h2>
                  <p className="text-xs text-muted-foreground">How should we address you and configure your primary role?</p>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Your Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Alex Johnson"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent transition-all text-xs"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Your Primary Occupation</label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { value: 'student', label: 'Student', icon: '🎓' },
                      { value: 'employee', label: 'Employee', icon: '🏢' },
                      { value: 'freelancer', label: 'Freelancer', icon: '🚀' }
                    ].map((p) => (
                      <button
                        key={p.value}
                        type="button"
                        onClick={() => setProfession(p.value as any)}
                        className={`flex flex-col items-center justify-center p-3.5 rounded-xl border text-xs font-semibold gap-1.5 transition-all ${
                          profession === p.value
                            ? 'border-accent bg-accent/5 text-accent shadow-sm'
                            : 'border-black/5 bg-black/[0.01] dark:border-white/5 dark:bg-white/[0.01] text-muted-foreground hover:bg-black/[0.03] dark:hover:bg-white/[0.03]'
                        }`}
                      >
                        <span className="text-xl">{p.icon}</span>
                        <span>{p.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Specific Profession Title</label>
                  <div className="relative">
                    <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder={profession === 'student' ? 'e.g. Computer Science Student' : profession === 'employee' ? 'e.g. Product Manager' : 'e.g. Graphic Designer'}
                      value={professionTitle}
                      onChange={(e) => setProfessionTitle(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent transition-all text-xs"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {/* STEP 2: Daily Schedule */}
            {step === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-5"
              >
                <div className="space-y-1">
                  <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                    <Clock className="w-5 h-5 text-accent" />
                    <span>Configure your routine</span>
                  </h2>
                  <p className="text-xs text-muted-foreground">AI planner schedules checkpoints only during your active working hours.</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Wake Up Time</label>
                    <input
                      type="time"
                      value={wakeTime}
                      onChange={(e) => setWakeTime(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent transition-all text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Sleep Time</label>
                    <input
                      type="time"
                      value={sleepTime}
                      onChange={(e) => setSleepTime(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent transition-all text-xs"
                    />
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-black/5 bg-black/[0.01] dark:border-white/5 dark:bg-white/[0.01] space-y-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Working / study hours</span>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[9px] font-semibold text-muted-foreground">Hours Start</label>
                      <input
                        type="time"
                        value={workingHoursStart}
                        onChange={(e) => setWorkingHoursStart(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-background border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-semibold text-muted-foreground">Hours End</label>
                      <input
                        type="time"
                        value={workingHoursEnd}
                        onChange={(e) => setWorkingHoursEnd(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-background border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent text-xs"
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* STEP 3: Productivity personas */}
            {step === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-5"
              >
                <div className="space-y-1">
                  <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                    <Compass className="w-5 h-5 text-accent" />
                    <span>Productivity alignment</span>
                  </h2>
                  <p className="text-xs text-muted-foreground">Align AI steps to your attention span and set buffer margins.</p>
                </div>

                {/* Persona selector */}
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Planning Style</label>
                  <div className="grid grid-cols-1 gap-2">
                    {STYLES.map((st) => (
                      <div
                        key={st.value}
                        onClick={() => setProductivityStyle(st.value as any)}
                        className={`flex flex-col p-3 rounded-xl border text-left cursor-pointer transition-all ${
                          productivityStyle === st.value
                            ? 'border-accent bg-accent/[0.02] text-foreground'
                            : 'border-black/5 bg-black/[0.01] dark:border-white/5 dark:bg-white/[0.01] text-muted-foreground hover:bg-black/[0.02] dark:hover:bg-white/[0.02]'
                        }`}
                      >
                        <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                          {productivityStyle === st.value && <Check className="w-3.5 h-3.5 text-accent" />}
                          {st.label}
                        </span>
                        <span className="text-[10px] text-muted-foreground mt-0.5">{st.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Buffer days */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                    <span>Deadline revision buffer</span>
                    <span className="text-accent text-[9px] font-semibold">{deadlineBufferDays} days ahead</span>
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={7}
                    value={deadlineBufferDays}
                    onChange={(e) => setDeadlineBufferDays(Number(e.target.value))}
                    className="w-full accent-accent bg-black/5 dark:bg-white/5 rounded-lg appearance-none h-1.5"
                  />
                  <p className="text-[9px] text-muted-foreground">
                    AI schedules the first study block at least {deadlineBufferDays} days prior to the hard deadline.
                  </p>
                </div>
              </motion.div>
            )}

            {/* STEP 4: Goals and Notifications */}
            {step === 4 && (
              <motion.div
                key="step-4"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-5"
              >
                <div className="space-y-1">
                  <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                    <Target className="w-5 h-5 text-accent" />
                    <span>Goals & Notifications</span>
                  </h2>
                  <p className="text-xs text-muted-foreground">What is your primary focus, and how should we keep you updated?</p>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Primary productivity goals</label>
                  <textarea
                    placeholder="e.g., Avoid cramming for university exams, track bill payments systematically..."
                    value={goals}
                    onChange={(e) => setGoals(e.target.value)}
                    rows={3}
                    className="w-full px-4 py-2.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent transition-all text-xs resize-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Reminder Notification Settings</label>
                  
                  <div className="flex flex-col gap-2.5">
                    {[
                      { checked: emailNotif, setChecked: setEmailNotif, label: 'Email Reminders', desc: 'Receive morning summaries of tasks.' },
                      { checked: browserNotif, setChecked: setBrowserNotif, label: 'Browser Notifications', desc: 'Show instant notification reminders.' }
                    ].map((box, i) => (
                      <div
                        key={i}
                        onClick={() => box.setChecked(!box.checked)}
                        className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                          box.checked
                            ? 'border-accent bg-accent/[0.01] text-foreground'
                            : 'border-black/5 bg-black/[0.01] dark:border-white/5 dark:bg-white/[0.01] text-muted-foreground'
                        }`}
                      >
                        <div className="flex flex-col text-left">
                          <span className="text-xs font-semibold text-foreground">{box.label}</span>
                          <span className="text-[10px] text-muted-foreground">{box.desc}</span>
                        </div>
                        <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                          box.checked ? 'bg-accent border-accent text-accent-foreground' : 'border-black/10 dark:border-white/10'
                        }`}>
                          {box.checked && <Check className="w-3.5 h-3.5" />}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Navigation buttons */}
            <div className="flex gap-3 pt-3 border-t border-black/5 dark:border-white/5">
              {step > 1 && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-black/10 dark:border-white/10 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-all"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
              )}
              
              {step < 4 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={step === 1 && !name.trim()}
                  className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-accent text-accent-foreground text-xs font-semibold hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 shadow-sm"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-accent text-accent-foreground text-xs font-semibold hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 shadow-[0_4px_14px_rgba(99,102,241,0.25)]"
                >
                  {submitting ? (
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Start Preparing</span>
                    </>
                  )}
                </button>
              )}
            </div>

          </form>
        </GlassCard>
      </div>
    </div>
  );
}

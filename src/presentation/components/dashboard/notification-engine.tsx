'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Bell, BellOff, Moon, Volume2, Mail, MessageSquare, Phone, 
  Sparkles, RefreshCw, Play, ShieldAlert, CheckCircle, Info 
} from 'lucide-react';
import { useTasks } from '../../../application/hooks/use-tasks-query';
import { useAuthStore } from '../../../application/stores/use-auth-store';
import { GlassCard } from '../glass/glass-card';

export function NotificationEngine() {
  const { user } = useAuthStore();
  const { data: tasks = [] } = useTasks(user?.uid);

  // Settings states
  const [frequency, setFrequency] = useState<'aggressive' | 'adaptive' | 'minimalist'>('adaptive');
  const [enableSilentHours, setEnableSilentHours] = useState(true);
  
  // AI message states
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [activeChannel, setActiveChannel] = useState<'desktop' | 'email' | 'whatsapp'>('desktop');
  const [generating, setGenerating] = useState(false);
  const [aiMessage, setAiMessage] = useState('');
  const [aiSubject, setAiSubject] = useState('');
  const [aiUrgency, setAiUrgency] = useState('');

  // Simulator states
  const [simulating, setSimulating] = useState(false);
  const [simStep, setSimStep] = useState(0);
  const [simLogs, setSimLogs] = useState<string[]>([]);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Check if current time falls within silent hours (onboarding sleep bounds)
  const getSilentHoursStatus = () => {
    if (!enableSilentHours) return { active: false, label: 'Alerts Allowed' };

    const sleepTime = user?.onboarding?.sleepTime || '23:00';
    const wakeTime = user?.onboarding?.wakeTime || '07:00';

    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentVal = currentHour * 60 + currentMinute;

    const [sleepH, sleepM] = sleepTime.split(':').map(Number);
    const [wakeH, wakeM] = wakeTime.split(':').map(Number);
    
    const sleepVal = sleepH * 60 + sleepM;
    const wakeVal = wakeH * 60 + wakeM;

    let isSilent = false;
    if (sleepVal > wakeVal) {
      // Sleep spans past midnight (e.g. 23:00 to 07:00)
      isSilent = currentVal >= sleepVal || currentVal < wakeVal;
    } else {
      // Sleep inside same day (e.g. 13:00 to 15:00)
      isSilent = currentVal >= sleepVal && currentVal < wakeVal;
    }

    return {
      active: isSilent,
      label: isSilent ? `Silencing (Sleep: ${sleepTime} - ${wakeTime})` : `Idle (Sleep: ${sleepTime} - ${wakeTime})`,
    };
  };

  const silentStatus = getSilentHoursStatus();

  // Request browser Notification Permission
  const requestDesktopPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const permission = await Notification.requestPermission();
      setInfoMsg(`Desktop notification permission: ${permission}`);
      setTimeout(() => setInfoMsg(null), 3000);
    } catch (e) {
      console.error(e);
    }
  };

  // Generate AI Notification Alert
  const handleGenerateAIAlert = async () => {
    const task = tasks.find((t) => t.id === selectedTaskId);
    if (!task) return;
    setGenerating(true);
    try {
      const response = await fetch('/api/ai/generate-notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ task, channel: activeChannel }),
      });

      if (response.ok) {
        const data = await response.json();
        setAiMessage(data.message);
        setAiSubject(data.subject || '');
        setAiUrgency(data.urgencyLevel);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setGenerating(false);
    }
  };

  // Trigger browser desktop banner alert
  const triggerDesktopNotification = (text: string) => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification('LastMinute AI Priority Escalation', {
          body: text,
          icon: '/favicon.ico',
        });
      } else {
        requestDesktopPermission();
      }
    }
  };

  // Trigger vocal synthesis readout
  const speakAlert = (text: string) => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      window.speechSynthesis.speak(utterance);
    }
  };

  // Run Escalation hierarchy simulation flow
  const runEscalationSimulation = () => {
    const task = tasks.find((t) => t.id === selectedTaskId) || tasks[0];
    if (!task) {
      setInfoMsg('Please select or create a task to run the simulator.');
      setTimeout(() => setInfoMsg(null), 3000);
      return;
    }

    setSimulating(true);
    setSimStep(1);
    setSimLogs([`[0s] Level 1: Initiating Browser Banner alert for "${task.title}".`]);
    
    // Step 1: Desktop banner
    triggerDesktopNotification(`URGENT: "${task.title}" is approaching deadline!`);

    // Step 2: Speech TTS escalation after 3s
    setTimeout(() => {
      setSimStep(2);
      const msg = `Attention! The task: ${task.title}, is overdue. Open your focus board immediately.`;
      setSimLogs((prev) => [...prev, `[3s] Level 2: Unread. Escalating to Vocal Speech announcement: "${msg}"`]);
      speakAlert(msg);
    }, 3000);

    // Step 3: Mock Email escalation after 6s
    setTimeout(() => {
      setSimStep(3);
      setSimLogs((prev) => [
        ...prev, 
        `[6s] Level 3: Unread. Escalating to Email dispatch.`,
        `Subject: Urgent Schedule Block Needed: "${task.title}"`
      ]);
    }, 6000);

    // Step 4: Mock WhatsApp escalation after 9s
    setTimeout(() => {
      setSimStep(4);
      setSimLogs((prev) => [
        ...prev, 
        `[9s] Level 4: Final Stage. Dispatching WhatsApp/SMS alert: "Hey! 🚨 Task ${task.title} is at risk. Reschedule now to avoid penalty!"`
      ]);
      setSimulating(false);
    }, 9000);
  };

  // Seed default task selection if empty
  useEffect(() => {
    if (tasks.length > 0 && !selectedTaskId) {
      setSelectedTaskId(tasks[0].id);
    }
  }, [tasks]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
      
      {/* Column 1: Notification & Sleep Configurations */}
      <div className="space-y-6">
        
        {/* Settings Card */}
        <GlassCard className="p-6 space-y-4">
          <div className="border-b border-black/5 dark:border-white/5 pb-2">
            <h4 className="text-xs font-bold text-foreground">Notification Preferences</h4>
            <p className="text-[8px] text-muted-foreground uppercase mt-0.5">Control alert channels and timing bounds</p>
          </div>

          {/* Silent Hours Toggle */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-foreground flex items-center gap-1.5 cursor-pointer">
                <Moon className="w-4 h-4 text-accent" />
                <span>Enable Silent Sleep Hours</span>
              </label>
              <input
                type="checkbox"
                checked={enableSilentHours}
                onChange={(e) => setEnableSilentHours(e.target.checked)}
                className="w-4 h-4 rounded accent-accent"
              />
            </div>

            {/* Silent Hours diagnosis status banner */}
            <div className={`p-3 rounded-2xl border text-[10px] flex items-center gap-2 ${
              silentStatus.active 
                ? 'bg-rose-500/5 border-rose-500/10 text-rose-500' 
                : 'bg-emerald-500/5 border-emerald-500/10 text-emerald-500'
            }`}>
              {silentStatus.active ? <BellOff className="w-4 h-4 shrink-0" /> : <Bell className="w-4 h-4 shrink-0" />}
              <div>
                <span className="font-bold block">
                  {silentStatus.active ? 'Silent Mode Active' : 'Silent Mode Inactive'}
                </span>
                <span className="text-muted-foreground block mt-0.5">{silentStatus.label}</span>
              </div>
            </div>
          </div>

          {/* Adaptive Frequency Settings */}
          <div className="space-y-2">
            <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider">AI Adaptive Frequency</span>
            <div className="grid grid-cols-3 gap-2">
              {(['aggressive', 'adaptive', 'minimalist'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setFrequency(mode)}
                  className={`py-1.5 rounded-lg border text-[10px] font-bold capitalize transition-all ${
                    frequency === mode
                      ? 'bg-accent border-accent text-accent-foreground shadow-sm shadow-accent/25'
                      : 'border-black/10 dark:border-white/10 text-muted-foreground hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
            <p className="text-[9px] text-muted-foreground leading-relaxed mt-1">
              {frequency === 'adaptive'
                ? 'AI dynamically increases alert rate as task risk probability rises.'
                : frequency === 'aggressive'
                ? 'High frequency intervals regardless of estimated deadline buffer.'
                : 'Reminders suppressed until 24 hours prior to deadline.'}
            </p>
          </div>

          {/* Request Browser desktop alerts */}
          <div className="border-t border-black/5 dark:border-white/5 pt-3 flex items-center justify-between">
            <span className="text-[10px] text-muted-foreground">Test desktop popups</span>
            <button
              onClick={requestDesktopPermission}
              className="px-2.5 py-1 rounded bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 hover:opacity-90 text-[10px] font-semibold transition-all"
            >
              Authorize Alerts
            </button>
          </div>

        </GlassCard>

        {/* Escalation Hierarchy Card */}
        <GlassCard className="p-6 space-y-4">
          <div className="border-b border-black/5 dark:border-white/5 pb-2">
            <h4 className="text-xs font-bold text-foreground">Escalation Protocol Flowchart</h4>
            <p className="text-[8px] text-muted-foreground uppercase mt-0.5">Hierarchy triggered for ignored notifications</p>
          </div>

          {/* Hierarchy Step visual list */}
          <div className="space-y-3.5 text-xs text-left">
            <div className="flex gap-3">
              <span className="w-5 h-5 rounded-full bg-accent/15 border border-accent/20 flex items-center justify-center text-accent text-[9px] font-bold shrink-0 mt-0.5">L1</span>
              <div>
                <span className="font-bold text-foreground block">Browser Desktop Banner</span>
                <span className="text-[10px] text-muted-foreground block leading-tight">Instant system prompt notification.</span>
              </div>
            </div>
            <div className="flex gap-3">
              <span className="w-5 h-5 rounded-full bg-accent/15 border border-accent/20 flex items-center justify-center text-accent text-[9px] font-bold shrink-0 mt-0.5">L2</span>
              <div>
                <span className="font-bold text-foreground block">Vocal Speech Read-out (TTS)</span>
                <span className="text-[10px] text-muted-foreground block leading-tight">Triggered after 5 minutes of unread state.</span>
              </div>
            </div>
            <div className="flex gap-3">
              <span className="w-5 h-5 rounded-full bg-accent/15 border border-accent/20 flex items-center justify-center text-accent text-[9px] font-bold shrink-0 mt-0.5">L3</span>
              <div>
                <span className="font-bold text-foreground block">Motivational Email Dispatch</span>
                <span className="text-[10px] text-muted-foreground block leading-tight">Triggered after 15 minutes of unread state.</span>
              </div>
            </div>
            <div className="flex gap-3">
              <span className="w-5 h-5 rounded-full bg-accent/15 border border-accent/20 flex items-center justify-center text-accent text-[9px] font-bold shrink-0 mt-0.5">L4</span>
              <div>
                <span className="font-bold text-foreground block">WhatsApp & SMS Alert</span>
                <span className="text-[10px] text-muted-foreground block leading-tight">Triggered after 30 minutes for critical tasks.</span>
              </div>
            </div>
          </div>
        </GlassCard>

      </div>

      {/* Column 2 & 3: AI Notification Generator & Escalation Simulator */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Info popup */}
        <AnimatePresence>
          {infoMsg && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="p-3 rounded-xl bg-accent/15 border border-accent/20 text-foreground text-xs font-semibold"
            >
              {infoMsg}
            </motion.div>
          )}
        </AnimatePresence>

        {/* AI Notification script generator card */}
        <GlassCard className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-black/5 dark:border-white/5 pb-3">
            <div>
              <h4 className="text-xs font-bold text-foreground flex items-center gap-1">
                <Sparkles className="w-4 h-4 text-accent animate-pulse-slow" />
                <span>AI-Generated Alerts Creator</span>
              </h4>
              <p className="text-[8px] text-muted-foreground uppercase mt-0.5">Generate tailored messages per communication channel</p>
            </div>

            {/* Task selector and channel toggles */}
            <div className="flex flex-wrap gap-2 items-center text-xs">
              <select
                value={selectedTaskId}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                className="bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-xl px-2.5 py-1 text-[10px] focus:outline-none"
              >
                <option value="">Select Task...</option>
                {tasks.map((t) => (
                  <option key={t.id} value={t.id}>{t.title}</option>
                ))}
              </select>

              <div className="flex rounded-lg border border-black/10 dark:border-white/10 p-0.5 bg-black/5 dark:bg-white/5 text-[9px] font-bold uppercase shrink-0">
                {(['desktop', 'email', 'whatsapp'] as const).map((ch) => (
                  <button
                    key={ch}
                    onClick={() => setActiveChannel(ch)}
                    className={`px-2 py-0.5 rounded ${activeChannel === ch ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground'}`}
                  >
                    {ch}
                  </button>
                ))}
              </div>

              <button
                onClick={handleGenerateAIAlert}
                disabled={generating || !selectedTaskId}
                className="p-1 rounded bg-accent text-accent-foreground hover:opacity-90 transition-all flex items-center justify-center"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Generated message template panel */}
          {aiMessage ? (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-2xl bg-accent/5 border border-accent/10 space-y-2 text-xs"
            >
              <div className="flex justify-between items-center text-[8px] font-bold uppercase text-accent tracking-wider">
                <span>Alert Urgency: {aiUrgency}</span>
                <span>Format: {activeChannel}</span>
              </div>
              
              {aiSubject && (
                <div className="text-foreground leading-tight">
                  <span className="font-bold">Subject:</span> {aiSubject}
                </div>
              )}
              
              <div className="text-muted-foreground leading-relaxed whitespace-pre-line bg-black/5 dark:bg-white/5 p-3 rounded-xl border border-black/5 dark:border-white/5">
                {aiMessage}
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  onClick={() => speakAlert(aiMessage)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-[9px] font-bold uppercase hover:opacity-90 active:scale-95 transition-all text-foreground"
                >
                  <Volume2 className="w-3 h-3" />
                  <span>Speak</span>
                </button>
                <button
                  onClick={() => triggerDesktopNotification(aiMessage)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-accent text-accent-foreground text-[9px] font-bold uppercase hover:opacity-90 active:scale-95 transition-all"
                >
                  <Bell className="w-3 h-3" />
                  <span>Notify</span>
                </button>
              </div>
            </motion.div>
          ) : (
            <p className="text-[10px] text-muted-foreground italic leading-relaxed py-2">
              Select a task and click refresh to generate an AI notification message tailored to your chosen communication channel.
            </p>
          )}

        </GlassCard>

        {/* Escalation Simulator console */}
        <GlassCard className="p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-black/5 dark:border-white/5 pb-3">
            <div>
              <h4 className="text-xs font-bold text-foreground">Escalation Simulation Controller</h4>
              <p className="text-[8px] text-muted-foreground uppercase tracking-wider">Simulate cascading alerts for unread high-priority milestones</p>
            </div>

            <button
              onClick={runEscalationSimulation}
              disabled={simulating || tasks.length === 0}
              className="px-3 py-1.5 rounded-lg bg-rose-500 text-white text-[10px] font-bold hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 flex items-center gap-1"
            >
              <Play className="w-3 h-3 fill-white" />
              <span>{simulating ? 'Simulating...' : 'Simulate Escalation Run'}</span>
            </button>
          </div>

          {/* Log Console grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Visual Steps Timeline */}
            <div className="md:col-span-1 space-y-3 text-xs pr-2 border-r border-black/5 dark:border-white/5">
              {[
                { label: 'Desktop Banner', icon: <Bell className="w-3.5 h-3.5" /> },
                { label: 'Vocal Speech (TTS)', icon: <Volume2 className="w-3.5 h-3.5" /> },
                { label: 'Email Outline', icon: <Mail className="w-3.5 h-3.5" /> },
                { label: 'WhatsApp / SMS', icon: <MessageSquare className="w-3.5 h-3.5" /> },
              ].map((step, idx) => {
                const sIdx = idx + 1;
                const isActive = simStep === sIdx;
                const isPassed = simStep > sIdx;

                return (
                  <div
                    key={idx}
                    className={`p-2.5 rounded-xl border flex items-center gap-2.5 transition-all ${
                      isActive 
                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-500 font-bold scale-102' 
                        : isPassed 
                        ? 'bg-emerald-500/5 border-emerald-500/10 text-emerald-500' 
                        : 'border-black/5 dark:border-white/5 text-muted-foreground'
                    }`}
                  >
                    <span className="shrink-0">{step.icon}</span>
                    <span className="text-[10px] leading-tight truncate">{step.label}</span>
                  </div>
                );
              })}
            </div>

            {/* Diagnostic Logs console */}
            <div className="md:col-span-2 bg-black/95 dark:bg-black/95 text-emerald-400 font-mono text-[9px] p-4 rounded-2xl h-44 overflow-y-auto w-full leading-relaxed border border-white/5">
              {simLogs.length === 0 ? (
                <span className="text-muted-foreground italic">Console idle. Click Simulate to initiate pipeline.</span>
              ) : (
                <div className="space-y-1.5">
                  {simLogs.map((log, idx) => (
                    <p key={idx}>{log}</p>
                  ))}
                  {simulating && (
                    <p className="animate-pulse text-rose-400">⏳ Waiting for unread escalation timer...</p>
                  )}
                </div>
              )}
            </div>

          </div>
        </GlassCard>

      </div>

    </div>
  );
}

'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BrainCircuit, Flame, Activity, Sparkles, Send, RefreshCw, 
  Coffee, Compass, ShieldAlert, Award, Calendar, ChevronRight, HelpCircle
} from 'lucide-react';
import { useProductivityCoach, useTasks } from '../../../application/hooks/use-tasks-query';
import { useAuthStore } from '../../../application/stores/use-auth-store';
import { GlassCard } from '../glass/glass-card';

type Persona = 'strict' | 'empathetic' | 'analytical';

interface Message {
  role: 'user' | 'coach';
  content: string;
}

export function AICoach() {
  const { user } = useAuthStore();
  const { data: tasks = [] } = useTasks(user?.uid);
  const coachMutation = useProductivityCoach();
  const chatEndRef = useRef<HTMLDivElement>(null);

  // States
  const [persona, setPersona] = useState<Persona>('empathetic');
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'coach',
      content: 'Welcome! I am your LastMinute AI Productivity Coach. Choose my coaching style above, then ask me to guide you through morning planning, evening reflection, or managing stress.',
    },
  ]);
  const [inputVal, setInputVal] = useState('');
  const [stressScore, setStressScore] = useState(15);
  const [burnoutScore, setBurnoutScore] = useState(10);
  const [dailyTip, setDailyTip] = useState('Eat the frog. Tackle your most difficult commitment first thing in the morning.');

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Compute task statistics
  const getTaskStats = () => {
    const today = new Date().toISOString().split('T')[0];
    const todayCount = tasks.filter((t) => t.deadline.split('T')[0] === today).length;
    const overdueCount = tasks.filter((t) => t.status !== 'completed' && new Date(t.deadline) < new Date()).length;
    const highDifficultyCount = tasks.filter((t) => t.difficulty === 'hard').length;
    
    // Sum estimated hours
    const totalEstHours = tasks.reduce((acc, t) => acc + (t.estimatedDuration || 0), 0);

    return { todayCount, overdueCount, highDifficultyCount, totalEstHours };
  };

  const handleSendMessage = async (customText?: string) => {
    const textToSend = customText || inputVal;
    if (!textToSend.trim() || coachMutation.isPending) return;

    if (!customText) setInputVal('');

    const newMessages = [...messages, { role: 'user' as const, content: textToSend }];
    setMessages(newMessages);

    try {
      const stats = getTaskStats();
      const res = await coachMutation.mutateAsync({
        messages: newMessages,
        taskStats: stats,
        onboarding: user?.onboarding,
        persona,
      });

      setMessages((prev) => [...prev, { role: 'coach' as const, content: res.response }]);
      if (res.dailyTip) {
        setDailyTip(res.dailyTip);
      }
      setStressScore(res.stressScore);
      setBurnoutScore(res.burnoutScore);
    } catch (e) {
      console.error(e);
      setMessages((prev) => [
        ...prev,
        { role: 'coach' as const, content: 'Sorry, I encountered an issue updating your coaching log. Please check your credentials.' },
      ]);
    }
  };

  // SVGs parameters
  const radius = 32;
  const strokeWidth = 5;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="space-y-6">
      
      {/* Persona Selection Header */}
      <GlassCard className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-2">
          <BrainCircuit className="w-5 h-5 text-accent animate-pulse-slow" />
          <div>
            <h3 className="text-sm font-bold text-foreground">AI Productivity Coach</h3>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest">Adaptive Time & Workload Coach</p>
          </div>
        </div>

        {/* Persona toggle buttons */}
        <div className="flex rounded-xl bg-black/5 dark:bg-white/5 p-1 border border-black/5 dark:border-white/5 gap-1 shrink-0 self-start sm:self-auto">
          {(['strict', 'empathetic', 'analytical'] as Persona[]).map((p) => (
            <button
              key={p}
              onClick={() => setPersona(p)}
              className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${
                persona === p
                  ? 'bg-accent text-accent-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </GlassCard>

      {/* Grid Diagnostics and Tip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Burnout Diagnostic Card */}
        <GlassCard className="p-5 flex flex-col items-center justify-between text-center relative overflow-hidden">
          <div className="absolute top-2 right-2 text-rose-500/20 dark:text-rose-500/10">
            <Flame className="w-12 h-12" />
          </div>

          <div className="space-y-1 z-10">
            <h4 className="text-xs font-bold text-foreground">Burnout Diagnostic</h4>
            <p className="text-[9px] text-muted-foreground uppercase tracking-widest">Workload time footprint</p>
          </div>

          <div className="relative w-24 h-24 flex items-center justify-center my-4">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="48" cy="48" r={radius} className="stroke-black/5 dark:stroke-white/5 fill-transparent" strokeWidth={strokeWidth} />
              <circle
                cx="48"
                cy="48"
                r={radius}
                className={`fill-transparent transition-all ${burnoutScore > 50 ? 'stroke-rose-500' : 'stroke-accent'}`}
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                strokeDashoffset={circumference - (burnoutScore / 100) * circumference}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-lg font-black">{burnoutScore}%</span>
              <span className="text-[7px] font-bold text-muted-foreground uppercase">Score</span>
            </div>
          </div>

          <div className="text-[10px] text-muted-foreground max-w-[200px] leading-relaxed">
            {burnoutScore > 50 
              ? 'High burnout risk detected. Shift tasks, increase breaks, and strictly respect your sleep boundaries.'
              : 'Your scheduled workload lies safely within focus parameters. Keep maintaining steady buffers.'}
          </div>
        </GlassCard>

        {/* Stress Diagnostic Card */}
        <GlassCard className="p-5 flex flex-col items-center justify-between text-center relative overflow-hidden">
          <div className="absolute top-2 right-2 text-amber-500/20 dark:text-amber-500/10">
            <Activity className="w-12 h-12" />
          </div>

          <div className="space-y-1 z-10">
            <h4 className="text-xs font-bold text-foreground">Stress Level Metric</h4>
            <p className="text-[9px] text-muted-foreground uppercase tracking-widest">Overdue & Complexity Load</p>
          </div>

          <div className="relative w-24 h-24 flex items-center justify-center my-4">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="48" cy="48" r={radius} className="stroke-black/5 dark:stroke-white/5 fill-transparent" strokeWidth={strokeWidth} />
              <circle
                cx="48"
                cy="48"
                r={radius}
                className={`fill-transparent transition-all ${stressScore > 50 ? 'stroke-amber-500' : 'stroke-emerald-500'}`}
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                strokeDashoffset={circumference - (stressScore / 100) * circumference}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-lg font-black">{stressScore}%</span>
              <span className="text-[7px] font-bold text-muted-foreground uppercase">Score</span>
            </div>
          </div>

          <div className="text-[10px] text-muted-foreground max-w-[200px] leading-relaxed">
            {stressScore > 50
              ? 'Warning: Overdue bottleneck is generating cognitive clutter. Apply AI Remedies or reschedule.'
              : 'Excellent! Your backlog stress indicators are safe. Tasks are well-distributed.'}
          </div>
        </GlassCard>

        {/* Daily Coaching Tip */}
        <GlassCard className="p-5 flex flex-col justify-between text-left relative overflow-hidden h-full">
          <div className="absolute top-2 right-2 text-accent/15">
            <Compass className="w-12 h-12 animate-pulse-slow" />
          </div>

          <div className="space-y-1 z-10">
            <h4 className="text-xs font-bold text-foreground">Daily Time Tip</h4>
            <p className="text-[9px] text-muted-foreground uppercase tracking-widest">Coach Recommendation</p>
          </div>

          <div className="my-5 p-3 rounded-xl bg-accent/5 border border-accent/10 text-xs text-foreground italic leading-relaxed">
            "{dailyTip}"
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => handleSendMessage('Give me a morning time management tip.')}
              className="px-2.5 py-1 rounded-lg border border-black/5 dark:border-white/5 hover:bg-black/5 dark:hover:bg-white/5 text-[9px] font-bold uppercase text-muted-foreground hover:text-foreground"
            >
              Get Another Tip
            </button>
          </div>
        </GlassCard>

      </div>

      {/* Morning & Evening Check-in Action row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        
        {/* Morning Action Card */}
        <button
          onClick={() => handleSendMessage('Coach, start my Morning Planning session. Guide me through my priorities and focus limits.')}
          className="p-4 rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.01] dark:bg-white/[0.01] hover:bg-black/5 dark:hover:bg-white/5 text-left flex items-center justify-between group transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20 group-hover:scale-105 transition-all">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-foreground">Start Morning Planning Check-in</h4>
              <p className="text-[9px] text-muted-foreground">Align priorities, review energy levels, set goals</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:translate-x-0.5 transition-all" />
        </button>

        {/* Evening Action Card */}
        <button
          onClick={() => handleSendMessage('Coach, start my Evening Review. Let\'s evaluate my completed milestones, hurdles, and stress.')}
          className="p-4 rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.01] dark:bg-white/[0.01] hover:bg-black/5 dark:hover:bg-white/5 text-left flex items-center justify-between group transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 group-hover:scale-105 transition-all">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-foreground">Begin Evening Review</h4>
              <p className="text-[9px] text-muted-foreground">Reflect on completion rates, resolve backlog logjams</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:translate-x-0.5 transition-all" />
        </button>

      </div>

      {/* Coach Chat Panel */}
      <GlassCard className="p-5 flex flex-col h-[400px]">
        
        {/* Chat Console Messages Area */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-2 mb-4 scrollbar-thin scrollbar-thumb-black/5">
          <AnimatePresence initial={false}>
            {messages.map((m, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] p-3 rounded-2xl text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-accent text-accent-foreground rounded-tr-none'
                      : 'bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 text-foreground rounded-tl-none'
                  }`}
                >
                  <div className="text-[8px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                    {m.role === 'user' ? 'You' : `Coach (${persona})`}
                  </div>
                  <p className="whitespace-pre-line">{m.content}</p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {coachMutation.isPending && (
            <div className="flex justify-start">
              <div className="p-3 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 text-accent animate-spin" />
                <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider">Coach is thinking...</span>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            disabled={coachMutation.isPending}
            placeholder={`Talk to your AI Productivity Coach (${persona} style)...`}
            className="flex-1 min-w-0 bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-xl px-4 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-accent"
          />
          <button
            type="submit"
            disabled={coachMutation.isPending || !inputVal.trim()}
            className="p-2 bg-accent text-accent-foreground rounded-xl hover:opacity-90 active:scale-95 transition-all disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

      </GlassCard>

    </div>
  );
}

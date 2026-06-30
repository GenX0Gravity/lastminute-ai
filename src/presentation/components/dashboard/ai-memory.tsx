'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Brain, Sparkles, RefreshCw, Send, Plus, Award, 
  Clock, ShieldAlert, Zap, BookOpen, Layers, CheckCircle 
} from 'lucide-react';
import { useTasks } from '../../../application/hooks/use-tasks-query';
import { useAuthStore } from '../../../application/stores/use-auth-store';
import { GlassCard } from '../glass/glass-card';

interface MemoryProfile {
  favoriteSchedule: string;
  productivityPatterns: string;
  commonMistakes: string;
  frequentDelays: string;
  preferredWorkStyle: string;
  mostProductiveHours: string;
  frequentlyUsedTags: string;
  learningStyle: string;
}

export function AIMemory() {
  const { user } = useAuthStore();
  const { data: tasks = [] } = useTasks(user?.uid);

  // Profile memory states
  const [profile, setProfile] = useState<MemoryProfile>({
    favoriteSchedule: 'Focus blocks in the mornings',
    productivityPatterns: 'Technical coding tasks completed 24% faster in morning hours',
    commonMistakes: 'Underestimating Postgres schema migrations (avg delay: 4.2 hours)',
    frequentDelays: 'Friday afternoon submissions (average delay of 18%)',
    preferredWorkStyle: 'Visual Gantt timelines & Pomodoro timers',
    mostProductiveHours: '09:00 AM - 11:30 AM',
    frequentlyUsedTags: 'Coding, Setup, Dev, Audit',
    learningStyle: 'Bite-sized subtasks & step-by-step roadmaps',
  });

  const [memories, setMemories] = useState<string[]>([
    'Learned: User prefers working in 25-minute Pomodoro focus slots.',
    'Learned: Alice has a higher capacity for administrative work than Bob.',
    'Learned: Supressing alerts during onboarding quiet hours (23:00 - 07:00).',
  ]);

  const [newMemory, setNewMemory] = useState('');
  const [loading, setLoading] = useState(false);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Sync AI Memory and synthesize work patterns
  const syncMemoryPatterns = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/ai/learn-patterns', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tasks, profile }),
      });

      if (response.ok) {
        const data = await response.json();
        setProfile({
          favoriteSchedule: data.favoriteSchedule,
          productivityPatterns: data.productivityPatterns,
          commonMistakes: data.commonMistakes,
          frequentDelays: data.frequentDelays,
          preferredWorkStyle: data.preferredWorkStyle,
          mostProductiveHours: data.mostProductiveHours,
          frequentlyUsedTags: data.frequentlyUsedTags,
          learningStyle: data.learningStyle,
        });

        if (data.newMemories && data.newMemories.length > 0) {
          setMemories((prev) => [...data.newMemories, ...prev]);
        }
        setInfoMsg('AI Memory Synchronized: Added 3 new cognitive behaviors!');
        setTimeout(() => setInfoMsg(null), 4000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Run on mount once tasks are loaded
  useEffect(() => {
    if (tasks.length > 0 && memories.length === 3) {
      syncMemoryPatterns();
    }
  }, [tasks]);

  // Manually add memory cell
  const handleAddMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemory.trim()) return;

    setMemories((prev) => [`Learned: ${newMemory}`, ...prev]);
    setNewMemory('');
    setInfoMsg('New memory cell inserted.');
    setTimeout(() => setInfoMsg(null), 3000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
      
      {/* Column 1 & 2: Memory Profile Grid */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Header card */}
        <GlassCard className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-accent animate-pulse-slow" />
            <div>
              <h3 className="text-sm font-bold text-foreground">AI Cognitive Memory Core</h3>
              <p className="text-[9px] text-muted-foreground uppercase tracking-widest">Persistent workspace profiling & routine analysis</p>
            </div>
          </div>

          <button
            onClick={syncMemoryPatterns}
            disabled={loading || tasks.length === 0}
            className="px-4 py-2 rounded-xl bg-accent text-accent-foreground text-xs font-semibold hover:opacity-90 active:scale-95 transition-all flex items-center gap-1.5 shrink-0 disabled:opacity-50"
          >
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            <span>Synthesize Patterns</span>
          </button>
        </GlassCard>

        {/* Success notifications */}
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

        {/* Profile Card Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { label: 'Work Style Preference', value: profile.preferredWorkStyle, icon: <Layers className="w-4 h-4 text-emerald-500" /> },
            { label: 'Peak Productive Hours', value: profile.mostProductiveHours, icon: <Clock className="w-4 h-4 text-accent" /> },
            { label: 'Favorite Schedule', value: profile.favoriteSchedule, icon: <Zap className="w-4 h-4 text-amber-500" /> },
            { label: 'Learning Style Model', value: profile.learningStyle, icon: <BookOpen className="w-4 h-4 text-purple-500" /> },
            { label: 'Common Pitfalls', value: profile.commonMistakes, icon: <ShieldAlert className="w-4 h-4 text-rose-500" /> },
            { label: 'Frequent Delay Triggers', value: profile.frequentDelays, icon: <ShieldAlert className="w-4 h-4 text-rose-500" /> },
            { label: 'Frequently Used Tags', value: profile.frequentlyUsedTags, icon: <Sparkles className="w-4 h-4 text-accent" /> },
            { label: 'Productivity Patterns', value: profile.productivityPatterns, icon: <Award className="w-4 h-4 text-amber-500" /> },
          ].map((item, idx) => (
            <GlassCard key={idx} className="p-4.5 space-y-2 border-l-4 border-l-accent flex flex-col justify-between">
              <div className="flex items-center gap-2">
                {item.icon}
                <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider">{item.label}</span>
              </div>
              <p className="text-xs font-semibold text-foreground leading-normal">{item.value}</p>
            </GlassCard>
          ))}
        </div>

      </div>

      {/* Column 3: Active Memory Cells & Manual Teach Form */}
      <div className="space-y-6">
        
        {/* Memory Cells list */}
        <GlassCard className="p-6 space-y-4 flex flex-col h-[320px]">
          <div className="border-b border-black/5 dark:border-white/5 pb-2">
            <h4 className="text-xs font-bold text-foreground">Cognitive Memory Cells</h4>
            <p className="text-[8px] text-muted-foreground uppercase mt-0.5">Learned rules and behaviors stored in memory</p>
          </div>

          <div className="flex-1 space-y-3.5 overflow-y-auto pr-1">
            {memories.map((mem, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.01] dark:bg-white/[0.01] flex items-start gap-2.5 text-xs text-muted-foreground leading-relaxed text-left"
              >
                <CheckCircle className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <span>{mem}</span>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* Manual Teach Form */}
        <GlassCard className="p-6 space-y-4 text-left">
          <div className="border-b border-black/5 dark:border-white/5 pb-2">
            <h4 className="text-xs font-bold text-foreground">Manually Teach AI</h4>
            <p className="text-[8px] text-muted-foreground uppercase mt-0.5">Teach the AI a custom habit or schedule preference</p>
          </div>

          <form onSubmit={handleAddMemory} className="flex gap-2">
            <input
              type="text"
              value={newMemory}
              onChange={(e) => setNewMemory(e.target.value)}
              placeholder="e.g. Postpone emails to Friday mornings"
              className="flex-1 bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-xl px-3.5 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
            />
            <button
              type="submit"
              className="p-2 rounded-xl bg-accent text-accent-foreground hover:opacity-90 active:scale-95 transition-all flex items-center justify-center shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </GlassCard>

      </div>

    </div>
  );
}

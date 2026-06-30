'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Flame, Award, CheckCircle, Sparkles, RefreshCw, Plus, 
  Trash2, Compass, ShieldAlert, CheckSquare, Target, ChevronRight
} from 'lucide-react';
import { useAuthStore } from '../../../application/stores/use-auth-store';
import { GlassCard } from '../glass/glass-card';

interface Habit {
  id: string;
  title: string;
  time: string;
  category: 'Health' | 'Productivity' | 'Learning';
  streak: number;
  completedToday: boolean;
  history: boolean[]; // last 7 days
}

interface Goal {
  id: string;
  title: string;
  progress: number;
  target: number;
  type: 'weekly' | 'monthly' | 'long_term';
}

interface AIHabitRecommendation {
  title: string;
  frequency: string;
  time: string;
  category: 'Health' | 'Productivity' | 'Learning';
  reasoning: string;
}

export function HabitTracker() {
  const { user } = useAuthStore();

  // Habit list state
  const [habits, setHabits] = useState<Habit[]>([
    {
      id: 'habit-1',
      title: 'Morning Hydration & Stretching',
      time: '07:15',
      category: 'Health',
      streak: 4,
      completedToday: false,
      history: [true, true, false, true, true, true, false],
    },
    {
      id: 'habit-2',
      title: 'Deep Work Block Setup',
      time: '09:00',
      category: 'Productivity',
      streak: 6,
      completedToday: true,
      history: [true, true, true, true, true, true, true],
    },
    {
      id: 'habit-3',
      title: 'Digital Wind-down',
      time: '22:30',
      category: 'Health',
      streak: 0,
      completedToday: false,
      history: [false, false, true, false, false, false, false],
    },
  ]);

  // Goals state
  const [goals, setGoals] = useState<Goal[]>([
    { id: 'g-1', title: 'Complete 3 Gym Workouts', progress: 2, target: 3, type: 'weekly' },
    { id: 'g-2', title: 'Read 100 pages of book', progress: 45, target: 100, type: 'weekly' },
    { id: 'g-3', title: 'Limit coffee intake < 20 cups', progress: 12, target: 20, type: 'monthly' },
    { id: 'g-4', title: 'Launch personal project portfolio', progress: 0, target: 1, type: 'long_term' },
  ]);

  // Recommendation states
  const [recommendations, setRecommendations] = useState<AIHabitRecommendation[]>([]);
  const [recLoading, setRecLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // New goal input states
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalType, setNewGoalType] = useState<Goal['type']>('weekly');
  const [newGoalTarget, setNewGoalTarget] = useState(1);

  // New habit input states
  const [newHabitTitle, setNewHabitTitle] = useState('');
  const [newHabitTime, setNewHabitTime] = useState('08:00');
  const [newHabitCat, setNewHabitCat] = useState<Habit['category']>('Productivity');

  // Trigger habit recommendation on load
  useEffect(() => {
    fetchRecommendations();
  }, []);

  const fetchRecommendations = async () => {
    setRecLoading(true);
    try {
      const response = await fetch('/api/ai/recommend-habits', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ onboarding: user?.onboarding }),
      });

      if (response.ok) {
        const data = await response.json();
        setRecommendations(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setRecLoading(false);
    }
  };

  const toggleHabit = (id: string) => {
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id === id) {
          const completed = !h.completedToday;
          return {
            ...h,
            completedToday: completed,
            streak: completed ? h.streak + 1 : Math.max(0, h.streak - 1),
          };
        }
        return h;
      })
    );
  };

  const adoptRecommendation = (rec: AIHabitRecommendation) => {
    const newHabit: Habit = {
      id: `adopted-${Date.now()}`,
      title: rec.title,
      time: rec.time,
      category: rec.category,
      streak: 0,
      completedToday: false,
      history: [false, false, false, false, false, false, false],
    };

    setHabits((prev) => [newHabit, ...prev]);
    setSuccessMsg(`Adopted habit: "${rec.title}"!`);
    setTimeout(() => setSuccessMsg(null), 3000);

    // Remove from recommendation list
    setRecommendations((prev) => prev.filter((r) => r.title !== rec.title));
  };

  const createCustomHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitTitle.trim()) return;

    const newHabit: Habit = {
      id: `custom-habit-${Date.now()}`,
      title: newHabitTitle,
      time: newHabitTime,
      category: newHabitCat,
      streak: 0,
      completedToday: false,
      history: [false, false, false, false, false, false, false],
    };

    setHabits((prev) => [newHabit, ...prev]);
    setNewHabitTitle('');
  };

  const createGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalTitle.trim()) return;

    const newGoal: Goal = {
      id: `custom-goal-${Date.now()}`,
      title: newGoalTitle,
      progress: 0,
      target: newGoalTarget,
      type: newGoalType,
    };

    setGoals((prev) => [...prev, newGoal]);
    setNewGoalTitle('');
    setNewGoalTarget(1);
  };

  const incrementGoal = (id: string) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id === id) {
          return {
            ...g,
            progress: Math.min(g.target, g.progress + 1),
          };
        }
        return g;
      })
    );
  };

  const removeGoal = (id: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== id));
  };

  const removeHabit = (id: string) => {
    setHabits((prev) => prev.filter((h) => h.id !== id));
  };

  // Compute Overall Consistency Rating %
  const calculateConsistency = () => {
    let totalChecks = 0;
    let completedChecks = 0;

    habits.forEach((h) => {
      // Historical checks
      totalChecks += h.history.length + 1; // last 7 days + today
      completedChecks += h.history.filter(Boolean).length + (h.completedToday ? 1 : 0);
    });

    if (totalChecks === 0) return 0;
    return Math.round((completedChecks / totalChecks) * 100);
  };

  const consistencyScore = calculateConsistency();

  // Achievement Progression Level
  const getAchievementLevel = () => {
    const totalStreaks = habits.reduce((acc, h) => acc + h.streak, 0);
    if (totalStreaks >= 15) return { title: 'Consistency Legend', icon: '👑', desc: 'Maintained 15+ streak days across routines.' };
    if (totalStreaks >= 6) return { title: 'Routine Practitioner', icon: '🧘', desc: 'Actively establishing healthy triggers.' };
    return { title: 'Habit Initiate', icon: '🌱', desc: 'Slightly calibrating core micro-habits.' };
  };

  const achievement = getAchievementLevel();

  // SVGs parameters
  const radius = 36;
  const strokeWidth = 6;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
      
      {/* Column 1: Daily Habits & Streaks */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Success message banner */}
        <AnimatePresence>
          {successMsg && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs font-semibold"
            >
              {successMsg}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Habits Card list */}
        <GlassCard className="p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-black/5 dark:border-white/5 pb-3">
            <div>
              <h3 className="text-sm font-bold text-foreground">Daily Habit Triggers</h3>
              <p className="text-[9px] text-muted-foreground uppercase tracking-wider">Tick habits as you finish them today</p>
            </div>
            
            {/* Quick add custom habit form */}
            <form onSubmit={createCustomHabit} className="flex gap-2 shrink-0">
              <input
                type="text"
                value={newHabitTitle}
                onChange={(e) => setNewHabitTitle(e.target.value)}
                placeholder="New daily habit..."
                className="bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg px-2.5 py-1 text-[10px] focus:outline-none"
              />
              <button
                type="submit"
                className="p-1 rounded-lg bg-accent text-accent-foreground hover:opacity-90 transition-all flex items-center justify-center"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>
          </div>

          <div className="space-y-3">
            {habits.map((habit) => (
              <div
                key={habit.id}
                className="p-3.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.01] dark:bg-white/[0.01] flex items-center justify-between gap-4"
              >
                {/* Left check controls */}
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={habit.completedToday}
                    onChange={() => toggleHabit(habit.id)}
                    className="w-4.5 h-4.5 accent-accent rounded cursor-pointer"
                  />
                  <div>
                    <span className={`text-xs font-bold ${habit.completedToday ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                      {habit.title}
                    </span>
                    <div className="flex items-center gap-2 mt-0.5 text-[8px] font-bold text-muted-foreground uppercase tracking-wider">
                      <span>🕒 {habit.time}</span>
                      <span>•</span>
                      <span>{habit.category}</span>
                    </div>
                  </div>
                </div>

                {/* Right streak triggers */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded text-amber-500 text-[10px] font-bold">
                    <Flame className="w-3.5 h-3.5 fill-amber-500" />
                    <span>{habit.streak}d streak</span>
                  </div>

                  <button
                    onClick={() => removeHabit(habit.id)}
                    className="p-1 text-muted-foreground hover:text-rose-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* Broad Goals Section */}
        <GlassCard className="p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-black/5 dark:border-white/5 pb-3">
            <div>
              <h3 className="text-sm font-bold text-foreground">Workload Goals</h3>
              <p className="text-[9px] text-muted-foreground uppercase tracking-wider">Weekly, Monthly, and Long-Term Targets</p>
            </div>
            
            {/* Quick add goal form */}
            <form onSubmit={createGoal} className="flex gap-2 items-center text-xs">
              <input
                type="text"
                value={newGoalTitle}
                onChange={(e) => setNewGoalTitle(e.target.value)}
                placeholder="New goal..."
                className="bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg px-2 py-1 text-[10px]"
              />
              <select
                value={newGoalType}
                onChange={(e) => setNewGoalType(e.target.value as any)}
                className="bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg px-1.5 py-1 text-[10px]"
              >
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="long_term">Long Term</option>
              </select>
              <button
                type="submit"
                className="p-1 rounded-lg bg-accent text-accent-foreground hover:opacity-90 transition-all flex items-center justify-center"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>
          </div>

          <div className="space-y-4">
            {(['weekly', 'monthly', 'long_term'] as Goal['type'][]).map((type) => {
              const filtered = goals.filter((g) => g.type === type);
              if (filtered.length === 0) return null;

              return (
                <div key={type} className="space-y-2">
                  <h4 className="text-[9px] uppercase font-bold text-muted-foreground tracking-widest pl-1">
                    {type.replace('_', ' ')} goals
                  </h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {filtered.map((goal) => {
                      const percent = Math.round((goal.progress / goal.target) * 100);
                      return (
                        <div
                          key={goal.id}
                          className="p-3 rounded-xl border border-black/5 dark:border-white/5 bg-black/[0.01] dark:bg-white/[0.01] flex flex-col gap-2"
                        >
                          <div className="flex justify-between items-start gap-2">
                            <span className="text-[11px] font-bold text-foreground truncate max-w-[150px]">{goal.title}</span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => incrementGoal(goal.id)}
                                className="px-1.5 py-0.5 rounded bg-accent/10 hover:bg-accent/20 text-accent text-[9px] font-bold uppercase transition-all"
                              >
                                {goal.progress}/{goal.target}
                              </button>
                              <button
                                onClick={() => removeGoal(goal.id)}
                                className="text-muted-foreground hover:text-rose-500 transition-colors p-0.5"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="h-1.5 w-full bg-black/5 dark:bg-white/5 rounded-full overflow-hidden">
                              <div className="h-full bg-accent" style={{ width: `${percent}%` }} />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </GlassCard>

      </div>

      {/* Column 2: Consistency Analytics & AI Recommendations */}
      <div className="space-y-6">
        
        {/* Habit Consistency card */}
        <GlassCard className="p-5 flex flex-col items-center justify-center text-center">
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-foreground">Habit Consistency Meter</h4>
            <p className="text-[9px] text-muted-foreground uppercase tracking-widest">Rate of completion (7d footprint)</p>
          </div>

          <div className="relative w-24 h-24 flex items-center justify-center my-4">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="48" cy="48" r={radius} className="stroke-black/5 dark:stroke-white/5 fill-transparent" strokeWidth={strokeWidth} />
              <circle
                cx="48"
                cy="48"
                r={radius}
                className="stroke-accent fill-transparent transition-all"
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                strokeDashoffset={circumference - (consistencyScore / 100) * circumference}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-lg font-black">{consistencyScore}%</span>
              <span className="text-[7px] font-bold text-muted-foreground uppercase">Rate</span>
            </div>
          </div>

          <div className="text-[10px] text-muted-foreground max-w-[200px] leading-relaxed">
            {consistencyScore > 70
              ? 'Outstanding routine adherence! Your habits are successfully embedding into your lifestyle.'
              : 'Try adopting smaller focus triggers or rescheduling tasks to build initial momentum.'}
          </div>
        </GlassCard>

        {/* Achievement Level Progress card */}
        <GlassCard className="p-5 flex items-center gap-3">
          <div className="text-3xl p-2.5 rounded-2xl bg-accent/10 border border-accent/20">
            {achievement.icon}
          </div>
          <div className="text-left space-y-0.5">
            <span className="text-[8px] font-bold text-muted-foreground uppercase tracking-wider">Productivity Tier</span>
            <h4 className="text-xs font-bold text-foreground">{achievement.title}</h4>
            <p className="text-[9px] text-muted-foreground leading-tight">{achievement.desc}</p>
          </div>
        </GlassCard>

        {/* AI Recommendations list */}
        <GlassCard className="p-5 space-y-4">
          <div className="flex justify-between items-center border-b border-black/5 dark:border-white/5 pb-2">
            <div className="flex items-center gap-1 text-accent">
              <Sparkles className="w-4 h-4 text-accent animate-pulse-slow" />
              <h4 className="text-xs font-bold text-foreground">AI Custom Routine Recommendations</h4>
            </div>
            <button 
              onClick={fetchRecommendations}
              disabled={recLoading}
              className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground hover:text-foreground"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${recLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {recLoading ? (
            <div className="h-32 flex flex-col items-center justify-center text-center">
              <RefreshCw className="w-6 h-6 text-accent animate-spin" />
              <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-widest mt-2">Consulting routine constraints...</span>
            </div>
          ) : recommendations.length === 0 ? (
            <p className="text-[10px] text-muted-foreground italic">No routine recommendations found. Click refresh to query.</p>
          ) : (
            <div className="space-y-3">
              {recommendations.map((rec, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl border border-black/5 dark:border-white/5 bg-black/[0.01] dark:bg-white/[0.01] flex flex-col gap-2 text-left"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="text-[11px] font-bold text-foreground leading-tight block">{rec.title}</span>
                      <span className="text-[8px] text-muted-foreground uppercase font-bold tracking-wider mt-0.5">
                        🕒 {rec.time} • {rec.category}
                      </span>
                    </div>

                    <button
                      onClick={() => adoptRecommendation(rec)}
                      className="px-2 py-1 rounded bg-accent text-accent-foreground text-[8px] font-bold uppercase hover:opacity-90 active:scale-95 transition-all shadow-xs shrink-0"
                    >
                      Adopt
                    </button>
                  </div>

                  <p className="text-[10px] text-muted-foreground leading-relaxed">
                    {rec.reasoning}
                  </p>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

      </div>

    </div>
  );
}

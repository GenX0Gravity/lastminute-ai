'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/application/stores/use-auth-store';
import { DashboardLayout } from '@/presentation/components/glass/dashboard-layout';
import { CommitmentList } from '@/presentation/components/dashboard/commitment-list';
import { CommitmentDetail } from '@/presentation/components/dashboard/commitment-detail';
import { OnboardingWizard } from '@/presentation/components/dashboard/onboarding-wizard';
import { QuickAddBar } from '@/presentation/components/dashboard/quick-add-bar';
import { DashboardCharts } from '@/presentation/components/dashboard/dashboard-charts';
import { AIInsights } from '@/presentation/components/dashboard/ai-insights';
import { TodaySchedule } from '@/presentation/components/dashboard/today-schedule';
import { TaskWorkspace } from '@/presentation/components/dashboard/task-workspace';
import { AIScheduler } from '@/presentation/components/dashboard/ai-scheduler';
import { AICoach } from '@/presentation/components/dashboard/ai-coach';
import { DeepFocus } from '@/presentation/components/dashboard/deep-focus';
import { HabitTracker } from '@/presentation/components/dashboard/habit-tracker';
import { AutonomousPlanner } from '@/presentation/components/dashboard/autonomous-planner';
import { DecisionEngine } from '@/presentation/components/dashboard/decision-engine';
import { AdvancedAnalytics } from '@/presentation/components/dashboard/advanced-analytics';
import { NotificationEngine } from '@/presentation/components/dashboard/notification-engine';
import { WeeklyInsights } from '@/presentation/components/dashboard/weekly-insights';
import { TeamSpace } from '@/presentation/components/dashboard/team-space';
import { GamificationSpace } from '@/presentation/components/dashboard/gamification-space';
import { EmergencyRescue } from '@/presentation/components/dashboard/emergency-rescue';
import { AIMemory } from '@/presentation/components/dashboard/ai-memory';
import { useCommitments } from '@/application/hooks/use-commitments-query';
import { GlassCard } from '@/presentation/components/glass/glass-card';
import { Sparkles, Mail, Lock, ArrowRight, BrainCircuit, KeyRound, LogIn, ChevronLeft, Calendar, LayoutGrid } from 'lucide-react';

export default function HomePage() {
  const { 
    user, 
    loading, 
    loginWithEmail, 
    signUpWithEmail,
    loginWithGoogle,
    resetPassword,
    loginAsDemo, 
    error: authError 
  } = useAuthStore();
  
  const { data: commitments = [] } = useCommitments(user?.uid);
  const [activeTab, setActiveTab] = useState<'timeline' | 'commitments'>('timeline');
  const [mainTab, setMainTab] = useState<'planner' | 'workspace' | 'scheduler' | 'coach' | 'focus' | 'habits' | 'autoplan' | 'decision' | 'analytics' | 'notifications' | 'insights' | 'team' | 'rewards' | 'rescue' | 'memory'>('planner');

  // Auth Form State
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Clear states when switching modes
  useEffect(() => {
    setFormError(null);
    setSuccessMessage(null);
  }, [isSignUp, isForgotPassword]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMessage(null);
    setSubmitting(true);

    try {
      if (isForgotPassword) {
        await resetPassword(email);
        setSuccessMessage('Password reset link sent! Check your inbox.');
        setEmail('');
      } else if (isSignUp) {
        await signUpWithEmail(email, password);
        setSuccessMessage('Account registered! Proceeding to onboarding...');
      } else {
        await loginWithEmail(email, password);
      }
    } catch (err: any) {
      setFormError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setFormError(null);
    try {
      await loginWithGoogle();
    } catch (err: any) {
      setFormError(err.message || 'Google Login failed');
    }
  };

  // 1. Loading Screen
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground transition-all duration-300">
        <div className="fixed inset-0 z-0 pointer-events-none opacity-35 dark:opacity-15 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px]" />
        
        <div className="relative z-10 flex flex-col items-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-accent flex items-center justify-center text-accent-foreground animate-pulse shadow-[0_4px_20px_rgba(99,102,241,0.3)]">
            <Sparkles className="w-6 h-6 animate-pulse-slow" />
          </div>
          <div className="space-y-1 text-center">
            <h2 className="text-base font-bold tracking-tight">LastMinute AI</h2>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest animate-pulse">Initializing Planner...</p>
          </div>
        </div>
      </div>
    );
  }

  // 2. Onboarding Flow (Authenticated but not onboarded)
  if (user && !user.isOnboarded) {
    return <OnboardingWizard />;
  }

  // 3. Authentication Screen (Unauthenticated)
  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 relative bg-background text-foreground overflow-hidden">
        
        {/* Dynamic ambient lights */}
        <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-accent/10 blur-[100px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-80 h-80 rounded-full bg-violet-500/10 blur-[100px] pointer-events-none" />

        <div className="w-full max-w-md relative z-10 space-y-6 text-center">
          
          {/* Logo & Headline */}
          <div className="space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-accent flex items-center justify-center text-accent-foreground mx-auto shadow-[0_4px_20px_rgba(99,102,241,0.25)]">
              <Sparkles className="w-6 h-6 animate-pulse-slow" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">LastMinute AI</h1>
            <p className="text-sm text-muted-foreground max-w-xs mx-auto leading-relaxed">
              Proactive milestone planner helping you prepare for exams, bill payments, and meetings.
            </p>
          </div>

          {/* Login Card */}
          <GlassCard className="border border-black/10 dark:border-white/10 shadow-2xl p-8 text-left">
            <h2 className="text-lg font-bold tracking-tight mb-5">
              {isForgotPassword 
                ? 'Reset Password' 
                : isSignUp 
                ? 'Create your workspace' 
                : 'Welcome back'}
            </h2>

            {/* Error notifications */}
            {(formError || authError) && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs leading-relaxed">
                {formError || authError}
              </div>
            )}

            {/* Success notifications */}
            {successMessage && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs leading-relaxed">
                {successMessage}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="email"
                    required
                    placeholder="name@domain.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent transition-all text-xs"
                  />
                </div>
              </div>

              {!isForgotPassword && (
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Password</label>
                    {!isSignUp && (
                      <button
                        type="button"
                        onClick={() => setIsForgotPassword(true)}
                        className="text-[10px] text-accent hover:underline focus:outline-none"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent transition-all text-xs"
                    />
                  </div>
                </div>
              )}

              {/* Login Actions */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-accent text-accent-foreground text-xs font-semibold hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 mt-2 shadow-[0_4px_14px_rgba(99,102,241,0.2)]"
              >
                {submitting ? (
                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                ) : isForgotPassword ? (
                  <>
                    <KeyRound className="w-4 h-4" />
                    <span>Send Reset Email</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>{isSignUp ? 'Register Account' : 'Sign In with Email'}</span>
                  </>
                )}
              </button>
            </form>

            {/* Back to Login option if forgot password */}
            {isForgotPassword && (
              <button
                onClick={() => setIsForgotPassword(false)}
                className="w-full mt-4 flex items-center justify-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back to Login</span>
              </button>
            )}

            {!isForgotPassword && (
              <>
                <div className="relative my-5 flex items-center justify-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-black/10 dark:border-white/10" />
                  </div>
                  <span className="relative z-10 px-3 bg-[#fafafa] dark:bg-[#121214] text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                    Or Connect With
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  {/* Google Login Button */}
                  <button
                    onClick={handleGoogleLogin}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-black/10 dark:border-white/10 bg-background text-foreground text-xs font-semibold hover:bg-black/[0.02] dark:hover:bg-white/[0.02] active:scale-[0.98] transition-all shadow-xs"
                  >
                    <svg className="w-4 h-4 mr-0.5" viewBox="0 0 24 24">
                      <path
                        fill="#EA4335"
                        d="M12.24 10.285V14.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.859-3.579-7.859-8s3.53-8 7.859-8c2.46 0 4.105 1.025 5.047 1.926l3.245-3.125C18.29 1.83 15.47 0 12.24 0c-6.63 0-12 5.37-12 12s5.37 12 12 12c6.93 0 11.52-4.875 11.52-11.715 0-.785-.085-1.385-.19-2H12.24z"
                      />
                    </svg>
                    <span>Continue with Google</span>
                  </button>

                  {/* Quick Demo Access (Zero Config) */}
                  <button
                    onClick={loginAsDemo}
                    className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.04] border border-black/10 dark:border-white/10 text-foreground text-xs font-semibold hover:bg-black/[0.07] dark:hover:bg-white/[0.07] active:scale-[0.98] transition-all shadow-sm"
                  >
                    <BrainCircuit className="w-4 h-4 text-accent" />
                    <span>Access Demo Workspace (Guest)</span>
                    <ArrowRight className="w-3.5 h-3.5 ml-0.5 text-muted-foreground" />
                  </button>
                </div>
              </>
            )}
          </GlassCard>

          {/* Toggle view */}
          {!isForgotPassword && (
            <div className="text-center text-xs text-muted-foreground">
              {isSignUp ? (
                <p>
                  Already have an account?{' '}
                  <button onClick={() => setIsSignUp(false)} className="text-accent font-semibold hover:underline">
                    Sign In
                  </button>
                </p>
              ) : (
                <p>
                  Need a new workspace?{' '}
                  <button onClick={() => setIsSignUp(true)} className="text-accent font-semibold hover:underline">
                    Sign Up
                  </button>
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 4. Main Application Dashboard (Authenticated & Onboarded)
  return (
    <DashboardLayout>
      <div className="space-y-6">
        
        {/* Row 1: Quick Add Input Bar */}
        <QuickAddBar />

        {/* Row 2: Stats Circles and SVG Bar Progress Charts */}
        <DashboardCharts commitments={commitments} />

        {/* Row 3: AI Proactive Suggestions & Motivational Quotes */}
        <AIInsights commitments={commitments} user={user} />

        {/* Main Workspace Switcher Header */}
        <div className="flex items-center justify-between border-b border-black/10 dark:border-white/10 pb-1 mb-2">
          <div className="flex gap-6">
            <button
              onClick={() => setMainTab('planner')}
              className={`text-sm font-bold pb-2 relative transition-all ${
                mainTab === 'planner'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>Milestone Planner</span>
              {mainTab === 'planner' && (
                <motion.div
                  layoutId="activeWorkspaceTabLine"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                />
              )}
            </button>
            <button
              onClick={() => setMainTab('workspace')}
              className={`text-sm font-bold pb-2 relative transition-all ${
                mainTab === 'workspace'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>Granular Task Boards</span>
              {mainTab === 'workspace' && (
                <motion.div
                  layoutId="activeWorkspaceTabLine"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                />
              )}
            </button>
            <button
              onClick={() => setMainTab('scheduler')}
              className={`text-sm font-bold pb-2 relative transition-all ${
                mainTab === 'scheduler'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>AI Day Scheduler</span>
              {mainTab === 'scheduler' && (
                <motion.div
                  layoutId="activeWorkspaceTabLine"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                />
              )}
            </button>
            <button
              onClick={() => setMainTab('coach')}
              className={`text-sm font-bold pb-2 relative transition-all ${
                mainTab === 'coach'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>AI Coach</span>
              {mainTab === 'coach' && (
                <motion.div
                  layoutId="activeWorkspaceTabLine"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                />
              )}
            </button>
            <button
              onClick={() => setMainTab('focus')}
              className={`text-sm font-bold pb-2 relative transition-all ${
                mainTab === 'focus'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>Deep Focus</span>
              {mainTab === 'focus' && (
                <motion.div
                  layoutId="activeWorkspaceTabLine"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                />
              )}
            </button>
            <button
              onClick={() => setMainTab('habits')}
              className={`text-sm font-bold pb-2 relative transition-all ${
                mainTab === 'habits'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>Habits</span>
              {mainTab === 'habits' && (
                <motion.div
                  layoutId="activeWorkspaceTabLine"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                />
              )}
            </button>
            <button
              onClick={() => setMainTab('autoplan')}
              className={`text-sm font-bold pb-2 relative transition-all ${
                mainTab === 'autoplan'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>AI Roadmap</span>
              {mainTab === 'autoplan' && (
                <motion.div
                  layoutId="activeWorkspaceTabLine"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                />
              )}
            </button>
            <button
              onClick={() => setMainTab('decision')}
              className={`text-sm font-bold pb-2 relative transition-all ${
                mainTab === 'decision'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>AI Decisions</span>
              {mainTab === 'decision' && (
                <motion.div
                  layoutId="activeWorkspaceTabLine"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                />
              )}
            </button>
            <button
              onClick={() => setMainTab('analytics')}
              className={`text-sm font-bold pb-2 relative transition-all ${
                mainTab === 'analytics'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>Analytics</span>
              {mainTab === 'analytics' && (
                <motion.div
                  layoutId="activeWorkspaceTabLine"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                />
              )}
            </button>
            <button
              onClick={() => setMainTab('notifications')}
              className={`text-sm font-bold pb-2 relative transition-all ${
                mainTab === 'notifications'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>Notifications</span>
              {mainTab === 'notifications' && (
                <motion.div
                  layoutId="activeWorkspaceTabLine"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                />
              )}
            </button>
            <button
              onClick={() => setMainTab('insights')}
              className={`text-sm font-bold pb-2 relative transition-all ${
                mainTab === 'insights'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>AI Insights</span>
              {mainTab === 'insights' && (
                <motion.div
                  layoutId="activeWorkspaceTabLine"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                />
              )}
            </button>
            <button
              onClick={() => setMainTab('team')}
              className={`text-sm font-bold pb-2 relative transition-all ${
                mainTab === 'team'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>Team Space</span>
              {mainTab === 'team' && (
                <motion.div
                  layoutId="activeWorkspaceTabLine"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                />
              )}
            </button>
            <button
              onClick={() => setMainTab('rewards')}
              className={`text-sm font-bold pb-2 relative transition-all ${
                mainTab === 'rewards'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>AI Rewards</span>
              {mainTab === 'rewards' && (
                <motion.div
                  layoutId="activeWorkspaceTabLine"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                />
              )}
            </button>
            <button
              onClick={() => setMainTab('rescue')}
              className={`text-sm font-bold pb-2 relative transition-all ${
                mainTab === 'rescue'
                  ? 'text-rose-500 font-extrabold'
                  : 'text-muted-foreground hover:text-rose-500/80'
              }`}
            >
              <span>🚨 Rescue Mode</span>
              {mainTab === 'rescue' && (
                <motion.div
                  layoutId="activeWorkspaceTabLine"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-rose-500"
                />
              )}
            </button>
            <button
              onClick={() => setMainTab('memory')}
              className={`text-sm font-bold pb-2 relative transition-all ${
                mainTab === 'memory'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>AI Memory</span>
              {mainTab === 'memory' && (
                <motion.div
                  layoutId="activeWorkspaceTabLine"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                />
              )}
            </button>
          </div>
        </div>

        {mainTab === 'planner' ? (
          /* Row 4: Timeline and List Toggle Grid */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            
            {/* Left Column (spans 2 on desktop) */}
            <div className="lg:col-span-2 space-y-4">
              
              {/* Tab switch header */}
              <div className="flex items-center justify-between border-b border-black/5 dark:border-white/5 pb-2">
                <h2 className="text-sm font-bold tracking-tight text-foreground flex items-center gap-2">
                  <span className="inline-block w-2 h-2 rounded-full bg-accent animate-pulse-slow" />
                  <span>{activeTab === 'timeline' ? "Today's Schedule Routine" : 'Your Milestone Collections'}</span>
                </h2>

                <div className="flex p-0.5 rounded-lg bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 text-[10px] font-bold">
                  <button
                    onClick={() => setActiveTab('timeline')}
                    className={`flex items-center gap-1 px-3 py-1 rounded-md transition-all ${
                      activeTab === 'timeline'
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Calendar className="w-3 h-3" />
                    <span>Routine Timeline</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('commitments')}
                    className={`flex items-center gap-1 px-3 py-1 rounded-md transition-all ${
                      activeTab === 'commitments'
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <LayoutGrid className="w-3 h-3" />
                    <span>Milestones List</span>
                  </button>
                </div>
              </div>

              {/* Render Tab Contents */}
              <div className="transition-all duration-300">
                {activeTab === 'timeline' ? (
                  <TodaySchedule commitments={commitments} />
                ) : (
                  <CommitmentList />
                )}
              </div>

            </div>

            {/* Right Column (spans 1 on desktop) */}
            <div className="sticky top-24">
              <CommitmentDetail />
            </div>
          </div>
        ) : mainTab === 'workspace' ? (
          <div className="transition-all duration-300">
            <TaskWorkspace />
          </div>
        ) : mainTab === 'scheduler' ? (
          <div className="transition-all duration-300">
            <AIScheduler />
          </div>
        ) : mainTab === 'coach' ? (
          <div className="transition-all duration-300">
            <AICoach />
          </div>
        ) : mainTab === 'focus' ? (
          <div className="transition-all duration-300">
            <DeepFocus />
          </div>
        ) : mainTab === 'habits' ? (
          <div className="transition-all duration-300">
            <HabitTracker />
          </div>
        ) : mainTab === 'autoplan' ? (
          <div className="transition-all duration-300">
            <AutonomousPlanner />
          </div>
        ) : mainTab === 'decision' ? (
          <div className="transition-all duration-300">
            <DecisionEngine />
          </div>
        ) : mainTab === 'analytics' ? (
          <div className="transition-all duration-300">
            <AdvancedAnalytics />
          </div>
        ) : mainTab === 'notifications' ? (
          <div className="transition-all duration-300">
            <NotificationEngine />
          </div>
        ) : mainTab === 'insights' ? (
          <div className="transition-all duration-300">
            <WeeklyInsights />
          </div>
        ) : mainTab === 'team' ? (
          <div className="transition-all duration-300">
            <TeamSpace />
          </div>
        ) : mainTab === 'rewards' ? (
          <div className="transition-all duration-300">
            <GamificationSpace />
          </div>
        ) : mainTab === 'rescue' ? (
          <div className="transition-all duration-300">
            <EmergencyRescue />
          </div>
        ) : (
          <div className="transition-all duration-300">
            <AIMemory />
          </div>
        )}

      </div>
    </DashboardLayout>
  );
}

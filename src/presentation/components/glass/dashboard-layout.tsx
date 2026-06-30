'use client';

import React, { useState } from 'react';
import { useAuthStore } from '@/application/stores/use-auth-store';
import { useCommitmentStore } from '@/application/stores/use-commitment-store';
import { useCommitments } from '@/application/hooks/use-commitments-query';
import { ThemeToggle } from '@/presentation/components/theme/theme-toggle';
import { AICopilotDrawer } from '@/presentation/components/chat/ai-copilot-drawer';
import { CommitmentCreator } from '@/presentation/components/dashboard/commitment-creator';
import { ProfilePanel } from '@/presentation/components/dashboard/profile-panel';
import { IntelligentReminderProvider, useIntelligentReminders } from '../../providers/intelligent-reminder-provider';
import { ReminderDrawer } from '../dashboard/reminder-drawer';
import { VoiceAssistant } from '../dashboard/voice-assistant';
import { 
  Sparkles, LogOut, Search, Plus, Filter, LayoutGrid, Calendar, 
  CheckSquare, AlertCircle, RefreshCw, BarChart2, Bell, BrainCircuit
} from 'lucide-react';
import { CommitmentType } from '@/core/entities/commitment';

const FILTER_OPTIONS: { value: 'all' | CommitmentType; label: string; icon: string }[] = [
  { value: 'all', label: 'All', icon: '🎯' },
  { value: 'exam', label: 'Exams', icon: '📝' },
  { value: 'assignment', label: 'Assignments', icon: '💻' },
  { value: 'bill_payment', label: 'Bills', icon: '💵' },
  { value: 'meeting', label: 'Meetings', icon: '🤝' },
  { value: 'interview', label: 'Interviews', icon: '👔' },
];

function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuthStore();
  const { data: commitments = [] } = useCommitments(user?.uid);
  const { 
    filterType, setFilterType, 
    searchQuery, setSearchQuery, 
    setIsAddingCommitment 
  } = useCommitmentStore();

  const [copilotOpen, setCopilotOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const { unreadCount } = useIntelligentReminders();

  // Statistics calculation
  const total = commitments.length;
  const completed = commitments.filter((c) => c.status === 'completed').length;
  const pending = total - completed;
  const overdue = commitments.filter(
    (c) => c.status !== 'completed' && new Date(c.deadline).getTime() < new Date().getTime()
  ).length;

  return (
    <div className="min-h-screen flex flex-col bg-background font-sans transition-all duration-300">
      
      {/* Dynamic Background Mesh Grid */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-40 dark:opacity-20 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px]" />

      {/* Main App Container */}
      <div className="relative z-10 flex-1 flex flex-col max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6">
        
        {/* Top Glass Navigation Bar */}
        <header className="glass-panel flex items-center justify-between px-6 py-4 rounded-2xl shadow-sm border border-black/10 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-accent-foreground shadow-[0_4px_14px_rgba(99,102,241,0.3)]">
              <Sparkles className="w-5 h-5 animate-pulse-slow" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-foreground">LastMinute AI</h1>
              <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Proactive Assistant</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Copilot Activator */}
            <button
              onClick={() => setCopilotOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent/10 border border-accent/20 hover:bg-accent/15 text-accent text-xs font-semibold transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <BrainCircuit className="w-4 h-4" />
              <span className="hidden sm:inline">Ask Copilot</span>
            </button>

            <ThemeToggle />

            {/* Intelligent Reminders Center Trigger */}
            <button
              onClick={() => setReminderOpen(true)}
              className="relative p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground hover:text-foreground transition-colors"
              title="Intelligent Alerts Center"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              )}
            </button>

            {/* User Profile sign-out */}
            <div className="flex items-center gap-2.5 pl-2.5 border-l border-black/10 dark:border-white/10">
              <div 
                onClick={() => setProfileOpen(true)}
                className="hidden md:flex flex-col text-right cursor-pointer hover:opacity-80 transition-opacity"
                title="Edit profile & preferences"
              >
                <span className="text-xs font-semibold text-foreground">{user?.displayName}</span>
                <span className="text-[10px] text-muted-foreground leading-none">{user?.email}</span>
              </div>
              <button
                onClick={() => logout()}
                className="p-2 rounded-lg hover:bg-rose-500/10 text-muted-foreground hover:text-rose-500 transition-colors"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Stats Grid */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Scheduled Commitments', val: total, color: 'text-accent', icon: Calendar },
            { label: 'Active Plans', val: pending, color: 'text-amber-500', icon: CheckSquare },
            { label: 'Completed Actions', val: completed, color: 'text-emerald-500', icon: BarChart2 },
            { label: 'Overdue Warnings', val: overdue, color: overdue > 0 ? 'text-rose-500 animate-pulse' : 'text-slate-500', icon: AlertCircle },
          ].map((stat, i) => (
            <div
              key={i}
              className="glass-panel p-4 rounded-2xl flex items-center justify-between border border-black/10 dark:border-white/10"
            >
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">{stat.label}</span>
                <p className={`text-2xl font-extrabold tracking-tight ${stat.color}`}>{stat.val}</p>
              </div>
              <div className={`p-2.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/5 dark:border-white/5 ${stat.color}`}>
                <stat.icon className="w-4 h-4" />
              </div>
            </div>
          ))}
        </section>

        {/* Filter and Action Header */}
        <section className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          {/* Custom Filter segment (Notion style) */}
          <div className="flex gap-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setFilterType(opt.value)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all shrink-0 ${
                  filterType === opt.value
                    ? 'bg-foreground text-background border-foreground shadow-sm scale-[1.02]'
                    : 'bg-black/[0.01] dark:bg-white/[0.01] border-black/5 dark:border-white/5 text-muted-foreground hover:bg-black/[0.03] dark:hover:bg-white/[0.03]'
                }`}
              >
                <span>{opt.icon}</span>
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          {/* Search and Add actions */}
          <div className="flex gap-2.5">
            {/* Search Input bar */}
            <div className="relative flex-1 sm:w-60">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search schedule..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 rounded-lg bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent transition-all text-xs"
              />
            </div>

            {/* Quick Add trigger */}
            <button
              onClick={() => setIsAddingCommitment(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent text-accent-foreground text-xs font-semibold hover:opacity-90 active:scale-95 transition-all shadow-sm shadow-accent/25 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Commitment</span>
            </button>
          </div>
        </section>

        {/* Dashboard Main Workspace Area */}
        <main className="flex-1">
          {children}
        </main>
      </div>

      {/* Floating Global Overlays */}
      <CommitmentCreator />
      <AICopilotDrawer isOpen={copilotOpen} onClose={() => setCopilotOpen(false)} />
      <ProfilePanel isOpen={profileOpen} onClose={() => setProfileOpen(false)} />
      <ReminderDrawer isOpen={reminderOpen} onClose={() => setReminderOpen(false)} />
      <VoiceAssistant />
    </div>
  );
}

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <IntelligentReminderProvider>
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </IntelligentReminderProvider>
  );
}

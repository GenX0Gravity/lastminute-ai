'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, User, Shield, MessageSquare, Send, Compass, 
  Sparkles, RefreshCw, CheckCircle2, UserCheck, ShieldAlert, 
  Zap, Calendar, HelpCircle, Activity 
} from 'lucide-react';
import { useTasks, useUpdateTask } from '../../../application/hooks/use-tasks-query';
import { useCommitments } from '../../../application/hooks/use-commitments-query';
import { useAuthStore } from '../../../application/stores/use-auth-store';
import { GlassCard } from '../glass/glass-card';

interface Comment {
  id: string;
  author: string;
  avatar: string;
  text: string;
  time: string;
}

interface TeamMember {
  name: string;
  role: 'Owner' | 'Editor' | 'Viewer';
  avatar: string;
  workloadPercent: number;
}

interface RebalanceRecommendation {
  taskId: string;
  taskTitle: string;
  fromMember: string;
  toMember: string;
  reason: string;
}

export function TeamSpace() {
  const { user } = useAuthStore();
  const { data: tasks = [], refetch: refetchTasks } = useTasks(user?.uid);
  const { data: commitments = [] } = useCommitments(user?.uid);

  const updateTaskMutation = useUpdateTask();

  // Team configurations
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([
    { name: 'Alice', role: 'Owner', avatar: '👩‍💻', workloadPercent: 115 },
    { name: 'Bob', role: 'Editor', avatar: '👨‍💻', workloadPercent: 40 },
    { name: 'Charlie', role: 'Viewer', avatar: '👨‍🎨', workloadPercent: 30 },
  ]);

  const [comments, setComments] = useState<Comment[]>([
    { id: 'c-1', author: 'Bob', avatar: '👨‍💻', text: '@Charlie check the database Postgres connection limits.', time: '10m ago' },
    { id: 'c-2', author: 'Charlie', avatar: '👨‍🎨', text: 'Sure, I will run a diagnostic script in the morning.', time: '5m ago' },
  ]);

  const [activityTimeline, setActivityTimeline] = useState<string[]>([
    'Alice completed "Setup Firebase Auth schema" 2 hours ago.',
    'Bob commented on "Systems Checklist" 10 minutes ago.',
    'Charlie updated milestone "Database Migrations" status to in-progress.',
  ]);

  // Balancer states
  const [recommendations, setRecommendations] = useState<RebalanceRecommendation[]>([]);
  const [balancing, setBalancing] = useState(false);
  
  // Inputs
  const [newComment, setNewComment] = useState('');
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Run AI workload balancer
  const runWorkloadBalancer = async () => {
    setBalancing(true);
    try {
      const response = await fetch('/api/ai/balance-workload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tasks, teamMembers }),
      });

      if (response.ok) {
        const data = await response.json();
        setRecommendations(data.recommendations);
        if (data.recommendations.length > 0) {
          setInfoMsg('AI Balancer: Workload overload detected! Optimization suggested.');
        } else {
          setInfoMsg('AI Balancer: Workload is already fully optimized.');
        }
        setTimeout(() => setInfoMsg(null), 4000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setBalancing(false);
    }
  };

  // Trigger balancer on load once tasks are ready
  useEffect(() => {
    if (tasks.length > 0 && recommendations.length === 0) {
      runWorkloadBalancer();
    }
  }, [tasks]);

  // Post comment and trigger simulated @mention reply
  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    const userComment: Comment = {
      id: `comment-${Date.now()}`,
      author: user?.displayName || 'User',
      avatar: '👤',
      text: newComment,
      time: 'Just now',
    };

    setComments((prev) => [...prev, userComment]);
    setNewComment('');

    // Add activity log
    setActivityTimeline((prev) => [`You posted a comment: "${newComment}"`, ...prev]);

    // Simulated @mention responses
    const txt = newComment.toLowerCase();
    if (txt.includes('@alice')) {
      setTimeout(() => {
        setComments((prev) => [
          ...prev,
          { id: `rec-${Date.now()}`, author: 'Alice', avatar: '👩‍💻', text: 'Thanks for tagging me! I am reviewing the timeline changes now.', time: 'Just now' },
        ]);
        setActivityTimeline((prev) => ['Alice replied to your comment.', ...prev]);
      }, 1200);
    } else if (txt.includes('@bob')) {
      setTimeout(() => {
        setComments((prev) => [
          ...prev,
          { id: `rec-${Date.now()}`, author: 'Bob', avatar: '👨‍💻', text: 'Got it! I will push the database migration script shortly.', time: 'Just now' },
        ]);
        setActivityTimeline((prev) => ['Bob replied to your comment.', ...prev]);
      }, 1200);
    } else if (txt.includes('@ai')) {
      setTimeout(() => {
        setComments((prev) => [
          ...prev,
          { id: `rec-${Date.now()}`, author: 'AI Companion', avatar: '🤖', text: 'Analyzing context: I recommend scheduling a 15-minute sync with Bob to resolve Postgres limits before Friday.', time: 'Just now' },
        ]);
        setActivityTimeline((prev) => ['AI Companion generated an automated advice comment.', ...prev]);
      }, 1500);
    }
  };

  // Rebalance task assignee in DB
  const handleApplyRebalance = async (rec: RebalanceRecommendation) => {
    if (!user) return;
    try {
      const match = tasks.find((t) => t.id === rec.taskId);
      if (match) {
        await updateTaskMutation.mutateAsync({
          userId: user.uid,
          taskId: match.id,
          updates: {
            notes: `${match.notes || ''}\n[AI Workload Rebalance] Reassigned from ${rec.fromMember} to ${rec.toMember} to optimize team load.`,
          },
        });

        // Mock UI workload percent adjustments
        setTeamMembers((prev) =>
          prev.map((m) => {
            if (m.name === rec.fromMember) return { ...m, workloadPercent: Math.max(20, m.workloadPercent - 30) };
            if (m.name === rec.toMember) return { ...m, workloadPercent: m.workloadPercent + 25 };
            return m;
          })
        );

        setRecommendations((prev) => prev.filter((r) => r.taskId !== rec.taskId));
        setInfoMsg(`Reassigned: "${rec.taskTitle}" moved to ${rec.toMember}.`);
        setActivityTimeline((prev) => [`AI Workload Rebalanced: "${rec.taskTitle}" reassigned to ${rec.toMember}.`, ...prev]);
        setTimeout(() => setInfoMsg(null), 3000);
        refetchTasks();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
      
      {/* Column 1: Team Members & Role permissions */}
      <div className="space-y-6">
        
        {/* Members list Card */}
        <GlassCard className="p-6 space-y-4">
          <div className="border-b border-black/5 dark:border-white/5 pb-2">
            <h4 className="text-xs font-bold text-foreground">Team Member Roles</h4>
            <p className="text-[8px] text-muted-foreground uppercase mt-0.5">Permissions & Capacity status</p>
          </div>

          <div className="space-y-3">
            {teamMembers.map((member) => (
              <div
                key={member.name}
                className="p-3 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.01] dark:bg-white/[0.01] flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl p-1 bg-black/5 dark:bg-white/5 rounded-lg">{member.avatar}</span>
                  <div>
                    <span className="text-xs font-bold text-foreground">{member.name}</span>
                    <span className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest block mt-0.5">
                      🛡️ {member.role}
                    </span>
                  </div>
                </div>

                {/* Workload percent dial */}
                <div className="text-right">
                  <span className={`text-[10px] font-bold ${
                    member.workloadPercent >= 100 
                      ? 'text-rose-500' 
                      : member.workloadPercent >= 60 
                      ? 'text-amber-500' 
                      : 'text-emerald-500'
                  }`}>
                    {member.workloadPercent}% Load
                  </span>
                  <div className="h-1.5 w-16 bg-black/5 dark:bg-white/5 rounded-full overflow-hidden mt-1">
                    <div
                      className={`h-full ${
                        member.workloadPercent >= 100 
                          ? 'bg-rose-500' 
                          : member.workloadPercent >= 60 
                          ? 'bg-amber-500' 
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, member.workloadPercent)}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* Activity Timeline */}
        <GlassCard className="p-6 space-y-4">
          <div className="border-b border-black/5 dark:border-white/5 pb-2 flex items-center gap-1">
            <Activity className="w-4 h-4 text-accent" />
            <h4 className="text-xs font-bold text-foreground">Live Activity Feed</h4>
          </div>

          <div className="relative border-l border-black/5 dark:border-white/5 pl-4 ml-2 space-y-4 text-[10px] text-muted-foreground">
            {activityTimeline.map((log, idx) => (
              <div key={idx} className="relative">
                <div className="absolute -left-[21px] top-1.5 w-2 h-2 rounded-full bg-accent" />
                <p className="leading-relaxed">{log}</p>
              </div>
            ))}
          </div>
        </GlassCard>

      </div>

      {/* Column 2 & 3: AI Workload Balancer & Comments thread */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Info alerts */}
        <AnimatePresence>
          {infoMsg && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="p-3.5 rounded-xl bg-accent/15 border border-accent/20 text-foreground text-xs font-semibold"
            >
              {infoMsg}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Workload Balancer recommendations card */}
        <GlassCard className="p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-black/5 dark:border-white/5 pb-3">
            <div>
              <h4 className="text-xs font-bold text-foreground flex items-center gap-1">
                <Sparkles className="w-4 h-4 text-accent animate-pulse-slow" />
                <span>AI Team Workload Balancer</span>
              </h4>
              <p className="text-[8px] text-muted-foreground uppercase tracking-wider">Redistribute tasks to prevent teammate burnouts</p>
            </div>

            <button
              onClick={runWorkloadBalancer}
              disabled={balancing}
              className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground hover:text-foreground"
            >
              <RefreshCw className={`w-4 h-4 ${balancing ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* Recommendations cards */}
          {balancing ? (
            <div className="h-32 flex flex-col items-center justify-center text-center">
              <RefreshCw className="w-6 h-6 text-accent animate-spin" />
              <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-widest mt-2">Computing member loads...</span>
            </div>
          ) : recommendations.length === 0 ? (
            <p className="text-[10px] text-muted-foreground italic leading-relaxed py-2">
              All team capacities are balanced. No overload conflicts found.
            </p>
          ) : (
            <div className="space-y-3">
              {recommendations.map((rec, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-accent/5 border border-accent/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                >
                  <div className="space-y-1 text-left">
                    <span className="text-[11px] font-bold text-foreground block">{rec.taskTitle}</span>
                    <p className="text-[10px] text-muted-foreground leading-relaxed">{rec.reason}</p>
                    <div className="flex items-center gap-2 text-[9px] font-bold text-muted-foreground uppercase tracking-wider pt-0.5">
                      <span>👤 {rec.fromMember}</span>
                      <span className="text-accent">→</span>
                      <span>👤 {rec.toMember}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleApplyRebalance(rec)}
                    className="px-3 py-1.5 rounded-lg bg-accent text-accent-foreground text-[10px] font-bold uppercase hover:opacity-90 active:scale-95 transition-all shrink-0"
                  >
                    Apply Rebalance
                  </button>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        {/* Comment log thread panel */}
        <GlassCard className="p-6 space-y-4">
          <div className="border-b border-black/5 dark:border-white/5 pb-2">
            <h4 className="text-xs font-bold text-foreground">Project Discussion Chat</h4>
            <p className="text-[8px] text-muted-foreground uppercase mt-0.5">Type @Alice, @Bob, or @AI to simulate team tagging replies</p>
          </div>

          {/* Comment list */}
          <div className="space-y-4 max-h-56 overflow-y-auto pr-1">
            {comments.map((c) => (
              <div key={c.id} className="flex gap-3 text-left">
                <span className="text-2xl p-1 bg-black/5 dark:bg-white/5 rounded-lg h-10 w-10 flex items-center justify-center shrink-0">
                  {c.avatar}
                </span>
                <div className="space-y-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[10px] font-extrabold text-foreground">{c.author}</span>
                    <span className="text-[8px] text-muted-foreground">{c.time}</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line bg-black/5 dark:bg-white/5 p-2.5 rounded-2xl border border-black/5 dark:border-white/5">
                    {c.text}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Input text form */}
          <form onSubmit={handlePostComment} className="flex gap-2 pt-2 border-t border-black/5 dark:border-white/5">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Post a comment... tag @Alice, @Bob or @AI"
              className="flex-1 bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-xl px-3.5 py-2 text-xs text-foreground focus:outline-none"
            />
            <button
              type="submit"
              className="p-2 rounded-xl bg-accent text-accent-foreground hover:opacity-90 active:scale-95 transition-all flex items-center justify-center"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </GlassCard>

      </div>

    </div>
  );
}

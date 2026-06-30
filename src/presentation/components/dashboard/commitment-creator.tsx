'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, Plus, Sparkles, Check, AlertCircle } from 'lucide-react';
import { CommitmentType, CommitmentPriority } from '@/core/entities/commitment';
import { useCreateCommitment } from '@/application/hooks/use-commitments-query';
import { useAuthStore } from '@/application/stores/use-auth-store';
import { useCommitmentStore } from '@/application/stores/use-commitment-store';

const TYPES: { value: CommitmentType; label: string; icon: string; color: string }[] = [
  { value: 'exam', label: 'Exam', icon: '📝', color: 'text-amber-500 bg-amber-500/10 border-amber-500/20' },
  { value: 'assignment', label: 'Assignment', icon: '💻', color: 'text-blue-500 bg-blue-500/10 border-blue-500/20' },
  { value: 'bill_payment', label: 'Bill Payment', icon: '💵', color: 'text-green-500 bg-green-500/10 border-green-500/20' },
  { value: 'meeting', label: 'Meeting', icon: '🤝', color: 'text-purple-500 bg-purple-500/10 border-purple-500/20' },
  { value: 'interview', label: 'Interview', icon: '👔', color: 'text-rose-500 bg-rose-500/10 border-rose-500/20' },
  { value: 'other', label: 'Other Commitment', icon: '🔔', color: 'text-slate-500 bg-slate-500/10 border-slate-500/20' },
];

const PRIORITIES: { value: CommitmentPriority; label: string; color: string }[] = [
  { value: 'low', label: 'Low Priority', color: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200' },
  { value: 'medium', label: 'Medium Priority', color: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300' },
  { value: 'high', label: 'High Priority', color: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' },
];

export function CommitmentCreator() {
  const { user } = useAuthStore();
  const { isAddingCommitment, setIsAddingCommitment } = useCommitmentStore();
  const createMutation = useCreateCommitment();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<CommitmentType>('assignment');
  const [priority, setPriority] = useState<CommitmentPriority>('medium');
  
  // Set default deadline to tomorrow 6 PM
  const getDefaultDeadline = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(18, 0, 0, 0);
    
    // Format to YYYY-MM-DDThh:mm
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${tomorrow.getFullYear()}-${pad(tomorrow.getMonth() + 1)}-${pad(tomorrow.getDate())}T${pad(tomorrow.getHours())}:${pad(tomorrow.getMinutes())}`;
  };

  const [deadline, setDeadline] = useState(getDefaultDeadline());
  const [syncToGoogle, setSyncToGoogle] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim()) return;

    try {
      await createMutation.mutateAsync({
        userId: user.uid,
        commitment: {
          title,
          description,
          type,
          deadline: new Date(deadline).toISOString(),
          priority,
          status: 'pending',
        },
        syncToGoogle,
      });

      // Reset Form
      setTitle('');
      setDescription('');
      setType('assignment');
      setPriority('medium');
      setDeadline(getDefaultDeadline());
      setSyncToGoogle(false);
      setIsAddingCommitment(false);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <AnimatePresence>
      {isAddingCommitment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="w-full max-w-xl glass-panel overflow-hidden rounded-2xl shadow-2xl border border-black/10 dark:border-white/10"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-black/5 dark:border-white/5 bg-black/[0.01] dark:bg-white/[0.01]">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-500 animate-pulse-slow" />
                <h2 className="text-lg font-semibold tracking-tight">Plan New Commitment</h2>
              </div>
              <button
                onClick={() => setIsAddingCommitment(false)}
                className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div className="space-y-1">
                <label className="text-xs font-semibold tracking-wider uppercase text-muted-foreground">What is coming up?</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Organic Chemistry Exam, Rent Payment"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent transition-all text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold tracking-wider uppercase text-muted-foreground">Additional Details (Optional)</label>
                <textarea
                  placeholder="Notes, materials needed, or specific criteria..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="w-full px-4 py-2.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent transition-all text-sm resize-none"
                />
              </div>

              {/* Type Grid */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold tracking-wider uppercase text-muted-foreground">Category</label>
                <div className="grid grid-cols-3 gap-2">
                  {TYPES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setType(t.value)}
                      className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-medium gap-1 transition-all ${
                        type === t.value
                          ? 'border-accent bg-accent/5 text-accent shadow-[0_0_10px_rgba(99,102,241,0.15)]'
                          : 'border-black/5 bg-black/[0.01] dark:border-white/5 dark:bg-white/[0.01] text-muted-foreground hover:bg-black/[0.03] dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <span className="text-lg">{t.icon}</span>
                      <span>{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Date and Priority Row */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold tracking-wider uppercase text-muted-foreground">Deadline Date & Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent transition-all text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold tracking-wider uppercase text-muted-foreground">Priority Level</label>
                  <div className="flex gap-1.5 h-[42px] items-center">
                    {PRIORITIES.map((p) => (
                      <button
                        key={p.value}
                        type="button"
                        onClick={() => setPriority(p.value)}
                        className={`flex-1 h-full rounded-xl text-xs font-semibold transition-all border ${
                          priority === p.value
                            ? 'border-foreground/20 bg-foreground/10 text-foreground scale-[1.02] shadow-sm'
                            : 'border-black/5 dark:border-white/5 bg-black/[0.02] dark:bg-white/[0.02] text-muted-foreground opacity-60 hover:opacity-100'
                        }`}
                      >
                        {p.label.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Google Account Integration Options */}
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/5 dark:border-white/5">
                <div className="flex gap-2.5 items-start">
                  <Calendar className="w-5 h-5 text-indigo-500 mt-0.5" />
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold">Integrate Google Calendar & Tasks</span>
                    <span className="text-[10px] text-muted-foreground">Add to schedules and tasks auto-synced.</span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncToGoogle}
                    onChange={(e) => setSyncToGoogle(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-black/15 peer-focus:outline-none rounded-full peer dark:bg-white/15 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-accent"></div>
                </label>
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingCommitment(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-black/10 dark:border-white/10 text-sm font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-accent text-accent-foreground text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition-all shadow-[0_4px_14px_rgba(99,102,241,0.25)] disabled:opacity-50"
                >
                  {createMutation.isPending ? (
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Generate Proactive Plan</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

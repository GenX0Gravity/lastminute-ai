'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Terminal, BookOpen, AlertCircle, ArrowRight, CornerDownLeft } from 'lucide-react';
import { CommitmentType, CommitmentPriority } from '../../../core/entities/commitment';
import { useCreateCommitment } from '../../../application/hooks/use-commitments-query';
import { useAuthStore } from '../../../application/stores/use-auth-store';

const COMMANDS: { cmd: string; type: CommitmentType; label: string; icon: string; example: string }[] = [
  { cmd: '/exam', type: 'exam', label: 'Add Exam', icon: '📝', example: 'History Finals tomorrow at 10am' },
  { cmd: '/assignment', type: 'assignment', label: 'Add Assignment', icon: '💻', example: 'Algorithm Project due next Monday' },
  { cmd: '/bill', type: 'bill_payment', label: 'Add Bill Payment', icon: '💵', example: 'Rent payment due Friday at 5pm' },
  { cmd: '/meeting', type: 'meeting', label: 'Add Meeting', icon: '🤝', example: 'Project Sync with Sarah tomorrow at 2pm' },
  { cmd: '/interview', type: 'interview', label: 'Add Interview', icon: '👔', example: 'System Design Round with Google on Friday' },
  { cmd: '/other', type: 'other', label: 'Add General Task', icon: '🔔', example: 'Pick up dry cleaning tomorrow' },
];

export function QuickAddBar() {
  const { user } = useAuthStore();
  const createMutation = useCreateCommitment();
  const [input, setInput] = useState('');
  const [focused, setFocused] = useState(false);
  const [success, setSuccess] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  // Close suggestions on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setFocused(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Simple Natural Language Date Parser
  const parseNLPDate = (text: string): string => {
    const now = new Date();
    const cleanText = text.toLowerCase();

    // Default to tomorrow 6 PM
    let targetDate = new Date();
    targetDate.setDate(now.getDate() + 1);
    targetDate.setHours(18, 0, 0, 0);

    if (cleanText.includes('today')) {
      targetDate = new Date();
      targetDate.setHours(18, 0, 0, 0);
    } else if (cleanText.includes('tomorrow')) {
      targetDate = new Date();
      targetDate.setDate(now.getDate() + 1);
      targetDate.setHours(18, 0, 0, 0);
    } else if (cleanText.includes('friday')) {
      const daysUntilFriday = (5 - now.getDay() + 7) % 7 || 7;
      targetDate = new Date();
      targetDate.setDate(now.getDate() + daysUntilFriday);
      targetDate.setHours(17, 0, 0, 0);
    } else if (cleanText.includes('next monday')) {
      const daysUntilMonday = (1 - now.getDay() + 7) % 7 || 7;
      targetDate = new Date();
      targetDate.setDate(now.getDate() + daysUntilMonday);
      targetDate.setHours(9, 0, 0, 0);
    } else if (cleanText.includes('next week')) {
      targetDate = new Date();
      targetDate.setDate(now.getDate() + 7);
      targetDate.setHours(12, 0, 0, 0);
    }

    // Parse hour if specified, e.g., "10am" or "2pm"
    const hourMatch = cleanText.match(/(\d+)\s*(am|pm)/);
    if (hourMatch) {
      let h = parseInt(hourMatch[1]);
      const ampm = hourMatch[2];
      if (ampm === 'pm' && h < 12) h += 12;
      if (ampm === 'am' && h === 12) h = 0;
      targetDate.setHours(h, 0, 0, 0);
    }

    return targetDate.toISOString();
  };

  const handleCommandClick = (cmd: string) => {
    setInput(`${cmd} `);
    setFocused(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !input.trim()) return;

    let type: CommitmentType = 'other';
    let textToParse = input.trim();
    let priority: CommitmentPriority = 'medium';

    // 1. Extract command
    const words = textToParse.split(' ');
    const firstWord = words[0];

    const matchedCmd = COMMANDS.find((c) => c.cmd === firstWord);
    if (matchedCmd) {
      type = matchedCmd.type;
      textToParse = words.slice(1).join(' ');
    }

    // 2. Extract priority flags
    if (textToParse.includes('!high')) {
      priority = 'high';
      textToParse = textToParse.replace('!high', '').trim();
    } else if (textToParse.includes('!low')) {
      priority = 'low';
      textToParse = textToParse.replace('!low', '').trim();
    }

    // 3. Extract title and date
    let title = textToParse;
    let deadline = parseNLPDate(textToParse);

    // Clean up title separators
    const separators = [' due ', ' at ', ' on ', ' tomorrow', ' today', ' next monday', ' next week', ' Friday'];
    for (const sep of separators) {
      const idx = title.toLowerCase().indexOf(sep.toLowerCase());
      if (idx !== -1) {
        title = title.substring(0, idx).trim();
        break;
      }
    }

    if (!title) {
      title = `Quick ${type} commitment`;
    }

    try {
      await createMutation.mutateAsync({
        userId: user.uid,
        commitment: {
          title,
          description: `Quick added via Command Bar. Full text: "${input}"`,
          type,
          deadline,
          priority,
          status: 'pending',
        },
        syncToGoogle: false, // Default offline speed for quick additions
      });

      setInput('');
      setFocused(false);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2500);
    } catch (err) {
      console.error(err);
    }
  };

  const filteredCommands = input.startsWith('/')
    ? COMMANDS.filter((c) => c.cmd.startsWith(input.split(' ')[0]))
    : COMMANDS;

  return (
    <div ref={containerRef} className="relative w-full z-20">
      
      {/* Input container */}
      <form onSubmit={handleSubmit} className="relative w-full">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-muted-foreground">
          <Terminal className="w-4 h-4 text-accent" />
        </div>
        
        <input
          type="text"
          value={input}
          onFocus={() => setFocused(true)}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Use slash commands to quick-add, e.g. /exam History Finals tomorrow at 10am"
          className="w-full pl-10 pr-16 py-3 rounded-2xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent transition-all text-xs shadow-xs text-foreground"
        />

        <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
          {success && (
            <motion.span
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="text-[9px] font-bold text-emerald-500 uppercase tracking-widest"
            >
              Saved!
            </motion.span>
          )}
          <kbd className="hidden sm:flex h-5 select-none items-center gap-0.5 rounded border border-black/10 dark:border-white/10 px-1.5 font-mono text-[9px] font-medium text-muted-foreground bg-black/5 dark:bg-white/5">
            <CornerDownLeft className="w-2.5 h-2.5" />
            <span>Enter</span>
          </kbd>
        </div>
      </form>

      {/* Floating Suggestions dropdown */}
      <AnimatePresence>
        {focused && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="absolute left-0 right-0 mt-2 glass-panel border border-black/10 dark:border-white/10 shadow-xl rounded-2xl overflow-hidden text-left"
          >
            <div className="p-3 border-b border-black/5 dark:border-white/5 bg-black/[0.01] dark:bg-white/[0.01] flex items-center justify-between">
              <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-widest">Command Assistant</span>
              <span className="text-[9px] text-muted-foreground">Type <code className="px-1 rounded bg-black/5 dark:bg-white/5 font-mono">!high</code> to mark priority</span>
            </div>
            
            <div className="max-h-52 overflow-y-auto p-1.5 space-y-0.5">
              {filteredCommands.map((c) => (
                <div
                  key={c.cmd}
                  onClick={() => handleCommandClick(c.cmd)}
                  className="flex items-center justify-between p-2.5 rounded-xl cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 group transition-all"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-base">{c.icon}</span>
                    <div className="flex flex-col">
                      <span className="text-xs font-semibold text-foreground">{c.label}</span>
                      <span className="text-[10px] text-muted-foreground">Example: <code className="text-[9px] font-mono opacity-80 group-hover:opacity-100">{c.cmd} {c.example}</code></span>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-accent transition-opacity" />
                </div>
              ))}
              
              {filteredCommands.length === 0 && (
                <div className="p-4 text-center text-xs text-muted-foreground">
                  No matching command found. Use regular text to add general task.
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

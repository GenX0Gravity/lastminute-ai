'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Sparkles, Bot, User, BrainCircuit, ArrowRight } from 'lucide-react';
import { useAuthStore } from '@/application/stores/use-auth-store';
import { useCommitments } from '@/application/hooks/use-commitments-query';
import { GlassCard } from '@/presentation/components/glass/glass-card';

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: Date;
}

interface AICopilotDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AICopilotDrawer({ isOpen, onClose }: AICopilotDrawerProps) {
  const { user } = useAuthStore();
  const { data: commitments = [] } = useCommitments(user?.uid);
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  
  const messageEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initial welcome message from AI
    if (messages.length === 0) {
      setMessages([
        {
          id: 'welcome',
          sender: 'ai',
          text: `Hi ${user?.displayName || 'there'}! I am your LastMinute AI Copilot. 

I've indexed your deadlines and active action plans. Ask me what to focus on, or how to optimize your study slots!`,
          timestamp: new Date(),
        },
      ]);
    }
  }, [user, messages.length]);

  useEffect(() => {
    // Auto-scroll to bottom of messages
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || isTyping) return;

    const userMsg: Message = {
      id: `msg-${Math.random().toString(36).substr(2, 9)}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    // Call Next.js API endpoint or fallback to simulated analysis
    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: textToSend,
          commitments,
        }),
      });

      if (!response.ok) {
        throw new Error();
      }

      const data = await response.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Math.random().toString(36).substr(2, 9)}`,
          sender: 'ai',
          text: data.reply,
          timestamp: new Date(),
        },
      ]);
    } catch {
      // Offline/missing API key fallback logic
      setTimeout(() => {
        let reply = '';
        const lowercaseText = textToSend.toLowerCase();

        if (lowercaseText.includes('focus') || lowercaseText.includes('today') || lowercaseText.includes('scan')) {
          const pendingCommitments = commitments.filter((c) => c.status !== 'completed');
          
          if (pendingCommitments.length === 0) {
            reply = "You don't have any pending commitments! It's a great time to relax or add a new long-term milestone.";
          } else {
            const nextOne = pendingCommitments[0];
            const steps = nextOne.actionPlan?.steps || [];
            const activeStep = steps.find((s) => s.status !== 'completed');

            reply = `Scanning your commitments... 
I recommend focusing on **${nextOne.title}** (due ${new Date(nextOne.deadline).toLocaleDateString()}). 

${
  activeStep 
    ? `Your next immediate action item is:\n👉 **${activeStep.title}**\nDescription: *${activeStep.description}*`
    : "You haven't generated an AI plan for this commitment yet. Click the 'Create AI Action Plan' button on the dashboard to break it down!"
}`;
          }
        } else if (lowercaseText.includes('motivation') || lowercaseText.includes('cram')) {
          reply = `Here is your motivation boost: 

*“The secret of getting ahead is getting started. The secret of getting started is breaking your complex overwhelming tasks into small manageable tasks, and starting on the first one.”* — Mark Twain

You have already broken down your deadlines into proactive checkpoints. Just do one step today. That's all it takes to build momentum. You've got this!`;
        } else {
          reply = "I've analyzed your schedule! To get a customized update, try asking me:\n\n1. *\"What should I focus on today?\"*\n2. *\"Scan my deadlines\"*\n3. *\"Give me a motivation boost\"*";
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `msg-${Math.random().toString(36).substr(2, 9)}`,
            sender: 'ai',
            text: reply,
            timestamp: new Date(),
          },
        ]);
      }, 1000);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/25 backdrop-blur-xs"
          />

          {/* Drawer side panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 220 }}
            className="fixed top-0 right-0 z-50 h-full w-full max-w-md glass-panel border-l border-black/10 dark:border-white/10 shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-black/5 dark:border-white/5 bg-black/[0.01] dark:bg-white/[0.01]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
                  <BrainCircuit className="w-4 h-4 animate-pulse-slow" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm leading-none text-foreground">LastMinute Copilot</h3>
                  <span className="text-[9px] font-medium text-emerald-500">Gemini 2.5 Active</span>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Chat message history list */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex gap-3 text-xs leading-relaxed max-w-[85%] ${
                    m.sender === 'user' ? 'ml-auto flex-row-reverse' : ''
                  }`}
                >
                  <div className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center border ${
                    m.sender === 'user'
                      ? 'bg-accent/10 text-accent border-accent/20'
                      : 'bg-black/5 dark:bg-white/5 border-black/5 dark:border-white/5'
                  }`}>
                    {m.sender === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                  </div>

                  <div className={`p-3.5 rounded-2xl whitespace-pre-wrap ${
                    m.sender === 'user'
                      ? 'bg-accent text-accent-foreground rounded-tr-none'
                      : 'bg-black/[0.02] dark:bg-white/[0.02] border border-black/5 dark:border-white/5 rounded-tl-none text-foreground'
                  }`}>
                    {m.text}
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className="flex gap-3 text-xs max-w-[85%]">
                  <div className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center border bg-black/5 dark:bg-white/5 border-black/5 dark:border-white/5">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                  <div className="p-3.5 rounded-2xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/5 dark:border-white/5 rounded-tl-none flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}
              <div ref={messageEndRef} />
            </div>

            {/* Quick Actions Panel */}
            <div className="px-6 py-2 border-t border-black/5 dark:border-white/5 bg-black/[0.01] dark:bg-white/[0.01]">
              <div className="flex flex-wrap gap-1.5 py-1 justify-end">
                {[
                  { text: 'Suggest focus area today', q: 'What should I focus on today?' },
                  { text: 'Scan deadlines', q: 'Scan my deadlines' },
                  { text: 'Motivation boost', q: 'Give me a motivation boost' },
                ].map((act, index) => (
                  <button
                    key={index}
                    onClick={() => handleSend(act.q)}
                    className="text-[10px] px-2.5 py-1 rounded-full border border-black/10 dark:border-white/10 hover:border-accent hover:bg-accent/5 transition-all text-muted-foreground hover:text-accent font-medium"
                  >
                    {act.text}
                  </button>
                ))}
              </div>
            </div>

            {/* Message input footer */}
            <div className="p-6 border-t border-black/5 dark:border-white/5 bg-black/[0.02] dark:bg-white/[0.02]">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend(input);
                }}
                className="flex items-center gap-2.5"
              >
                <input
                  type="text"
                  placeholder="Ask your copilot..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-background border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent transition-all text-xs"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isTyping}
                  className="p-2.5 rounded-xl bg-accent text-accent-foreground hover:opacity-90 disabled:opacity-50 active:scale-95 transition-all"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

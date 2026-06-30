'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Mic, MicOff, X, RefreshCw, Volume2, Sparkles, 
  CheckCircle, ShieldAlert, ArrowRight, Play, Square
} from 'lucide-react';
import { useCreateTask, useUpdateTask, useDeleteTask, useTasks } from '../../../application/hooks/use-tasks-query';
import { useAuthStore } from '../../../application/stores/use-auth-store';

export function VoiceAssistant() {
  const { user } = useAuthStore();
  const { data: tasks = [] } = useTasks(user?.uid);
  
  const createMutation = useCreateTask();
  const updateMutation = useUpdateTask();
  const deleteMutation = useDeleteTask();

  // Voice Assistant UI states
  const [isOpen, setIsOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [coachResponse, setCoachResponse] = useState('');
  const [loading, setLoading] = useState(false);

  const recognitionRef = useRef<any>(null);

  // Initialize Speech Recognition
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const rec = new SpeechRecognition();
        rec.continuous = false;
        rec.interimResults = false;
        rec.lang = 'en-US';

        rec.onstart = () => {
          setIsListening(true);
          setTranscript('Listening...');
          setCoachResponse('');
        };

        rec.onresult = (event: any) => {
          const resultText = event.results[0][0].transcript;
          setTranscript(resultText);
          processVoiceCommand(resultText);
        };

        rec.onerror = (event: any) => {
          console.error('Speech recognition error:', event.error);
          setIsListening(false);
          setTranscript(`Error listening: ${event.error}. Click Mic to retry.`);
        };

        rec.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = rec;
      }
    }
  }, [tasks]);

  const startListening = () => {
    if (recognitionRef.current) {
      // Cancel speech synthesis if reading
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.error(e);
      }
    } else {
      setTranscript('Speech recognition is not supported in this browser. Try Chrome/Edge.');
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  const processVoiceCommand = async (queryText: string) => {
    if (!user) return;
    setLoading(true);

    try {
      const response = await fetch('/api/ai/voice-assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ speechQuery: queryText, tasks }),
      });

      if (!response.ok) throw new Error('Voice command parsing failed');

      const data = await response.json();
      setCoachResponse(data.response);

      // Execute Action client-side if parsed
      if (data.action && data.action.type !== 'NONE') {
        await executeVoiceAction(data.action.type, data.action.payload);
      }

      // Speak response aloud
      speakResponse(data.response);
    } catch (e) {
      console.error(e);
      setCoachResponse('Sorry, I could not complete that request.');
    } finally {
      setLoading(false);
    }
  };

  const executeVoiceAction = async (type: string, payload: any) => {
    if (!user) return;

    try {
      if (type === 'ADD_TASK') {
        await createMutation.mutateAsync({
          userId: user.uid,
          task: {
            title: payload.title,
            description: '',
            deadline: payload.deadline || new Date().toISOString(),
            priority: payload.priority || 'medium',
            status: 'todo',
            estimatedDuration: 1,
            actualDuration: 0,
            category: 'General',
            tags: [],
            energyLevel: 'medium',
            difficulty: 'medium',
            dependencies: [],
            recurring: 'none',
            attachments: [],
            notes: '',
            checklist: [],
            subtasks: [],
            completionPercent: 0,
          },
        });
      } else if (type === 'DELETE_TASK') {
        // Find matching task by title (case insensitive)
        const match = tasks.find(
          (t) => t.title.toLowerCase().includes(payload.taskTitle.toLowerCase())
        );
        if (match) {
          await deleteMutation.mutateAsync({
            userId: user.uid,
            taskId: match.id,
          });
        }
      } else if (type === 'UPDATE_TASK') {
        const match = tasks.find(
          (t) => t.title.toLowerCase().includes(payload.taskTitle.toLowerCase())
        );
        if (match) {
          await updateMutation.mutateAsync({
            userId: user.uid,
            taskId: match.id,
            updates: payload.updates,
          });
        }
      }
    } catch (e) {
      console.error('Failed to execute client voice action:', e);
    }
  };

  const speakResponse = (text: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  // Close and cancel voice
  const handleClose = () => {
    setIsOpen(false);
    stopListening();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  };

  return (
    <>
      {/* Floating Trigger Mic Button */}
      <button
        onClick={() => {
          setIsOpen(true);
          setTimeout(() => startListening(), 300);
        }}
        className="fixed bottom-6 right-6 z-40 p-4 rounded-full bg-accent text-accent-foreground hover:scale-105 active:scale-95 transition-all shadow-lg shadow-accent/25 flex items-center justify-center animate-bounce-slow"
        title="Activate Voice Assistant"
      >
        <Mic className="w-5 h-5 animate-pulse-slow" />
      </button>

      {/* Voice Assistant Glass Overlay */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleClose}
              className="absolute inset-0 bg-black/40 backdrop-blur-md"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative z-10 w-full max-w-sm bg-background/95 border border-black/10 dark:border-white/10 rounded-3xl p-6 shadow-2xl flex flex-col items-center justify-center text-center space-y-6"
            >
              
              {/* Close Button */}
              <button
                onClick={handleClose}
                className="absolute top-4 right-4 p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground hover:text-foreground"
              >
                <X className="w-4.5 h-4.5" />
              </button>

              <div className="flex items-center gap-1 text-accent">
                <Sparkles className="w-4 h-4 animate-pulse-slow" />
                <span className="text-[10px] font-bold uppercase tracking-wider">AI Vocal Companion</span>
              </div>

              {/* Pulsing visualizer circles */}
              <div className="relative w-32 h-32 flex items-center justify-center">
                
                {/* Visualizer rings */}
                {isListening && (
                  <>
                    <motion.div
                      animate={{ scale: [1, 1.8, 1], opacity: [0.15, 0, 0.15] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute inset-0 rounded-full border border-accent"
                    />
                    <motion.div
                      animate={{ scale: [1, 1.4, 1], opacity: [0.25, 0, 0.25] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
                      className="absolute inset-2 rounded-full border border-accent"
                    />
                  </>
                )}

                {/* Main Mic trigger */}
                <button
                  onClick={isListening ? stopListening : startListening}
                  className={`relative z-10 p-6 rounded-full text-white transition-all shadow-md active:scale-95 ${
                    isListening 
                      ? 'bg-rose-500 shadow-rose-500/25' 
                      : 'bg-accent shadow-accent/25 hover:opacity-90'
                  }`}
                >
                  {isListening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
                </button>
              </div>

              {/* Status and Transcript display */}
              <div className="space-y-2 w-full">
                <div className="text-[9px] uppercase font-bold text-muted-foreground tracking-widest">
                  {isListening ? 'Listening to speech...' : 'Click mic to speak'}
                </div>
                <div className="p-3.5 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 text-xs italic text-foreground max-h-24 overflow-y-auto w-full leading-relaxed">
                  "{transcript || 'Speak commands like: \"Add task complete report\"'}"
                </div>
              </div>

              {/* Voice responses display panel */}
              {loading ? (
                <div className="flex items-center gap-1.5 justify-center py-2">
                  <RefreshCw className="w-4 h-4 text-accent animate-spin" />
                  <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider">Processing query...</span>
                </div>
              ) : coachResponse ? (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 rounded-2xl bg-accent/5 border border-accent/10 text-xs text-foreground leading-relaxed w-full flex items-start gap-2.5 text-left"
                >
                  <Volume2 className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                  <p>{coachResponse}</p>
                </motion.div>
              ) : null}

            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

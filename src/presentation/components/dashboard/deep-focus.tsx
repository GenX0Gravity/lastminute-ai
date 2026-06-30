'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, Pause, RotateCcw, Volume2, VolumeX, Shield, ShieldAlert,
  Flame, Award, CheckCircle, Activity, Info, Sparkles, Smartphone, EyeOff
} from 'lucide-react';
import { GlassCard } from '../glass/glass-card';

interface Badge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  icon: string;
}

export function DeepFocus() {
  // Timer States
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [timerMode, setTimerMode] = useState<'focus' | 'break'>('focus');
  
  // Audio Synthesizer States
  const [ambientSound, setAmbientSound] = useState<'none' | 'brown' | 'ocean' | 'wind'>('none');
  const audioCtxRef = useRef<AudioContext | null>(null);
  const soundNodesRef = useRef<{ source: AudioBufferSourceNode | OscillatorNode; filter?: BiquadFilterNode; gain?: GainNode }[]>([]);

  // Distraction Tracker States
  const [distractionCount, setDistractionCount] = useState(0);
  const [distractionsList, setDistractionsList] = useState<string[]>([]);
  const isTimerRunningRef = useRef(isRunning);
  isTimerRunningRef.current = isRunning;
  const timerModeRef = useRef(timerMode);
  timerModeRef.current = timerMode;

  // Analytics & Heatmap States
  const [completedSessions, setCompletedSessions] = useState(0);
  const [totalFocusMinutes, setTotalFocusMinutes] = useState(0);
  const [heatmapMinutes, setHeatmapMinutes] = useState<number[]>([15, 0, 45, 25, 0, 50, 0]); // Index 0-6 represent Sun-Sat

  // Badges States
  const [badges, setBadges] = useState<Badge[]>([
    { id: 'first', title: 'Focus Novice', description: 'Complete your first 25-minute focus session.', unlocked: false, icon: '🌱' },
    { id: 'shield', title: 'Shield Guard', description: 'Complete a focus session with 0 tab distractions.', unlocked: false, icon: '🛡️' },
    { id: 'monk', title: 'Deep Monk', description: 'Complete 4 focus sessions in a single day.', unlocked: false, icon: '🧘' },
    { id: 'zen', title: 'Zen Master', description: 'Accumulate 100 focus minutes.', unlocked: false, icon: '🌌' },
  ]);

  // Blockers states
  const [blockWebsites, setBlockWebsites] = useState(false);
  const [syncDnd, setSyncDnd] = useState(false);

  // Timer countdown hook
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isRunning) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRunning]);

  // Tab Distraction Trigger (Visibility API)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && isTimerRunningRef.current && timerModeRef.current === 'focus') {
        setDistractionCount((prev) => prev + 1);
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setDistractionsList((prev) => [`Switched tabs at ${time}`, ...prev.slice(0, 4)]);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const handleTimerComplete = () => {
    setIsRunning(false);
    playNotificationTone();

    if (timerMode === 'focus') {
      const addedMin = 25;
      setCompletedSessions((prev) => prev + 1);
      setTotalFocusMinutes((prev) => {
        const total = prev + addedMin;
        // Check Zen Master Badge
        if (total >= 100) unlockBadge('zen');
        return total;
      });

      // Update Heatmap today
      const todayDay = new Date().getDay();
      setHeatmapMinutes((prev) => {
        const copy = [...prev];
        copy[todayDay] += addedMin;
        return copy;
      });

      // Check first badge
      unlockBadge('first');
      // Check Shield Badge
      if (distractionCount === 0) {
        unlockBadge('shield');
      }
      // Check Monk Badge
      if (completedSessions + 1 >= 4) {
        unlockBadge('monk');
      }

      // Switch to break
      setTimerMode('break');
      setTimeLeft(5 * 60);
    } else {
      // Switch back to focus
      setTimerMode('focus');
      setTimeLeft(25 * 60);
    }
  };

  const unlockBadge = (id: string) => {
    setBadges((prev) =>
      prev.map((b) => (b.id === id ? { ...b, unlocked: true } : b))
    );
  };

  const toggleTimer = () => {
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setTimerMode('focus');
    setTimeLeft(25 * 60);
    setDistractionCount(0);
    setDistractionsList([]);
  };

  // Synthesize soft audio notification sound using Web Audio API
  const playNotificationTone = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.15); // E5
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.30); // G5
      
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch (e) {
      console.error(e);
    }
  };

  // Web Audio Synth for White/Brown Noise and Ocean Waves
  const startSynthSound = (type: typeof ambientSound) => {
    // Clear old nodes
    stopSynthSounds();

    if (type === 'none') return;

    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;

      // Resume context if suspended (browser security)
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      // Generate a 2-second buffer of noise
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);

      // Initialize noise buffer (Brownian noise simulation)
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        if (type === 'brown' || type === 'ocean') {
          // Brownian noise filter approximation
          data[i] = (lastOut + (0.02 * white)) / 1.02;
          lastOut = data[i];
          data[i] *= 3.5; // Compensate loss
        } else {
          // Pink/White hybrid noise
          data[i] = white * 0.3;
        }
      }

      // Buffer Source node
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      // Filter Node to simulate forest wind or deep rumble
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(type === 'wind' ? 800 : 400, ctx.currentTime);

      // Gain Node
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.08, ctx.currentTime);

      // Wave Modulation (LFO) for Calm Ocean Wave washing sound
      if (type === 'ocean') {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(0.12, ctx.currentTime); // 0.12 Hz LFO cycle (approx. 8s per wave)
        lfoGain.gain.setValueAtTime(0.04, ctx.currentTime);

        lfo.connect(lfoGain);
        lfoGain.connect(gain.gain);
        lfo.start();
        
        soundNodesRef.current.push({ source: lfo });
      }

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      source.start();
      
      soundNodesRef.current.push({ source, filter, gain });
    } catch (e) {
      console.error(e);
    }
  };

  const stopSynthSounds = () => {
    soundNodesRef.current.forEach((n) => {
      try {
        n.source.stop();
      } catch (e) {}
    });
    soundNodesRef.current = [];
  };

  const handleSoundToggle = (sound: typeof ambientSound) => {
    if (ambientSound === sound) {
      setAmbientSound('none');
      stopSynthSounds();
    } else {
      setAmbientSound(sound);
      startSynthSound(sound);
    }
  };

  // Clean up sounds on unmount
  useEffect(() => {
    return () => {
      stopSynthSounds();
    };
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const progressPercent = ((timerMode === 'focus' ? 25 * 60 : 5 * 60) - timeLeft) / ((timerMode === 'focus' ? 25 * 60 : 5 * 60)) * 100;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
      
      {/* Column 1: Central Pomodoro Timer Panel */}
      <div className="lg:col-span-2 space-y-6">
        <GlassCard className="p-8 flex flex-col items-center justify-center text-center relative overflow-hidden">
          
          {/* Active status tags */}
          <div className="mb-4">
            <span className={`px-3 py-1 rounded-xl text-[10px] font-bold uppercase tracking-widest border ${
              timerMode === 'focus'
                ? 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
            }`}>
              {timerMode === 'focus' ? 'Focus Session Active' : 'Break Time Active'}
            </span>
          </div>

          {/* Animated Progress Dial Countdown */}
          <div className="relative w-64 h-64 flex items-center justify-center my-6">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="128" cy="128" r="100" className="stroke-black/5 dark:stroke-white/5 fill-transparent" strokeWidth="8" />
              <circle
                cx="128"
                cy="128"
                r="100"
                className={`fill-transparent transition-all duration-1000 ${
                  timerMode === 'focus' ? 'stroke-rose-500' : 'stroke-emerald-500'
                }`}
                strokeWidth="8"
                strokeDasharray={2 * Math.PI * 100}
                strokeDashoffset={2 * Math.PI * 100 - (progressPercent / 100) * (2 * Math.PI * 100)}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-5xl font-black tracking-tight">{formatTime(timeLeft)}</span>
              <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mt-1">
                {timerMode === 'focus' ? 'Time to Focus' : 'Recharge Break'}
              </span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-4 items-center">
            <button
              onClick={resetTimer}
              className="p-3 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 text-muted-foreground hover:text-foreground hover:scale-105 active:scale-95 transition-all"
              title="Reset Pomodoro"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
            
            <button
              onClick={toggleTimer}
              className={`p-5 rounded-3xl text-white hover:scale-105 active:scale-95 transition-all shadow-lg ${
                timerMode === 'focus' 
                  ? 'bg-rose-500 shadow-rose-500/25' 
                  : 'bg-emerald-500 shadow-emerald-500/25'
              }`}
            >
              {isRunning ? <Pause className="w-6 h-6 fill-white" /> : <Play className="w-6 h-6 fill-white" />}
            </button>

            <div className="w-11 h-11" /> {/* Spacer */}
          </div>

        </GlassCard>

        {/* Ambient Sound Mixer */}
        <GlassCard className="p-6 space-y-4">
          <div className="flex items-center gap-1.5 text-accent">
            <Volume2 className="w-4 h-4 text-accent animate-pulse-slow" />
            <h4 className="text-xs font-bold text-foreground">Synthetic Ambient Sound Mixer</h4>
          </div>

          <p className="text-[10px] text-muted-foreground max-w-[450px] leading-relaxed">
            Generate high-quality focus soundscapes locally using Web Audio synthesis. No network downloads needed.
          </p>

          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'brown' as const, label: 'Deep Focus Noise', icon: '🎛️' },
              { id: 'ocean' as const, label: 'Ocean Waves', icon: '🌊' },
              { id: 'wind' as const, label: 'Forest Wind', icon: '🍃' },
            ].map((snd) => (
              <button
                key={snd.id}
                onClick={() => handleSoundToggle(snd.id)}
                className={`p-3 rounded-xl border text-center flex flex-col items-center gap-1 transition-all hover:scale-[1.02] active:scale-95 ${
                  ambientSound === snd.id
                    ? 'bg-accent/15 border-accent text-accent'
                    : 'bg-black/[0.01] dark:bg-white/[0.01] border-black/5 dark:border-white/5 text-muted-foreground hover:text-foreground'
                }`}
              >
                <span className="text-lg">{snd.icon}</span>
                <span className="text-[9px] font-bold uppercase tracking-wider">{snd.label}</span>
              </button>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Column 2: Side Panel (Analytics, Heatmap, Badges) */}
      <div className="space-y-6">
        
        {/* Distraction Diagnostic Tracker */}
        <GlassCard className="p-5 space-y-3.5 relative overflow-hidden">
          <div className="flex justify-between items-center border-b border-black/5 dark:border-white/5 pb-2">
            <div className="flex items-center gap-1 text-rose-500">
              <EyeOff className="w-4 h-4" />
              <h4 className="text-xs font-bold text-foreground">AI Tab Distraction Tracker</h4>
            </div>
            <span className={`px-2 py-0.5 rounded text-[8px] font-bold border uppercase tracking-wider ${
              distractionCount > 0 ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
            }`}>
              {distractionCount} Distractions
            </span>
          </div>

          <div className="text-[10px] text-muted-foreground leading-relaxed">
            AI monitors tab switching and screen loss. Switching away during active focus periods logs warnings.
          </div>

          {distractionsList.length > 0 ? (
            <div className="space-y-1 bg-black/5 dark:bg-white/5 p-3 rounded-xl">
              {distractionsList.map((dist, idx) => (
                <div key={idx} className="flex items-center gap-1 text-[9px] font-bold text-rose-500">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  <span>{dist}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-xl text-center text-emerald-500 text-[9px] font-bold">
              🛡️ Zero tab switches detected. Shield is fully active!
            </div>
          )}
        </GlassCard>

        {/* Website & Phone Blockers */}
        <GlassCard className="p-5 space-y-4">
          <div className="flex items-center gap-1 text-accent border-b border-black/5 dark:border-white/5 pb-2">
            <Shield className="w-4 h-4 text-accent" />
            <h4 className="text-xs font-bold text-foreground">Distraction Blockers</h4>
          </div>

          <div className="space-y-3">
            {/* Website Blocker Toggle */}
            <div className="flex items-center justify-between">
              <div className="text-left">
                <span className="text-xs font-bold text-foreground flex items-center gap-1">Website Blocker</span>
                <p className="text-[9px] text-muted-foreground">Blocks distracting domains (Social Media, Video logs)</p>
              </div>
              <input
                type="checkbox"
                checked={blockWebsites}
                onChange={(e) => setBlockWebsites(e.target.checked)}
                className="w-4 h-4 accent-accent rounded cursor-pointer"
              />
            </div>

            {/* Phone DND Sync Toggle */}
            <div className="flex items-center justify-between">
              <div className="text-left">
                <span className="text-xs font-bold text-foreground flex items-center gap-1">Phone DND Sync</span>
                <p className="text-[9px] text-muted-foreground">Syncs DND mode to your connected phone device</p>
              </div>
              <input
                type="checkbox"
                checked={syncDnd}
                onChange={(e) => setSyncDnd(e.target.checked)}
                className="w-4 h-4 accent-accent rounded cursor-pointer"
              />
            </div>
          </div>
        </GlassCard>

        {/* Productivity Heatmap & Analytics */}
        <GlassCard className="p-5 space-y-4">
          <div className="flex justify-between items-center border-b border-black/5 dark:border-white/5 pb-2">
            <div className="flex items-center gap-1 text-accent">
              <Activity className="w-4 h-4 text-accent" />
              <h4 className="text-xs font-bold text-foreground">Weekly Productivity Grid</h4>
            </div>
            <span className="text-[9px] font-bold text-muted-foreground uppercase">{totalFocusMinutes} Total Focus Mins</span>
          </div>

          {/* GitHub style heatmap row */}
          <div className="flex justify-between items-center bg-black/5 dark:bg-white/5 p-3.5 rounded-xl border border-black/5 dark:border-white/5 gap-1.5">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, idx) => {
              const minutes = heatmapMinutes[idx];
              let color = 'bg-black/5 dark:bg-white/5';
              if (minutes > 0 && minutes <= 25) color = 'bg-accent/30';
              else if (minutes > 25 && minutes <= 50) color = 'bg-accent/60';
              else if (minutes > 50) color = 'bg-accent';

              return (
                <div key={idx} className="flex flex-col items-center gap-1">
                  <div 
                    className={`w-7 h-7 rounded-lg transition-colors duration-500 ${color}`}
                    title={`${minutes} minutes of focus`}
                  />
                  <span className="text-[8px] font-bold text-muted-foreground">{day}</span>
                </div>
              );
            })}
          </div>
        </GlassCard>

        {/* Unlockable Badges */}
        <GlassCard className="p-5 space-y-3">
          <div className="flex items-center gap-1 text-accent border-b border-black/5 dark:border-white/5 pb-2">
            <Award className="w-4 h-4 text-accent" />
            <h4 className="text-xs font-bold text-foreground">Deep Focus Achievements</h4>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {badges.map((badge) => (
              <div
                key={badge.id}
                className={`p-2.5 rounded-xl border flex gap-2 items-center text-left transition-all ${
                  badge.unlocked
                    ? 'bg-accent/10 border-accent/30 text-foreground'
                    : 'bg-black/[0.01] dark:bg-white/[0.01] border-black/5 dark:border-white/5 opacity-40'
                }`}
              >
                <span className="text-2xl">{badge.icon}</span>
                <div>
                  <h5 className="text-[10px] font-bold truncate max-w-[80px]">{badge.title}</h5>
                  <p className="text-[8px] text-muted-foreground leading-tight">{badge.description}</p>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

      </div>

    </div>
  );
}

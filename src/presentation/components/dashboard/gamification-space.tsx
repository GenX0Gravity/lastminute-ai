'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Trophy, Award, Zap, Flame, Target, Star, Shield, 
  Sparkles, CheckCircle2, ChevronRight, User, Plus 
} from 'lucide-react';
import { GlassCard } from '../glass/glass-card';

interface Challenge {
  id: string;
  title: string;
  progress: number;
  target: number;
  rewardXP: number;
  claimed: boolean;
}

interface Teammate {
  name: string;
  avatar: string;
  xp: number;
  level: number;
}

interface Badge {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
}

export function GamificationSpace() {
  // Gamification core state
  const [xp, setXp] = useState(750);
  const [level, setLevel] = useState(2);
  const [streak, setStreak] = useState(5);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const [challenges, setChallenges] = useState<Challenge[]>([
    { id: 'ch-1', title: 'Complete 3 Deep Focus sessions', progress: 2, target: 3, rewardXP: 200, claimed: false },
    { id: 'ch-2', title: 'Maintain a 5-day Habit Streak', progress: 5, target: 5, rewardXP: 150, claimed: false },
    { id: 'ch-3', title: 'Deploy an AI Project Roadmap', progress: 1, target: 1, rewardXP: 100, claimed: true },
  ]);

  const [teammates, setTeammates] = useState<Teammate[]>([
    { name: 'Alice', avatar: '👩‍💻', xp: 2850, level: 3 },
    { name: 'Bob', avatar: '👨‍💻', xp: 1900, level: 2 },
    { name: 'Charlie', avatar: '👨‍🎨', xp: 1200, level: 2 },
  ]);

  const [badges, setBadges] = useState<Badge[]>([
    { id: 'b-1', title: 'Shield Guard', description: 'Complete a focus session with 0 tab-switches.', icon: '🛡️', unlocked: true },
    { id: 'b-2', title: 'Streak Master', description: 'Maintain a 5-day habit consistency streak.', icon: '🔥', unlocked: true },
    { id: 'b-3', title: 'Zen Master', description: 'Accumulate 100 minutes in deep focus sessions.', icon: '🧘', unlocked: false },
    { id: 'b-4', title: 'Triage Expert', description: 'Execute 10 tasks directly from AI matrix recommendations.', icon: '🎯', unlocked: false },
  ]);

  // Evolving avatar titles
  const getAvatarTitle = (lvl: number) => {
    if (lvl >= 4) return { title: 'Zen Master', icon: '🧙', color: 'text-purple-500' };
    if (lvl === 3) return { title: 'Focus Warrior', icon: '🔥', color: 'text-rose-500' };
    if (lvl === 2) return { title: 'Routine Practitioner', icon: '⚡', color: 'text-amber-500' };
    return { title: 'Novice Practitioner', icon: '🌱', color: 'text-emerald-500' };
  };

  const avatar = getAvatarTitle(level);

  // Claim XP from completed weekly challenges
  const handleClaimXP = (challengeId: string) => {
    const challenge = challenges.find((c) => c.id === challengeId);
    if (!challenge || challenge.progress < challenge.target || challenge.claimed) return;

    setChallenges((prev) =>
      prev.map((c) => (c.id === challengeId ? { ...c, claimed: true } : c))
    );

    const addedXP = challenge.rewardXP;
    let newXP = xp + addedXP;
    let newLevel = level;

    if (newXP >= 1000) {
      newLevel += 1;
      newXP -= 1000;
      setInfoMsg(`🎉 LEVEL UP! You reached Level ${newLevel}: ${getAvatarTitle(newLevel).title}!`);
      
      // Auto-unlock Zen Master badge if level 3 reached
      if (newLevel >= 3) {
        setBadges((prev) =>
          prev.map((b) => (b.id === 'b-3' ? { ...b, unlocked: true } : b))
        );
      }
    } else {
      setInfoMsg(`Claimed +${addedXP} XP! Keep it up.`);
    }

    setXp(newXP);
    setLevel(newLevel);
    setTimeout(() => setInfoMsg(null), 5000);
  };

  // Compile rankings (Teammates + User)
  const userTotalXP = (level - 1) * 1000 + xp;
  const leaderboardList = [
    ...teammates,
    { name: 'You (Player 1)', avatar: '👤', xp: userTotalXP, level: level },
  ].sort((a, b) => b.xp - a.xp);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
      
      {/* Column 1: Productivity Avatar */}
      <div className="space-y-6">
        
        {/* Avatar Profile card */}
        <GlassCard className="p-6 flex flex-col items-center justify-center text-center space-y-4">
          <div className="relative w-24 h-24 rounded-full bg-accent/10 border-2 border-accent flex items-center justify-center text-5xl">
            {avatar.icon}
            {/* Level indicator chip */}
            <span className="absolute -bottom-1 right-0 px-2 py-0.5 rounded-full bg-accent text-accent-foreground text-[10px] font-black uppercase">
              Lvl {level}
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest block">Productivity Avatar</span>
            <h3 className={`text-sm font-black ${avatar.color}`}>{avatar.title}</h3>
          </div>

          {/* XP Progress Bar */}
          <div className="w-full space-y-1">
            <div className="flex justify-between text-[9px] font-bold text-muted-foreground uppercase">
              <span>Level Progress</span>
              <span>{xp} / 1000 XP</span>
            </div>
            <div className="h-2 w-full bg-black/5 dark:bg-white/5 rounded-full overflow-hidden">
              <div className="h-full bg-accent" style={{ width: `${(xp / 1000) * 100}%` }} />
            </div>
          </div>

          {/* Attributes */}
          <div className="w-full grid grid-cols-3 gap-2 pt-2 border-t border-black/5 dark:border-white/5 text-[9px] uppercase font-bold text-muted-foreground">
            <div className="text-center">
              <span className="block text-foreground text-xs font-black">78%</span>
              <span>Energy</span>
            </div>
            <div className="text-center border-x border-black/5 dark:border-white/5">
              <span className="block text-foreground text-xs font-black">85%</span>
              <span>Focus</span>
            </div>
            <div className="text-center">
              <span className="block text-foreground text-xs font-black">82%</span>
              <span>Consistency</span>
            </div>
          </div>

          {/* Streak indicator */}
          <div className="p-3 rounded-2xl bg-amber-500/5 border border-amber-500/10 flex items-center justify-center gap-2 text-amber-500 text-xs w-full font-bold">
            <Flame className="w-4 h-4 fill-amber-500" />
            <span>{streak}-Day Daily Active Streak!</span>
          </div>
        </GlassCard>

      </div>

      {/* Column 2: Weekly Challenges */}
      <div className="space-y-6">
        
        {/* Success Alert Popup */}
        <AnimatePresence>
          {infoMsg && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="p-3.5 rounded-xl bg-accent/15 border border-accent/20 text-foreground text-xs font-semibold leading-relaxed"
            >
              {infoMsg}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Challenge list card */}
        <GlassCard className="p-6 space-y-4">
          <div className="border-b border-black/5 dark:border-white/5 pb-2">
            <h4 className="text-xs font-bold text-foreground">Weekly Challenges</h4>
            <p className="text-[8px] text-muted-foreground uppercase mt-0.5">Complete challenges to claim experience points</p>
          </div>

          <div className="space-y-3.5">
            {challenges.map((challenge) => {
              const isCompleted = challenge.progress >= challenge.target;
              const percent = Math.round((challenge.progress / challenge.target) * 100);

              return (
                <div
                  key={challenge.id}
                  className="p-3.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.01] dark:bg-white/[0.01] flex flex-col gap-2 text-left"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="text-[11px] font-bold text-foreground block">{challenge.title}</span>
                      <span className="text-[8px] font-bold text-muted-foreground uppercase tracking-wider mt-0.5">
                        💎 Reward: +{challenge.rewardXP} XP
                      </span>
                    </div>

                    {isCompleted && !challenge.claimed ? (
                      <button
                        onClick={() => handleClaimXP(challenge.id)}
                        className="px-2 py-0.5 rounded bg-accent text-accent-foreground text-[8px] font-black uppercase hover:opacity-90 active:scale-95 transition-all shadow-xs"
                      >
                        Claim XP
                      </button>
                    ) : challenge.claimed ? (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 text-[8px] font-bold uppercase border border-emerald-500/20">
                        Claimed
                      </span>
                    ) : (
                      <span className="text-[9px] font-bold text-muted-foreground uppercase">
                        {challenge.progress}/{challenge.target}
                      </span>
                    )}
                  </div>

                  <div className="h-1.5 w-full bg-black/5 dark:bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-accent" style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </GlassCard>

        {/* Achievements grid card */}
        <GlassCard className="p-6 space-y-4">
          <div className="border-b border-black/5 dark:border-white/5 pb-2">
            <h4 className="text-xs font-bold text-foreground">Unlocked Badges</h4>
            <p className="text-[8px] text-muted-foreground uppercase mt-0.5">Your achievements and accolades</p>
          </div>

          <div className="grid grid-cols-4 gap-3 text-center">
            {badges.map((badge) => (
              <div
                key={badge.id}
                className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all group relative cursor-help ${
                  badge.unlocked 
                    ? 'bg-accent/5 border-accent/20' 
                    : 'border-black/5 dark:border-white/5 opacity-40'
                }`}
              >
                {/* Tooltip on hover */}
                <div className="absolute bottom-full mb-1 bg-foreground text-background text-[8px] font-bold px-2 py-1 rounded shadow-md pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10 w-28 text-center leading-tight">
                  {badge.description}
                </div>

                <span className="text-2xl">{badge.icon}</span>
                <span className="text-[8px] font-bold text-foreground truncate max-w-[50px]">{badge.title}</span>
              </div>
            ))}
          </div>
        </GlassCard>

      </div>

      {/* Column 3: Leaderboard */}
      <div className="space-y-6">
        
        {/* Leaderboard Card */}
        <GlassCard className="p-6 space-y-4">
          <div className="border-b border-black/5 dark:border-white/5 pb-2 flex items-center gap-1 text-accent">
            <Trophy className="w-4 h-4 text-accent" />
            <h4 className="text-xs font-bold text-foreground">Teammate Leaderboard</h4>
          </div>

          <div className="space-y-2.5">
            {leaderboardList.map((player, idx) => {
              const rank = idx + 1;
              const isUser = player.name.includes('You');

              return (
                <div
                  key={player.name}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-4 transition-all ${
                    isUser 
                      ? 'bg-accent/10 border-accent/30 font-bold scale-102 shadow-md shadow-accent/5' 
                      : 'border-black/10 dark:border-white/10 bg-black/[0.01] dark:bg-white/[0.01]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`text-[10px] font-black w-4 text-center ${
                      rank === 1 ? 'text-amber-500' : rank === 2 ? 'text-muted-foreground' : 'text-foreground'
                    }`}>
                      #{rank}
                    </span>
                    <span className="text-xl">{player.avatar}</span>
                    <div className="text-left">
                      <span className="text-xs text-foreground block">{player.name}</span>
                      <span className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest block mt-0.5">
                        Lvl {player.level}
                      </span>
                    </div>
                  </div>

                  <span className="text-[10px] font-extrabold text-foreground">{player.xp} XP</span>
                </div>
              );
            })}
          </div>
        </GlassCard>

      </div>

    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, Calendar, Clock, Play, AlertTriangle, CheckCircle, 
  ArrowRight, ShieldAlert, Zap, Compass, RefreshCw, BarChart2, CheckSquare
} from 'lucide-react';
import { useCommitments, useUpdateCommitment } from '../../../application/hooks/use-commitments-query';
import { useTasks, useCreateTask, useUpdateTask } from '../../../application/hooks/use-tasks-query';
import { useAuthStore } from '../../../application/stores/use-auth-store';
import { GlassCard } from '../glass/glass-card';
import { Commitment } from '../../../core/entities/commitment';

export function AutonomousPlanner() {
  const { user } = useAuthStore();
  const { data: commitments = [], refetch: refetchCommitments } = useCommitments(user?.uid);
  const { data: tasks = [] } = useTasks(user?.uid);

  const updateCommitmentMutation = useUpdateCommitment();
  const createTaskMutation = useCreateTask();
  const updateTaskMutation = useUpdateTask();

  // Selection state
  const [selectedCommitmentId, setSelectedCommitmentId] = useState('');
  const [planning, setPlanning] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const selectedCommitment = commitments.find((c) => c.id === selectedCommitmentId);

  // Trigger AI plan generation via API
  const handleGeneratePlan = async () => {
    if (!user || !selectedCommitment) return;
    setPlanning(true);
    try {
      const response = await fetch('/api/ai/plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ commitment: selectedCommitment }),
      });

      if (response.ok) {
        const actionPlan = await response.json();
        
        // Save action plan to commitment document
        await updateCommitmentMutation.mutateAsync({
          userId: user.uid,
          commitmentId: selectedCommitment.id,
          updates: { actionPlan },
        });

        refetchCommitments();
        setInfoMsg('AI Project Roadmap generated successfully!');
        setTimeout(() => setInfoMsg(null), 4000);
      }
    } catch (e) {
      console.error(e);
      setInfoMsg('Failed to generate project plan.');
    } finally {
      setPlanning(false);
    }
  };

  // Provision roadmap steps as active checklist tasks in the database
  const handleDeployRoadmap = async () => {
    if (!user || !selectedCommitment || !selectedCommitment.actionPlan) return;
    setDeploying(true);
    try {
      const steps = selectedCommitment.actionPlan.steps;
      let count = 0;

      for (const step of steps) {
        // Check if task already exists
        const exists = tasks.some((t) => t.title === step.title && t.parentCommitmentId === selectedCommitment.id);
        if (!exists) {
          await createTaskMutation.mutateAsync({
            userId: user.uid,
            task: {
              title: step.title,
              description: step.description,
              deadline: step.dueDate,
              priority: 'high',
              status: 'todo',
              estimatedDuration: step.estimatedHours,
              actualDuration: 0,
              category: selectedCommitment.type === 'exam' ? 'Study' : 'Work',
              tags: ['AI Plan'],
              energyLevel: 'medium',
              difficulty: 'medium',
              dependencies: [],
              recurring: 'none',
              attachments: [],
              notes: `AI autonomous step details: ${step.description}`,
              checklist: [],
              subtasks: [],
              completionPercent: 0,
              parentCommitmentId: selectedCommitment.id,
            },
          });
          count++;
        }
      }

      setInfoMsg(`Deployed ${count} task milestones to your board successfully!`);
      setTimeout(() => setInfoMsg(null), 4000);
    } catch (e) {
      console.error(e);
      setInfoMsg('Error provisioning tasks.');
    } finally {
      setDeploying(false);
    }
  };

  // Simulate Delay & Recalibrate subsequent dependent steps dynamically
  const handleSimulateDelay = async () => {
    if (!user || !selectedCommitment || !selectedCommitment.actionPlan) return;
    setAdjusting(true);
    try {
      const plan = selectedCommitment.actionPlan;
      const steps = [...plan.steps];
      if (steps.length < 2) return;

      const delayDays = 3;
      const shiftMs = delayDays * 24 * 60 * 60 * 1000;

      // Locate first pending/in_progress step index
      const firstActiveIdx = steps.findIndex((s) => s.status !== 'completed');
      if (firstActiveIdx === -1) {
        setInfoMsg('All tasks in this roadmap are already completed.');
        setAdjusting(false);
        return;
      }

      // Shift dates forward sequentially for all subsequent steps (establishing dependency path)
      for (let i = firstActiveIdx; i < steps.length; i++) {
        const currentDueDate = new Date(steps[i].dueDate);
        const newDueDate = new Date(currentDueDate.getTime() + shiftMs);
        steps[i].dueDate = newDueDate.toISOString();

        // Update corresponding task deadline in database if it exists
        const matchedTask = tasks.find(
          (t) => t.title === steps[i].title && t.parentCommitmentId === selectedCommitment.id
        );

        if (matchedTask) {
          await updateTaskMutation.mutateAsync({
            userId: user.uid,
            taskId: matchedTask.id,
            updates: {
              deadline: steps[i].dueDate,
              notes: `${matchedTask.notes}\n[AI Auto-Adjustment] Shifted deadline forward by ${delayDays} days due to preceding delay.`,
            },
          });
        }
      }

      // Save updated actionPlan to Firestore Commitment
      await updateCommitmentMutation.mutateAsync({
        userId: user.uid,
        commitmentId: selectedCommitment.id,
        updates: {
          actionPlan: {
            ...plan,
            steps,
            updatedAt: new Date().toISOString(),
          },
        },
      });

      refetchCommitments();
      setInfoMsg(`AI Recalibrated: Shifted ${steps.length - firstActiveIdx} milestones forward by +${delayDays} days to handle delays.`);
      setTimeout(() => setInfoMsg(null), 5000);
    } catch (e) {
      console.error(e);
      setInfoMsg('Failed to adjust plan.');
    } finally {
      setAdjusting(false);
    }
  };

  return (
    <div className="space-y-6 text-left">
      
      {/* Selector card */}
      <GlassCard className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-accent animate-pulse-slow" />
          <div>
            <h3 className="text-sm font-bold text-foreground">Autonomous AI Planner</h3>
            <p className="text-[9px] text-muted-foreground uppercase tracking-widest">Generative Roadmaps & Dependency Recalibration</p>
          </div>
        </div>

        {/* Commitment dropdown list */}
        <select
          value={selectedCommitmentId}
          onChange={(e) => setSelectedCommitmentId(e.target.value)}
          className="bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-xl px-3.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
        >
          <option value="">Select a Project / Milestone...</option>
          {commitments.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title} ({c.type})
            </option>
          ))}
        </select>
      </GlassCard>

      {/* Success Notification Alert */}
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

      {selectedCommitment ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Timeline and Gantt phases */}
          <div className="lg:col-span-2 space-y-6">
            
            {selectedCommitment.actionPlan ? (
              <GlassCard className="p-6 space-y-6">
                
                {/* Visualizer header */}
                <div className="flex justify-between items-center border-b border-black/5 dark:border-white/5 pb-3">
                  <div>
                    <h4 className="text-xs font-bold text-foreground">AI Project Roadmap Timeline</h4>
                    <p className="text-[8px] text-muted-foreground uppercase tracking-wider">Sequential Phase Execution</p>
                  </div>
                  
                  {/* Action executors */}
                  <div className="flex gap-2">
                    <button
                      onClick={handleDeployRoadmap}
                      disabled={deploying}
                      className="px-3 py-1.5 rounded-lg bg-accent text-accent-foreground text-[10px] font-bold hover:opacity-90 active:scale-95 transition-all disabled:opacity-50"
                    >
                      {deploying ? 'Deploying...' : 'Deploy Tasks to Board'}
                    </button>
                    
                    <button
                      onClick={handleSimulateDelay}
                      disabled={adjusting}
                      className="px-3 py-1.5 rounded-lg border border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/10 text-amber-500 text-[10px] font-bold hover:opacity-90 active:scale-95 transition-all disabled:opacity-50"
                    >
                      {adjusting ? 'Adjusting...' : 'Simulate Delay & Adjust'}
                    </button>
                  </div>
                </div>

                {/* Vertical Timeline sequence */}
                <div className="relative border-l border-accent/20 pl-6 ml-3 space-y-6 text-left">
                  {selectedCommitment.actionPlan.steps.map((step, idx) => {
                    const isCompleted = step.status === 'completed';
                    const hasTask = tasks.some(
                      (t) => t.title === step.title && t.parentCommitmentId === selectedCommitment.id
                    );

                    return (
                      <div key={step.id} className="relative group">
                        
                        {/* Dot indicator */}
                        <div className={`absolute -left-[31px] top-1 w-3.5 h-3.5 rounded-full border-2 ${
                          isCompleted 
                            ? 'bg-emerald-500 border-emerald-500' 
                            : 'bg-background border-accent'
                        }`} />

                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-foreground">{step.title}</span>
                            <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider ${
                              isCompleted 
                                ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' 
                                : 'bg-black/5 dark:bg-white/5 text-muted-foreground border border-black/5 dark:border-white/5'
                            }`}>
                              {step.status}
                            </span>
                            {hasTask && (
                              <span className="px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider bg-accent/15 text-accent border border-accent/20">
                                Deployed Task
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {step.description}
                          </p>

                          <div className="flex items-center gap-4 text-[9px] font-bold text-muted-foreground uppercase mt-2">
                            <span className="flex items-center gap-0.5">
                              <Calendar className="w-3.5 h-3.5" />
                              <span>Due: {new Date(step.dueDate).toLocaleDateString()}</span>
                            </span>
                            <span className="flex items-center gap-0.5">
                              <Clock className="w-3.5 h-3.5" />
                              <span>Est. Duration: {step.estimatedHours} hrs</span>
                            </span>
                          </div>
                        </div>

                      </div>
                    );
                  })}
                </div>

              </GlassCard>
            ) : (
              <GlassCard className="p-8 flex flex-col items-center justify-center text-center space-y-4">
                <ShieldAlert className="w-10 h-10 text-muted-foreground opacity-30" />
                <div>
                  <h4 className="text-sm font-bold text-foreground">No Roadmap Generated</h4>
                  <p className="text-xs text-muted-foreground max-w-sm mt-1">
                    Let Gemini analyze this project and break it down into sequential phases, subtasks, durations, and priorities.
                  </p>
                </div>
                <button
                  onClick={handleGeneratePlan}
                  disabled={planning}
                  className="px-4 py-2 rounded-xl bg-accent text-accent-foreground text-xs font-semibold hover:opacity-90 active:scale-95 transition-all flex items-center gap-1"
                >
                  {planning ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>Generate AI Project Roadmap</span>
                </button>
              </GlassCard>
            )}

          </div>

          {/* Right column: Project Overview analysis */}
          <div>
            <GlassCard className="p-5 space-y-4">
              <div className="flex items-center gap-1 text-accent border-b border-black/5 dark:border-white/5 pb-2">
                <Compass className="w-4 h-4 text-accent" />
                <h4 className="text-xs font-bold text-foreground">AI Strategic Analysis</h4>
              </div>

              {selectedCommitment.actionPlan ? (
                <div className="space-y-4">
                  <div className="bg-black/5 dark:bg-white/5 p-4 rounded-2xl border border-black/5 dark:border-white/5 text-xs text-muted-foreground leading-relaxed whitespace-pre-line">
                    {selectedCommitment.actionPlan.analysis}
                  </div>
                  
                  <div className="flex justify-between items-center text-xs border-t border-black/5 dark:border-white/5 pt-3">
                    <span className="text-muted-foreground font-semibold">Total Estimated Effort:</span>
                    <span className="font-extrabold text-foreground">
                      {selectedCommitment.actionPlan.steps.reduce((acc, s) => acc + s.estimatedHours, 0)} hrs
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground italic leading-relaxed">
                  Generate the Action Plan first to inspect the AI's strategic breakdown of this project.
                </p>
              )}
            </GlassCard>
          </div>

        </div>
      ) : (
        <GlassCard className="p-8 flex flex-col items-center justify-center text-center text-muted-foreground">
          <CheckSquare className="w-10 h-10 opacity-25" />
          <h4 className="text-xs font-bold uppercase tracking-widest mt-2">Select a project to begin</h4>
          <p className="text-xs max-w-sm mt-1">
            Choose a commitment from the header dropdown to view roadmap sequences and simulate dynamic delays.
          </p>
        </GlassCard>
      )}

    </div>
  );
}

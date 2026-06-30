'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, CheckSquare, Clock, AlertCircle, Sparkles, BrainCircuit, 
  Trash2, Plus, Calendar, Tag, ShieldAlert, ArrowUpRight, Flame
} from 'lucide-react';
import { Task, TaskStatus, TaskPriority, TaskDifficulty, TaskEnergy, TaskRecurring } from '../../../core/entities/task';
import { useCreateTask, useUpdateTask, useEstimateTask, useDeleteTask } from '../../../application/hooks/use-tasks-query';
import { TaskRiskDrawer } from './task-risk-drawer';
import { GlassCard } from '../glass/glass-card';

interface TaskDetailModalProps {
  userId: string;
  task: Task | null; // Null means creating a new task
  allTasks: Task[];
  isOpen: boolean;
  onClose: () => void;
}

export function TaskDetailModal({ userId, task, allTasks, isOpen, onClose }: TaskDetailModalProps) {
  const createMutation = useCreateTask();
  const updateMutation = useUpdateTask();
  const estimateMutation = useEstimateTask();
  const deleteMutation = useDeleteTask();

  // Form Fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [estimatedDuration, setEstimatedDuration] = useState(1);
  const [actualDuration, setActualDuration] = useState(0);
  const [category, setCategory] = useState('General');
  const [tagsInput, setTagsInput] = useState('');
  const [energyLevel, setEnergyLevel] = useState<TaskEnergy>('medium');
  const [difficulty, setDifficulty] = useState<TaskDifficulty>('medium');
  const [dependencies, setDependencies] = useState<string[]>([]);
  const [recurring, setRecurring] = useState<TaskRecurring>('none');
  const [notes, setNotes] = useState('');
  
  // Checklist & Subtasks
  const [checklist, setChecklist] = useState<{ id: string; text: string; completed: boolean }[]>([]);
  const [newCheckItem, setNewCheckItem] = useState('');
  const [subtasks, setSubtasks] = useState<{ id: string; title: string; completed: boolean }[]>([]);
  const [newSubTask, setNewSubTask] = useState('');
  
  // Attachments
  const [attachments, setAttachments] = useState<string[]>([]);
  const [newAttachment, setNewAttachment] = useState('');

  const [estimating, setEstimating] = useState(false);
  const [riskDrawerOpen, setRiskDrawerOpen] = useState(false);

  // Populate form fields on open/edit change
  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description);
      setDeadline(task.deadline.split('T')[0]);
      setPriority(task.priority);
      setStatus(task.status);
      setEstimatedDuration(task.estimatedDuration);
      setActualDuration(task.actualDuration);
      setCategory(task.category);
      setTagsInput(task.tags.join(', '));
      setEnergyLevel(task.energyLevel);
      setDifficulty(task.difficulty);
      setDependencies(task.dependencies || []);
      setRecurring(task.recurring || 'none');
      setNotes(task.notes || '');
      setChecklist(task.checklist || []);
      setSubtasks(task.subtasks || []);
      setAttachments(task.attachments || []);
    } else {
      // Default reset for new task creation
      setTitle('');
      setDescription('');
      const defaultDate = new Date();
      defaultDate.setDate(defaultDate.getDate() + 2);
      setDeadline(defaultDate.toISOString().split('T')[0]);
      setPriority('medium');
      setStatus('todo');
      setEstimatedDuration(1);
      setActualDuration(0);
      setCategory('General');
      setTagsInput('');
      setEnergyLevel('medium');
      setDifficulty('medium');
      setDependencies([]);
      setRecurring('none');
      setNotes('');
      setChecklist([]);
      setSubtasks([]);
      setAttachments([]);
    }
  }, [task, isOpen]);

  if (!isOpen) return null;

  // Calculate overall Completion percentage
  const calculateCompletion = (list: typeof checklist, subs: typeof subtasks) => {
    const totalItems = list.length + subs.length;
    if (totalItems === 0) return status === 'completed' ? 100 : 0;
    const completedItems = list.filter((c) => c.completed).length + subs.filter((s) => s.completed).length;
    return Math.round((completedItems / totalItems) * 100);
  };

  const handleSave = async () => {
    if (!title.trim()) return;
    
    const tags = tagsInput.split(',').map((t) => t.trim()).filter((t) => t.length > 0);
    const completionPercent = calculateCompletion(checklist, subtasks);

    const taskData = {
      title,
      description,
      deadline: new Date(deadline).toISOString(),
      priority,
      status,
      estimatedDuration,
      actualDuration,
      category,
      tags,
      energyLevel,
      difficulty,
      dependencies,
      recurring,
      notes,
      checklist,
      subtasks,
      attachments,
      completionPercent,
      ...(task?.aiEstimates ? { aiEstimates: task.aiEstimates } : {})
    };

    if (task) {
      await updateMutation.mutateAsync({
        userId,
        taskId: task.id,
        updates: taskData,
      });
    } else {
      await createMutation.mutateAsync({
        userId,
        task: taskData,
      });
    }
    onClose();
  };

  // Trigger Gemini API to analyze attributes
  const handleAIEstimate = async () => {
    if (!task) return; // Must save/have task created first to estimate
    setEstimating(true);
    try {
      await estimateMutation.mutateAsync({
        userId,
        task,
      });
    } catch (e) {
      console.error(e);
    } finally {
      setEstimating(false);
    }
  };

  const handleAddChecklist = () => {
    if (!newCheckItem.trim()) return;
    const newItem = { id: `chk-${Date.now()}`, text: newCheckItem.trim(), completed: false };
    setChecklist([...checklist, newItem]);
    setNewCheckItem('');
  };

  const handleAddSubtask = () => {
    if (!newSubTask.trim()) return;
    const newItem = { id: `sub-${Date.now()}`, title: newSubTask.trim(), completed: false };
    setSubtasks([...subtasks, newItem]);
    setNewSubTask('');
  };

  const handleAddAttachment = () => {
    if (!newAttachment.trim()) return;
    setAttachments([...attachments, newAttachment.trim()]);
    setNewAttachment('');
  };

  const handleDelete = async () => {
    if (task) {
      await deleteMutation.mutateAsync({ userId, taskId: task.id });
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-md" onClick={onClose} />

      {/* Modal Dialog */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative z-10 glass-panel border border-black/10 dark:border-white/10 w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] text-left"
      >
        {/* Header */}
        <div className="p-4 border-b border-black/5 dark:border-white/5 bg-black/[0.01] dark:bg-white/[0.01] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest">
              {task ? 'Edit Task Details' : 'Create New Workspace Task'}
            </span>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body Scroll area */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          
          {/* Main info row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Left side details */}
            <div className="md:col-span-2 space-y-4">
              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Task Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Finish writing API route specs"
                  className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent text-xs font-semibold text-foreground"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  placeholder="Detailed objectives of the task..."
                  className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent text-xs text-foreground"
                />
              </div>

              {/* Checklists */}
              <div className="space-y-2">
                <label className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Action Checklist</label>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {checklist.map((item, idx) => (
                    <div key={item.id} className="flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={item.completed}
                        onChange={(e) => {
                          const updated = [...checklist];
                          updated[idx].completed = e.target.checked;
                          setChecklist(updated);
                        }}
                        className="rounded border-black/10 dark:border-white/10 text-accent focus:ring-accent w-4 h-4 cursor-pointer"
                      />
                      <span className={`text-[11px] ${item.completed ? 'line-through opacity-50' : 'text-foreground font-medium'}`}>{item.text}</span>
                      <button
                        onClick={() => setChecklist(checklist.filter((c) => c.id !== item.id))}
                        className="ml-auto text-muted-foreground hover:text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCheckItem}
                    onChange={(e) => setNewCheckItem(e.target.value)}
                    placeholder="Add checklist action..."
                    className="flex-1 px-3 py-1.5 rounded-lg bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 text-[11px] focus:outline-none focus:ring-1 focus:ring-accent text-foreground"
                  />
                  <button
                    type="button"
                    onClick={handleAddChecklist}
                    className="px-3 py-1.5 rounded-lg bg-accent text-accent-foreground text-[10px] font-bold flex items-center gap-1 hover:opacity-90 active:scale-95"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              {/* Subtasks */}
              <div className="space-y-2">
                <label className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Subtask Milestones</label>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {subtasks.map((item, idx) => (
                    <div key={item.id} className="flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={item.completed}
                        onChange={(e) => {
                          const updated = [...subtasks];
                          updated[idx].completed = e.target.checked;
                          setSubtasks(updated);
                        }}
                        className="rounded border-black/10 dark:border-white/10 text-accent focus:ring-accent w-4 h-4 cursor-pointer"
                      />
                      <span className={`text-[11px] ${item.completed ? 'line-through opacity-50' : 'text-foreground font-medium'}`}>{item.title}</span>
                      <button
                        onClick={() => setSubtasks(subtasks.filter((s) => s.id !== item.id))}
                        className="ml-auto text-muted-foreground hover:text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSubTask}
                    onChange={(e) => setNewSubTask(e.target.value)}
                    placeholder="Add subtask title..."
                    className="flex-1 px-3 py-1.5 rounded-lg bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 text-[11px] focus:outline-none focus:ring-1 focus:ring-accent text-foreground"
                  />
                  <button
                    type="button"
                    onClick={handleAddSubtask}
                    className="px-3 py-1.5 rounded-lg bg-accent text-accent-foreground text-[10px] font-bold flex items-center gap-1 hover:opacity-90 active:scale-95"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Notes & References</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="Insert links, documentation notes..."
                  className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent text-xs text-foreground"
                />
              </div>

            </div>

            {/* Right side parameters grid */}
            <div className="space-y-4">
              
              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TaskStatus)}
                  className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent text-xs font-semibold"
                >
                  <option value="todo">To Do</option>
                  <option value="in_progress">Doing</option>
                  <option value="blocked">Blocked</option>
                  <option value="completed">Done</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Deadline Date</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="date"
                    required
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Est. (Hours)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={estimatedDuration}
                    onChange={(e) => setEstimatedDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 text-xs font-semibold focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Act. (Hours)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={actualDuration}
                    onChange={(e) => setActualDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 text-xs font-semibold focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 text-xs font-semibold"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Difficulty</label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as TaskDifficulty)}
                    className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 text-xs font-semibold"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Energy Cost</label>
                  <select
                    value={energyLevel}
                    onChange={(e) => setEnergyLevel(e.target.value as TaskEnergy)}
                    className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 text-xs font-semibold"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Recurring</label>
                  <select
                    value={recurring}
                    onChange={(e) => setRecurring(e.target.value as TaskRecurring)}
                    className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 text-xs font-semibold"
                  >
                    <option value="none">None</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Category</label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="e.g. Study, Work"
                  className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 text-xs font-semibold focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="dsa, google, exam"
                  className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 text-xs font-semibold focus:outline-none"
                />
              </div>

              {/* Dependencies mapping */}
              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Depends On</label>
                <select
                  multiple
                  value={dependencies}
                  onChange={(e) => {
                    const values = Array.from(e.target.selectedOptions, (option) => option.value);
                    setDependencies(values);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 text-xs font-semibold h-20"
                >
                  {allTasks.filter((t) => t.id !== task?.id).map((t) => (
                    <option key={t.id} value={t.id}>{t.title}</option>
                  ))}
                </select>
                <span className="text-[8px] text-muted-foreground">Ctrl+Click to choose multiple dependencies.</span>
              </div>

            </div>

          </div>

          {/* AI Automated Attributes Estimates Section */}
          {task && (
            <div className="border-t border-black/5 dark:border-white/5 pt-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-accent">
                  <BrainCircuit className="w-4 h-4 text-accent animate-pulse-slow" />
                  <span className="text-xs font-bold tracking-tight">Gemini AI Estimation System</span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setRiskDrawerOpen(true)}
                    className="px-3 py-1.5 rounded-xl border border-rose-500/20 bg-rose-500/5 hover:bg-rose-500/10 text-rose-500 text-[10px] font-bold flex items-center gap-1.5 hover:opacity-90 active:scale-95 transition-all"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Analyze Deadline Risk</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAIEstimate}
                    disabled={estimating}
                    className="px-3 py-1.5 rounded-xl bg-accent text-accent-foreground text-[10px] font-bold flex items-center gap-1.5 hover:opacity-90 active:scale-95 disabled:opacity-50"
                  >
                  {estimating ? (
                    <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Estimate Task Attributes</span>
                    </>
                  )}
                </button>
              </div>
              </div>

              {task.aiEstimates ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-black/[0.01] dark:bg-white/[0.01] border border-black/5 dark:border-white/5 p-4 rounded-xl">
                  
                  {/* Scores columns */}
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between text-[9px] text-muted-foreground uppercase font-bold">
                      <span>Priority Score</span>
                      <span className="text-accent">{task.aiEstimates.priorityScore}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-black/5 dark:bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full bg-accent" style={{ width: `${task.aiEstimates.priorityScore}%` }} />
                    </div>

                    <div className="flex justify-between text-[9px] text-muted-foreground uppercase font-bold">
                      <span>Execution Risk</span>
                      <span className="text-accent">{task.aiEstimates.riskScore}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-black/5 dark:bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full bg-accent" style={{ width: `${task.aiEstimates.riskScore}%` }} />
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between text-[9px] text-muted-foreground uppercase font-bold">
                      <span>Urgency</span>
                      <span className="text-accent">{task.aiEstimates.urgency}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-black/5 dark:bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full bg-accent" style={{ width: `${task.aiEstimates.urgency}%` }} />
                    </div>

                    <div className="flex justify-between text-[9px] text-muted-foreground uppercase font-bold">
                      <span>Importance</span>
                      <span className="text-accent">{task.aiEstimates.importance}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-black/5 dark:bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full bg-accent" style={{ width: `${task.aiEstimates.importance}%` }} />
                    </div>
                  </div>

                  {/* Recommendations */}
                  <div className="space-y-1.5 text-xs border-t sm:border-t-0 sm:border-l border-black/5 dark:border-white/5 pt-2 sm:pt-0 sm:pl-4">
                    <div className="text-[9px] font-bold text-muted-foreground uppercase">AI Recommended bounds</div>
                    <div className="flex justify-between text-[11px] font-semibold text-foreground">
                      <span>Difficulty:</span>
                      <span className="capitalize">{task.aiEstimates.difficulty}</span>
                    </div>
                    <div className="flex justify-between text-[11px] font-semibold text-foreground">
                      <span>Hours needed:</span>
                      <span>{task.aiEstimates.timeNeeded} hrs</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (task.aiEstimates) {
                          setDifficulty(task.aiEstimates.difficulty);
                          setEstimatedDuration(task.aiEstimates.timeNeeded);
                        }
                      }}
                      className="text-[9px] font-bold uppercase text-accent hover:underline flex items-center gap-0.5 mt-2"
                    >
                      <span>Apply AI bounds</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>

                </div>
              ) : (
                <p className="text-[10px] text-muted-foreground italic">
                  Run the Gemini Task Estimator to auto-calculate complexity, priority score, risk, urgency, and importance.
                </p>
              )}
            </div>
          )}

        </div>

        <AnimatePresence>
          {task && riskDrawerOpen && (
            <TaskRiskDrawer
              task={task}
              isOpen={riskDrawerOpen}
              onClose={() => setRiskDrawerOpen(false)}
              onTaskUpdated={(updatedTask) => {
                setTitle(updatedTask.title);
                setPriority(updatedTask.priority);
                setDeadline(updatedTask.deadline.split('T')[0]);
                setChecklist(updatedTask.checklist || []);
                setSubtasks(updatedTask.subtasks || []);
              }}
            />
          )}
        </AnimatePresence>

        {/* Footer Actions */}
        <div className="p-4 border-t border-black/5 dark:border-white/5 bg-black/[0.01] dark:bg-white/[0.01] flex justify-between gap-3">
          {task ? (
            <button
              type="button"
              onClick={handleDelete}
              className="px-4 py-2 rounded-xl border border-rose-500/20 bg-rose-500/5 hover:bg-rose-500/10 text-rose-500 text-xs font-semibold active:scale-[0.98] transition-all"
            >
              Delete Task
            </button>
          ) : (
            <div />
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-black/10 dark:border-white/10 text-muted-foreground text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 active:scale-[0.98] transition-all"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 rounded-xl bg-accent text-accent-foreground text-xs font-semibold hover:opacity-90 active:scale-[0.98] transition-all"
            >
              {task ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </div>

      </motion.div>
    </div>
  );
}

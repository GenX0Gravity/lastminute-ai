'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CheckSquare, Clock, AlertCircle, ArrowRight, ShieldAlert, 
  ChevronRight, Calendar, User, Tag, Eye, Trash2, ArrowLeft, ArrowUpRight
} from 'lucide-react';
import { Task, TaskStatus, TaskPriority } from '../../../core/entities/task';
import { GlassCard } from '../glass/glass-card';

interface ViewProps {
  tasks: Task[];
  onSelectTask: (task: Task) => void;
  onUpdateStatus: (taskId: string, newStatus: TaskStatus) => void;
  onDeleteTask: (taskId: string) => void;
}

const PRIORITY_COLOR: Record<TaskPriority, string> = {
  high: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
  medium: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
  low: 'bg-slate-500/10 text-slate-500 border-slate-500/20',
};

/* ==========================================================================
   1. KANBAN VIEW
   ========================================================================== */
export function KanbanView({ tasks, onSelectTask, onUpdateStatus, onDeleteTask }: ViewProps) {
  const COLUMNS: { id: TaskStatus; label: string; bg: string; border: string; text: string }[] = [
    { id: 'todo', label: 'To Do', bg: 'bg-slate-500/5', border: 'border-slate-500/10', text: 'text-slate-600 dark:text-slate-400' },
    { id: 'in_progress', label: 'In Progress', bg: 'bg-blue-500/5', border: 'border-blue-500/10', text: 'text-blue-600 dark:text-blue-400' },
    { id: 'blocked', label: 'Blocked', bg: 'bg-rose-500/5', border: 'border-rose-500/10', text: 'text-rose-500' },
    { id: 'completed', label: 'Completed', bg: 'bg-emerald-500/5', border: 'border-emerald-500/10', text: 'text-emerald-500' },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
      {COLUMNS.map((col) => {
        const columnTasks = tasks.filter((t) => t.status === col.id);
        
        return (
          <div key={col.id} className={`glass-panel p-4 rounded-2xl border ${col.border} ${col.bg} flex flex-col min-h-[400px] text-left`}>
            {/* Column Header */}
            <div className="flex items-center justify-between pb-3 border-b border-black/5 dark:border-white/5 mb-3.5">
              <span className={`text-xs font-bold uppercase tracking-wider ${col.text}`}>
                {col.label}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/5 text-muted-foreground">
                {columnTasks.length}
              </span>
            </div>

            {/* Task list inside column */}
            <div className="flex-1 space-y-3 overflow-y-auto max-h-[450px] pr-0.5">
              <AnimatePresence mode="popLayout">
                {columnTasks.map((t) => (
                  <motion.div
                    key={t.id}
                    layoutId={`task-card-${t.id}`}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                  >
                    <GlassCard
                      onClick={() => onSelectTask(t)}
                      className="p-4 border border-black/10 dark:border-white/10 hover:border-black/20 dark:hover:border-white/20 hover:bg-black/[0.01] dark:hover:bg-white/[0.01] cursor-pointer space-y-3.5 flex flex-col justify-between"
                    >
                      {/* Priority Tag */}
                      <div className="flex justify-between items-start gap-1">
                        <span className={`inline-block px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider border ${PRIORITY_COLOR[t.priority]}`}>
                          {t.priority}
                        </span>

                        {/* Status Mover Dropdown options */}
                        <div className="flex items-center gap-1">
                          <select
                            value={t.status}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => onUpdateStatus(t.id, e.target.value as TaskStatus)}
                            className="text-[9px] font-semibold bg-black/5 dark:bg-white/10 rounded px-1.5 py-0.5 border border-transparent focus:outline-none"
                          >
                            <option value="todo">To Do</option>
                            <option value="in_progress">Doing</option>
                            <option value="blocked">Blocked</option>
                            <option value="completed">Done</option>
                          </select>
                        </div>
                      </div>

                      {/* Title & Stats */}
                      <div className="space-y-1">
                        <h4 className="text-xs font-bold leading-tight line-clamp-1">{t.title}</h4>
                        <p className="text-[10px] text-muted-foreground line-clamp-2 leading-relaxed">{t.description}</p>
                      </div>

                      {/* Checklist Progress */}
                      {t.checklist.length > 0 && (
                        <div className="space-y-1">
                          <div className="flex justify-between text-[9px] text-muted-foreground font-semibold">
                            <span>Checklist Progress</span>
                            <span>{t.completionPercent}%</span>
                          </div>
                          <div className="h-1 w-full bg-black/5 dark:bg-white/5 rounded-full overflow-hidden">
                            <div className="h-full bg-accent" style={{ width: `${t.completionPercent}%` }} />
                          </div>
                        </div>
                      )}

                      {/* Footer Row */}
                      <div className="flex justify-between items-center pt-2 border-t border-black/5 dark:border-white/5 text-[9px] text-muted-foreground font-semibold">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-accent" />
                          {new Date(t.deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </span>
                        
                        {t.aiEstimates && (
                          <span className="inline-flex items-center gap-0.5 text-accent">
                            AI Urgency: {t.aiEstimates.urgency}
                          </span>
                        )}
                      </div>
                    </GlassCard>
                  </motion.div>
                ))}
              </AnimatePresence>

              {columnTasks.length === 0 && (
                <div className="text-center p-6 border border-dashed border-black/10 dark:border-white/10 rounded-2xl text-[10px] text-muted-foreground py-12">
                  No tasks here
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ==========================================================================
   2. TIMELINE VIEW (Gantt Chart)
   ========================================================================== */
export function TimelineView({ tasks, onSelectTask, onDeleteTask }: ViewProps) {
  if (tasks.length === 0) {
    return (
      <div className="text-center p-12 border border-dashed border-black/10 dark:border-white/10 rounded-2xl text-xs text-muted-foreground">
        No tasks to display in Gantt Timeline.
      </div>
    );
  }

  // Find range of dates (creation to furthest deadline)
  const sortedTasks = [...tasks].sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());
  const maxDeadline = new Date(sortedTasks[sortedTasks.length - 1].deadline);
  
  // Display a 2-week block from today
  const timeScaleDays = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return d;
  });

  return (
    <GlassCard className="border border-black/10 dark:border-white/10 p-6 overflow-x-auto text-left">
      <div className="min-w-[650px] space-y-4">
        {/* Header timeline ruler */}
        <div className="flex border-b border-black/5 dark:border-white/5 pb-2.5">
          <div className="w-48 text-xs font-bold text-muted-foreground uppercase tracking-widest shrink-0">Tasks</div>
          <div className="flex-1 flex justify-between">
            {timeScaleDays.map((day, idx) => (
              <div key={idx} className="flex-1 text-center flex flex-col items-center">
                <span className="text-[9px] font-bold text-muted-foreground uppercase">{day.toLocaleDateString(undefined, { weekday: 'narrow' })}</span>
                <span className="text-[10px] font-extrabold mt-0.5">{day.getDate()}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Task Gantt Tracks */}
        <div className="space-y-3.5">
          {tasks.map((task) => {
            const created = new Date(task.createdAt);
            const deadline = new Date(task.deadline);
            const today = new Date();

            // Calculate start and end offsets relative to our 14-day window
            const windowStart = today.getTime();
            const windowEnd = today.getTime() + 14 * 24 * 60 * 60 * 1000;

            const taskStart = Math.max(windowStart, created.getTime());
            const taskEnd = Math.max(windowStart, Math.min(windowEnd, deadline.getTime()));

            const startPercent = ((taskStart - windowStart) / (windowEnd - windowStart)) * 100;
            const endPercent = ((taskEnd - windowStart) / (windowEnd - windowStart)) * 100;
            const widthPercent = Math.max(8, endPercent - startPercent);

            return (
              <div key={task.id} className="flex items-center group py-1 border-b border-black/[0.02] dark:border-white/[0.02]">
                {/* Left title side */}
                <div 
                  onClick={() => onSelectTask(task)}
                  className="w-48 shrink-0 flex flex-col text-left cursor-pointer hover:opacity-85"
                >
                  <span className="text-xs font-semibold text-foreground truncate max-w-[170px]">
                    {task.title}
                  </span>
                  <span className="text-[9px] text-muted-foreground">
                    Estimated: {task.estimatedDuration}h
                  </span>
                </div>

                {/* Right Gantt Bar */}
                <div className="flex-1 relative h-6 bg-black/[0.01] dark:bg-white/[0.01] rounded-lg">
                  <motion.div
                    onClick={() => onSelectTask(task)}
                    className="absolute h-full bg-accent/25 hover:bg-accent/40 border border-accent/20 rounded-md cursor-pointer flex items-center justify-between px-2 text-[9px] font-semibold text-accent overflow-hidden"
                    style={{ left: `${startPercent}%`, width: `${widthPercent}%` }}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.5 }}
                  >
                    <span className="truncate">{task.completionPercent}%</span>
                    <span className="text-[7px] shrink-0 font-bold ml-1 uppercase">{task.status}</span>
                  </motion.div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </GlassCard>
  );
}

/* ==========================================================================
   3. CALENDAR VIEW (Monthly Grid)
   ========================================================================== */
export function CalendarView({ tasks, onSelectTask }: ViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Days in month calculation
  const firstDayIndex = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();

  const daysGrid = Array.from({ length: 42 }, (_, i) => {
    const dayNumber = i - firstDayIndex + 1;
    if (dayNumber > 0 && dayNumber <= totalDays) {
      const d = new Date(year, month, dayNumber);
      return d;
    }
    return null;
  });

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  return (
    <GlassCard className="border border-black/10 dark:border-white/10 p-6 flex flex-col h-full text-left">
      {/* Navigator header */}
      <div className="flex items-center justify-between pb-4 border-b border-black/5 dark:border-white/5 mb-4">
        <h3 className="text-sm font-bold tracking-tight text-foreground">
          {currentDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
        </h3>
        <div className="flex gap-2">
          <button 
            onClick={handlePrevMonth}
            className="p-1 rounded bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 text-muted-foreground hover:text-foreground text-xs"
          >
            Prev
          </button>
          <button 
            onClick={handleNextMonth}
            className="p-1 rounded bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 text-muted-foreground hover:text-foreground text-xs"
          >
            Next
          </button>
        </div>
      </div>

      {/* Grid calendar */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {/* Days Name Header */}
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((name) => (
          <div key={name} className="py-2 text-[9px] font-bold text-muted-foreground uppercase tracking-widest">
            {name}
          </div>
        ))}

        {/* Days cells */}
        {daysGrid.map((day, idx) => {
          if (!day) return <div key={idx} className="aspect-square bg-black/[0.01] dark:bg-white/[0.01] rounded-lg opacity-20" />;

          const dayDateStr = day.toISOString().split('T')[0];
          const dayTasks = tasks.filter((t) => t.deadline.split('T')[0] === dayDateStr);

          const isToday = day.toDateString() === new Date().toDateString();

          return (
            <div
              key={idx}
              className={`aspect-square p-1.5 border border-black/5 dark:border-white/5 rounded-xl text-left flex flex-col justify-between group hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors relative ${
                isToday ? 'bg-accent/5 border-accent/20' : ''
              }`}
            >
              {/* Day number */}
              <span className={`text-[10px] font-extrabold ${isToday ? 'text-accent' : 'text-muted-foreground'}`}>
                {day.getDate()}
              </span>

              {/* Deadline indicators */}
              <div className="flex flex-wrap gap-1 max-h-5 overflow-hidden">
                {dayTasks.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => onSelectTask(t)}
                    className="w-1.5 h-1.5 rounded-full bg-accent cursor-pointer"
                    title={t.title}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </GlassCard>
  );
}

/* ==========================================================================
   4. LIST VIEW (Notion Spreadsheet style)
   ========================================================================== */
export function ListView({ tasks, onSelectTask, onUpdateStatus, onDeleteTask }: ViewProps) {
  if (tasks.length === 0) {
    return (
      <div className="text-center p-12 border border-dashed border-black/10 dark:border-white/10 rounded-2xl text-xs text-muted-foreground">
        No tasks created yet. Use "+ Add Task" to populate the workspace.
      </div>
    );
  }

  return (
    <GlassCard className="border border-black/10 dark:border-white/10 overflow-hidden text-left p-0">
      <div className="overflow-x-auto w-full">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b border-black/5 dark:border-white/5 bg-black/[0.01] dark:bg-white/[0.01] text-muted-foreground font-bold tracking-wide uppercase text-[9px]">
              <th className="px-5 py-3">Task Title</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Priority</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Progress</th>
              <th className="px-4 py-3">AI Urgency</th>
              <th className="px-4 py-3">Deadline</th>
              <th className="px-4 py-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5 dark:divide-white/5">
            {tasks.map((task) => {
              const isOverdue = new Date(task.deadline).getTime() < new Date().getTime() && task.status !== 'completed';

              return (
                <tr key={task.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.01] transition-colors font-medium">
                  {/* Title */}
                  <td className="px-5 py-3.5 flex flex-col text-left">
                    <span 
                      onClick={() => onSelectTask(task)}
                      className="font-bold text-foreground hover:text-accent cursor-pointer truncate max-w-[200px]"
                    >
                      {task.title}
                    </span>
                    <span className="text-[9px] text-muted-foreground line-clamp-1 max-w-[200px]">
                      {task.description || 'No notes.'}
                    </span>
                  </td>

                  {/* Status Dropdown */}
                  <td className="px-4 py-3.5">
                    <select
                      value={task.status}
                      onChange={(e) => onUpdateStatus(task.id, e.target.value as TaskStatus)}
                      className="bg-black/5 dark:bg-white/10 rounded px-2 py-0.5 font-semibold focus:outline-none"
                    >
                      <option value="todo">To Do</option>
                      <option value="in_progress">Doing</option>
                      <option value="blocked">Blocked</option>
                      <option value="completed">Done</option>
                    </select>
                  </td>

                  {/* Priority */}
                  <td className="px-4 py-3.5">
                    <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider border ${PRIORITY_COLOR[task.priority]}`}>
                      {task.priority}
                    </span>
                  </td>

                  {/* Category */}
                  <td className="px-4 py-3.5">
                    <span className="px-2 py-0.5 rounded bg-black/5 dark:bg-white/5 font-semibold text-muted-foreground text-[10px]">
                      {task.category || 'General'}
                    </span>
                  </td>

                  {/* Progress bar */}
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-16 bg-black/5 dark:bg-white/5 rounded-full overflow-hidden shrink-0">
                        <div className="h-full bg-accent" style={{ width: `${task.completionPercent}%` }} />
                      </div>
                      <span className="text-[10px] text-muted-foreground shrink-0">{task.completionPercent}%</span>
                    </div>
                  </td>

                  {/* AI Urgency */}
                  <td className="px-4 py-3.5 font-bold text-accent">
                    {task.aiEstimates ? `${task.aiEstimates.urgency}/100` : 'N/A'}
                  </td>

                  {/* Deadline */}
                  <td className="px-4 py-3.5">
                    <span className={`flex items-center gap-1.5 font-semibold text-[10px] ${isOverdue ? 'text-rose-500 animate-pulse' : 'text-foreground'}`}>
                      {isOverdue && <AlertCircle className="w-3.5 h-3.5" />}
                      {new Date(task.deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3.5 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => onSelectTask(task)}
                        className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground hover:text-foreground transition-colors"
                        title="View details"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteTask(task.id)}
                        className="p-1 rounded hover:bg-rose-500/10 text-muted-foreground hover:text-rose-500 transition-colors"
                        title="Delete task"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </GlassCard>
  );
}

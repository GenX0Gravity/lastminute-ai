'use client';

import React, { useState } from 'react';
import { 
  Plus, Search, Filter, LayoutGrid, Calendar, Kanban, ListCollapse, GanttChart, BrainCircuit
} from 'lucide-react';
import { useAuthStore } from '../../../application/stores/use-auth-store';
import { useTasks, useUpdateTask } from '../../../application/hooks/use-tasks-query';
import { useCommitments } from '../../../application/hooks/use-commitments-query';
import { Task, TaskStatus } from '../../../core/entities/task';
import { KanbanView, TimelineView, CalendarView, ListView } from './task-views';
import { PrioritizationEngine } from './prioritization-engine';
import { TaskDetailModal } from './task-detail-modal';
import { GlassCard } from '../glass/glass-card';

type ViewMode = 'kanban' | 'timeline' | 'calendar' | 'list' | 'matrix';

export function TaskWorkspace() {
  const { user } = useAuthStore();
  const { data: tasks = [], isLoading } = useTasks(user?.uid);
  const { data: commitments = [] } = useCommitments(user?.uid);
  const updateMutation = useUpdateTask();

  // Navigation states
  const [viewMode, setViewMode] = useState<ViewMode>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Modal editor states
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (!user) return null;

  const handleUpdateStatus = (taskId: string, newStatus: TaskStatus) => {
    updateMutation.mutate({
      userId: user.uid,
      taskId,
      updates: { status: newStatus },
    });
  };

  const handleSelectTask = (task: Task) => {
    setSelectedTask(task);
    setIsModalOpen(true);
  };

  const handleAddNewTaskClick = () => {
    setSelectedTask(null);
    setIsModalOpen(true);
  };

  // 1. Gather all unique categories for the filters dropdown
  const categories = Array.from(new Set(tasks.map((t) => t.category).filter(Boolean)));

  // 2. Filter tasks based on Search Query and Category
  const filteredTasks = tasks.filter((t) => {
    const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          t.description.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = categoryFilter === 'all' || t.category === categoryFilter;
    
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      
      {/* Search, Filter and View Toggle Header */}
      <GlassCard className="border border-black/10 dark:border-white/10 p-4 flex flex-col sm:flex-row justify-between items-center gap-4 text-left">
        
        {/* Left Side: Search & Filter */}
        <div className="flex flex-col sm:flex-row w-full sm:w-auto items-center gap-3">
          <div className="relative w-full sm:w-60">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks..."
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-accent text-xs"
            />
          </div>

          <div className="relative w-full sm:w-44 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Filter className="w-4 h-4 shrink-0 text-accent" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 rounded-xl px-2.5 py-2 font-semibold text-foreground focus:outline-none"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Right Side: View modes & Add Task */}
        <div className="flex w-full sm:w-auto items-center justify-between sm:justify-end gap-4">
          
          {/* Segmented control view toggles */}
          <div className="flex p-0.5 rounded-lg bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 text-[10px] font-bold">
            <button
              onClick={() => setViewMode('kanban')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md transition-all ${
                viewMode === 'kanban' ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
              }`}
              title="Kanban Board"
            >
              <Kanban className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Kanban</span>
            </button>

            <button
              onClick={() => setViewMode('timeline')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md transition-all ${
                viewMode === 'timeline' ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
              }`}
              title="Timeline (Gantt)"
            >
              <GanttChart className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Timeline</span>
            </button>

            <button
              onClick={() => setViewMode('calendar')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md transition-all ${
                viewMode === 'calendar' ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
              }`}
              title="Monthly Calendar"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Calendar</span>
            </button>

            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md transition-all ${
                viewMode === 'list' ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
              }`}
              title="Spreadsheet List"
            >
              <ListCollapse className="w-3.5 h-3.5" />
              <span className="hidden md:inline">List</span>
            </button>

            <button
              onClick={() => setViewMode('matrix')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md transition-all ${
                viewMode === 'matrix' ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
              }`}
              title="Prioritization Matrix"
            >
              <BrainCircuit className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Matrix</span>
            </button>
          </div>

          <button
            onClick={handleAddNewTaskClick}
            className="flex items-center gap-1 px-3 py-2 rounded-xl bg-accent text-accent-foreground text-xs font-semibold hover:opacity-90 active:scale-95 transition-all shadow-sm shadow-accent/25"
          >
            <Plus className="w-4 h-4" />
            <span>Add Task</span>
          </button>

        </div>

      </GlassCard>

      {/* Render Workspace Views */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-20 min-h-[300px]">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest mt-3">Loading tasks...</span>
        </div>
      ) : (
        <div className="transition-all duration-300">
          {viewMode === 'kanban' && (
            <KanbanView
              tasks={filteredTasks}
              onSelectTask={handleSelectTask}
              onUpdateStatus={handleUpdateStatus}
              onDeleteTask={() => {}}
            />
          )}

          {viewMode === 'timeline' && (
            <TimelineView
              tasks={filteredTasks}
              onSelectTask={handleSelectTask}
              onUpdateStatus={handleUpdateStatus}
              onDeleteTask={() => {}}
            />
          )}

          {viewMode === 'calendar' && (
            <CalendarView
              tasks={filteredTasks}
              onSelectTask={handleSelectTask}
              onUpdateStatus={handleUpdateStatus}
              onDeleteTask={() => {}}
            />
          )}

          {viewMode === 'list' && (
            <ListView
              tasks={filteredTasks}
              onSelectTask={handleSelectTask}
              onUpdateStatus={handleUpdateStatus}
              onDeleteTask={() => {}}
            />
          )}

          {viewMode === 'matrix' && (
            <PrioritizationEngine
              tasks={filteredTasks}
              commitments={commitments}
              user={user}
              onSelectTask={handleSelectTask}
            />
          )}
        </div>
      )}

      {/* Floating Detailed editor drawer/modal */}
      <TaskDetailModal
        userId={user.uid}
        task={selectedTask}
        allTasks={tasks}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />

    </div>
  );
}

export type TaskStatus = 'todo' | 'in_progress' | 'blocked' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskDifficulty = 'easy' | 'medium' | 'hard';
export type TaskEnergy = 'low' | 'medium' | 'high';
export type TaskRecurring = 'none' | 'daily' | 'weekly' | 'monthly';

export interface TaskChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface SubtaskItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface AIEstimates {
  difficulty: TaskDifficulty;
  timeNeeded: number; // in hours
  priorityScore: number; // 1 to 100
  riskScore: number; // 1 to 100 (risk of missing deadline)
  urgency: number; // 1 to 100
  importance: number; // 1 to 100
  quadrant?: 'q1' | 'q2' | 'q3' | 'q4'; // AI Eisenhower Matrix quadrant
  reasoning?: string; // AI prioritization explanation
}

export interface Task {
  id: string;
  userId: string;
  parentCommitmentId?: string; // Optional parent commitment association
  title: string;
  description: string;
  deadline: string; // ISO date string
  priority: TaskPriority;
  status: TaskStatus;
  
  // Durations
  estimatedDuration: number; // hours
  actualDuration: number; // hours
  
  // Categorization
  category: string; // e.g. Work, Study, Health
  tags: string[];
  
  // Personal bounds
  energyLevel: TaskEnergy;
  difficulty: TaskDifficulty;
  
  // Features
  dependencies: string[]; // List of task IDs this task depends on
  recurring: TaskRecurring;
  attachments: string[]; // List of attachment file names or URLs
  notes: string;
  
  // Checklists & Subtasks
  checklist: TaskChecklistItem[];
  subtasks: SubtaskItem[];
  completionPercent: number;

  // AI Estimates
  aiEstimates?: AIEstimates;
  
  createdAt: string; // ISO date string
  updatedAt: string; // ISO date string
}

export interface ActionPlanStep {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed';
  dueDate: string; // ISO date string
  estimatedHours: number;
  completedAt?: string; // ISO date string
}

export interface ActionPlan {
  id: string;
  commitmentId: string;
  steps: ActionPlanStep[];
  analysis: string; // AI generated context of how to tackle this commitment
  updatedAt: string; // ISO date string
}

import { ActionPlan } from './action-plan';

export type CommitmentType = 'exam' | 'assignment' | 'bill_payment' | 'meeting' | 'interview' | 'other';
export type CommitmentPriority = 'low' | 'medium' | 'high';
export type CommitmentStatus = 'pending' | 'completed' | 'overdue';

export interface Commitment {
  id: string;
  title: string;
  description: string;
  type: CommitmentType;
  deadline: string; // ISO date string
  priority: CommitmentPriority;
  status: CommitmentStatus;
  userId: string;
  actionPlan?: ActionPlan;
  calendarEventId?: string; // Associated Google Calendar Event ID
  taskId?: string; // Associated Google Task ID
  createdAt: string; // ISO date string
  updatedAt: string; // ISO date string
}

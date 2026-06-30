import { Commitment } from '../entities/commitment';
import { ActionPlan } from '../entities/action-plan';
import { Task } from '../entities/task';

export interface IAIPlanner {
  generateActionPlan(commitment: Commitment): Promise<ActionPlan>;
  estimateTaskAttributes(task: Task): Promise<Partial<Task>>;
}

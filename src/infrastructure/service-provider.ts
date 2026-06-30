import { ICommitmentRepository } from '../core/repositories/commitment-repository.interface';
import { IAIPlanner } from '../core/repositories/ai-planner.interface';
import { IGoogleSyncService } from '../core/repositories/google-sync.interface';
import { ITaskRepository } from '../core/repositories/task-repository.interface';
import { FirestoreCommitmentRepository } from './firebase/firestore-commitment-repository';
import { FirestoreTaskRepository } from './firebase/firestore-task-repository';
import { MockCommitmentRepository, MockAIPlanner, MockGoogleSyncService, MockTaskRepository } from './mocks/mock-repositories';
import { GoogleSyncService } from './google/google-api-client';
import { isFirebaseConfigured } from './firebase/firebase-client';
import { Commitment } from '../core/entities/commitment';
import { ActionPlan } from '../core/entities/action-plan';
import { Task } from '../core/entities/task';

// Client-side AI Planner that calls Next.js API endpoints, falling back to local simulation if offline
class ClientAIPlanner implements IAIPlanner {
  private mockPlanner = new MockAIPlanner();

  async generateActionPlan(commitment: Commitment): Promise<ActionPlan> {
    try {
      const response = await fetch('/api/ai/plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ commitment }),
      });

      if (!response.ok) {
        throw new Error('API server failed');
      }

      return await response.json();
    } catch (error) {
      console.warn('Live AI Planner API failed or not configured. Falling back to local AI simulation.', error);
      return this.mockPlanner.generateActionPlan(commitment);
    }
  }

  async estimateTaskAttributes(task: Task): Promise<Partial<Task>> {
    try {
      const response = await fetch('/api/ai/estimate-task', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ task }),
      });

      if (!response.ok) {
        throw new Error('API server failed');
      }

      return await response.json();
    } catch (error) {
      console.warn('Live AI Task Estimator failed. Falling back to local rules-based simulation.', error);
      return this.mockPlanner.estimateTaskAttributes(task);
    }
  }
}

// Instantiate repositories based on environment availability
export const commitmentRepository: ICommitmentRepository = isFirebaseConfigured
  ? new FirestoreCommitmentRepository()
  : new MockCommitmentRepository();

export const taskRepository: ITaskRepository = isFirebaseConfigured
  ? new FirestoreTaskRepository()
  : new MockTaskRepository();

export const aiPlanner: IAIPlanner = new ClientAIPlanner();

export const googleSyncService: IGoogleSyncService = isFirebaseConfigured
  ? new GoogleSyncService()
  : new MockGoogleSyncService();

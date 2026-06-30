import { Commitment } from '../entities/commitment';

export interface ICommitmentRepository {
  getCommitments(userId: string): Promise<Commitment[]>;
  
  createCommitment(
    userId: string, 
    commitment: Omit<Commitment, 'id' | 'createdAt' | 'updatedAt' | 'userId'>
  ): Promise<Commitment>;
  
  updateCommitment(
    userId: string, 
    commitmentId: string, 
    updates: Partial<Commitment>
  ): Promise<Commitment>;
  
  deleteCommitment(userId: string, commitmentId: string): Promise<void>;
  
  updateActionPlanStep(
    userId: string,
    commitmentId: string,
    stepId: string,
    status: 'pending' | 'in_progress' | 'completed'
  ): Promise<Commitment>;
}

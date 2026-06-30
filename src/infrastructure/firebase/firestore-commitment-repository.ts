import { 
  collection, 
  doc, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where,
  getDoc
} from 'firebase/firestore';
import { db } from './firebase-client';
import { ICommitmentRepository } from '../../core/repositories/commitment-repository.interface';
import { Commitment } from '../../core/entities/commitment';

export class FirestoreCommitmentRepository implements ICommitmentRepository {
  private getCollection() {
    if (!db) {
      throw new Error('Firestore database is not initialized. Check your environment variables.');
    }
    return collection(db, 'commitments');
  }

  async getCommitments(userId: string): Promise<Commitment[]> {
    const q = query(this.getCollection(), where('userId', '==', userId));
    const querySnapshot = await getDocs(q);
    const commitments: Commitment[] = [];
    
    querySnapshot.forEach((doc) => {
      commitments.push({
        id: doc.id,
        ...doc.data()
      } as Commitment);
    });

    // Sort by deadline ascending
    return commitments.sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());
  }

  async createCommitment(
    userId: string,
    commitment: Omit<Commitment, 'id' | 'createdAt' | 'updatedAt' | 'userId'>
  ): Promise<Commitment> {
    const coll = this.getCollection();
    const newDoc = {
      ...commitment,
      userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    const docRef = await addDoc(coll, newDoc);
    
    return {
      id: docRef.id,
      ...newDoc
    } as Commitment;
  }

  async updateCommitment(
    userId: string,
    commitmentId: string,
    updates: Partial<Commitment>
  ): Promise<Commitment> {
    const docRef = doc(this.getCollection(), commitmentId);
    const changeData = {
      ...updates,
      updatedAt: new Date().toISOString()
    };
    
    await updateDoc(docRef, changeData);
    
    // Fetch updated document to return full state
    const snapshot = await getDoc(docRef);
    if (!snapshot.exists()) {
      throw new Error('Document does not exist');
    }
    
    return {
      id: snapshot.id,
      ...snapshot.data()
    } as Commitment;
  }

  async deleteCommitment(userId: string, commitmentId: string): Promise<void> {
    const docRef = doc(this.getCollection(), commitmentId);
    await deleteDoc(docRef);
  }

  async updateActionPlanStep(
    userId: string,
    commitmentId: string,
    stepId: string,
    status: 'pending' | 'in_progress' | 'completed'
  ): Promise<Commitment> {
    const docRef = doc(this.getCollection(), commitmentId);
    
    const snapshot = await getDoc(docRef);
    if (!snapshot.exists()) {
      throw new Error('Commitment not found');
    }
    
    const commitment = snapshot.data() as Commitment;
    if (!commitment.actionPlan) {
      throw new Error('Action plan does not exist on this commitment');
    }

    const updatedSteps = commitment.actionPlan.steps.map((step) => {
      if (step.id === stepId) {
        return {
          ...step,
          status,
          completedAt: status === 'completed' ? new Date().toISOString() : undefined,
        };
      }
      return step;
    });

    const updatedActionPlan = {
      ...commitment.actionPlan,
      steps: updatedSteps,
      updatedAt: new Date().toISOString()
    };

    await updateDoc(docRef, {
      actionPlan: updatedActionPlan,
      updatedAt: new Date().toISOString()
    });

    return {
      ...commitment,
      id: snapshot.id,
      actionPlan: updatedActionPlan,
      updatedAt: new Date().toISOString()
    };
  }
}

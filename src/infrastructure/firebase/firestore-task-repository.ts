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
import { ITaskRepository } from '../../core/repositories/task-repository.interface';
import { Task } from '../../core/entities/task';

export class FirestoreTaskRepository implements ITaskRepository {
  private getCollection() {
    if (!db) {
      throw new Error('Firestore database is not initialized. Check your environment variables.');
    }
    return collection(db, 'tasks');
  }

  async getTasks(userId: string): Promise<Task[]> {
    const q = query(this.getCollection(), where('userId', '==', userId));
    const querySnapshot = await getDocs(q);
    const tasks: Task[] = [];
    
    querySnapshot.forEach((doc) => {
      tasks.push({
        id: doc.id,
        ...doc.data()
      } as Task);
    });

    // Sort by deadline ascending
    return tasks.sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());
  }

  async createTask(
    userId: string,
    task: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'userId'>
  ): Promise<Task> {
    const coll = this.getCollection();
    const newDoc = {
      ...task,
      userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    const docRef = await addDoc(coll, newDoc);
    
    return {
      id: docRef.id,
      ...newDoc
    } as Task;
  }

  async updateTask(
    userId: string,
    taskId: string,
    updates: Partial<Task>
  ): Promise<Task> {
    const docRef = doc(this.getCollection(), taskId);
    const changeData = {
      ...updates,
      updatedAt: new Date().toISOString()
    };
    
    await updateDoc(docRef, changeData);
    
    const snapshot = await getDoc(docRef);
    if (!snapshot.exists()) {
      throw new Error('Document does not exist');
    }
    
    return {
      id: snapshot.id,
      ...snapshot.data()
    } as Task;
  }

  async deleteTask(userId: string, taskId: string): Promise<void> {
    const docRef = doc(this.getCollection(), taskId);
    await deleteDoc(docRef);
  }
}

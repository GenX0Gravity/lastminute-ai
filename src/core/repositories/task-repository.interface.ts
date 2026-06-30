import { Task } from '../entities/task';

export interface ITaskRepository {
  getTasks(userId: string): Promise<Task[]>;
  
  createTask(
    userId: string,
    task: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'userId'>
  ): Promise<Task>;
  
  updateTask(
    userId: string,
    taskId: string,
    updates: Partial<Task>
  ): Promise<Task>;
  
  deleteTask(userId: string, taskId: string): Promise<void>;
}

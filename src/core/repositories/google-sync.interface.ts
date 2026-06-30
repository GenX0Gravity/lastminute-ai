import { Commitment } from '../entities/commitment';

export interface IGoogleSyncService {
  syncToCalendar(userId: string, commitment: Commitment): Promise<string>;
  syncToTasks(userId: string, commitment: Commitment): Promise<string>;
  deleteCalendarEvent(userId: string, eventId: string): Promise<void>;
  deleteTask(userId: string, taskId: string): Promise<void>;
}

import { IGoogleSyncService } from '../../core/repositories/google-sync.interface';
import { Commitment } from '../../core/entities/commitment';

export class GoogleSyncService implements IGoogleSyncService {
  private getAccessToken(userId: string): string | null {
    if (typeof window === 'undefined') return null;
    // In a production environment, OAuth tokens would be stored in Firestore 
    // or session cookies. For local dev, we check session storage for mock sync tokens.
    return sessionStorage.getItem(`google_oauth_token_${userId}`);
  }

  async syncToCalendar(userId: string, commitment: Commitment): Promise<string> {
    const token = this.getAccessToken(userId);
    if (!token) {
      console.warn('Google Calendar sync skipped: No OAuth token found for user', userId);
      return `gcal-offline-${Math.random().toString(36).substr(2, 9)}`;
    }

    try {
      const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          summary: `[LastMinute AI] ${commitment.title}`,
          description: `${commitment.description}\n\nPlan structured by LastMinute AI.`,
          start: {
            dateTime: new Date(commitment.deadline).toISOString(),
          },
          end: {
            // Default event to 1 hour
            dateTime: new Date(new Date(commitment.deadline).getTime() + 60 * 60 * 1000).toISOString(),
          },
          reminders: {
            useDefault: false,
            overrides: [
              { method: 'popup', minutes: 30 },
              { method: 'email', minutes: 120 },
            ],
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Google Calendar API error: ${response.statusText}`);
      }

      const data = await response.json();
      return data.id;
    } catch (error) {
      console.error('Failed to sync to Google Calendar:', error);
      throw error;
    }
  }

  async syncToTasks(userId: string, commitment: Commitment): Promise<string> {
    const token = this.getAccessToken(userId);
    if (!token) {
      console.warn('Google Tasks sync skipped: No OAuth token found for user', userId);
      return `gtasks-offline-${Math.random().toString(36).substr(2, 9)}`;
    }

    try {
      // First, get or create the "LastMinute AI" task list
      // For simplicity, we sync to the default "@default" tasklist
      const response = await fetch('https://tasks.googleapis.com/v1/lists/@default/tasks', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: `[LastMinute AI] ${commitment.title}`,
          notes: commitment.description,
          due: new Date(commitment.deadline).toISOString(),
        }),
      });

      if (!response.ok) {
        throw new Error(`Google Tasks API error: ${response.statusText}`);
      }

      const data = await response.json();
      return data.id;
    } catch (error) {
      console.error('Failed to sync to Google Tasks:', error);
      throw error;
    }
  }

  async deleteCalendarEvent(userId: string, eventId: string): Promise<void> {
    const token = this.getAccessToken(userId);
    if (!token) return;

    try {
      await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    } catch (error) {
      console.error('Failed to delete Google Calendar event:', error);
    }
  }

  async deleteTask(userId: string, taskId: string): Promise<void> {
    const token = this.getAccessToken(userId);
    if (!token) return;

    try {
      await fetch(`https://tasks.googleapis.com/v1/lists/@default/tasks/${taskId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    } catch (error) {
      console.error('Failed to delete Google Task:', error);
    }
  }
}

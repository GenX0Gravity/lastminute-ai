import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { commitmentRepository, aiPlanner, googleSyncService } from '../../infrastructure/service-provider';
import { Commitment } from '../../core/entities/commitment';

// Key for React Query cache caching commitments
const COMMITMENTS_KEY = 'commitments';

export const useCommitments = (userId: string | undefined) => {
  return useQuery({
    queryKey: [COMMITMENTS_KEY, userId],
    queryFn: () => {
      if (!userId) return [];
      return commitmentRepository.getCommitments(userId);
    },
    enabled: !!userId,
  });
};

export const useCreateCommitment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      userId, 
      commitment,
      syncToGoogle = false 
    }: { 
      userId: string; 
      commitment: Omit<Commitment, 'id' | 'createdAt' | 'updatedAt' | 'userId'>;
      syncToGoogle?: boolean;
    }) => {
      // 1. Create the base commitment
      const newCommitment = await commitmentRepository.createCommitment(userId, commitment);
      
      // Update cache instantly so it displays on the screen
      queryClient.setQueryData([COMMITMENTS_KEY, userId], (old: Commitment[] | undefined) => {
        return old ? [...old, newCommitment] : [newCommitment];
      });

      // 2. Proactively generate the AI Action Plan in the background
      let planWithSteps;
      try {
        planWithSteps = await aiPlanner.generateActionPlan(newCommitment);
      } catch (err) {
        console.error('Proactive AI planning failed, plan will be empty:', err);
      }

      let updatedCommitment = newCommitment;
      if (planWithSteps) {
        updatedCommitment = await commitmentRepository.updateCommitment(userId, newCommitment.id, {
          actionPlan: planWithSteps,
        });
      }

      // 3. Proactively Sync with Google Calendar/Tasks if requested
      if (syncToGoogle) {
        try {
          const calId = await googleSyncService.syncToCalendar(userId, updatedCommitment);
          const taskId = await googleSyncService.syncToTasks(userId, updatedCommitment);
          
          updatedCommitment = await commitmentRepository.updateCommitment(userId, updatedCommitment.id, {
            calendarEventId: calId,
            taskId: taskId,
          });
        } catch (err) {
          console.error('Google Calendar/Tasks sync failed:', err);
        }
      }

      return updatedCommitment;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [COMMITMENTS_KEY, data.userId] });
    },
  });
};

export const useUpdateCommitment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      commitmentId,
      updates,
    }: {
      userId: string;
      commitmentId: string;
      updates: Partial<Commitment>;
    }) => {
      return await commitmentRepository.updateCommitment(userId, commitmentId, updates);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [COMMITMENTS_KEY, data.userId] });
    },
  });
};

export const useDeleteCommitment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, commitmentId }: { userId: string; commitmentId: string }) => {
      // Fetch commitment to see if it has Google sync records to clean up
      const commitments = await commitmentRepository.getCommitments(userId);
      const target = commitments.find((c) => c.id === commitmentId);
      
      if (target) {
        if (target.calendarEventId) {
          await googleSyncService.deleteCalendarEvent(userId, target.calendarEventId).catch(() => {});
        }
        if (target.taskId) {
          await googleSyncService.deleteTask(userId, target.taskId).catch(() => {});
        }
      }

      await commitmentRepository.deleteCommitment(userId, commitmentId);
      return { userId, commitmentId };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [COMMITMENTS_KEY, data.userId] });
    },
  });
};

export const useUpdateStepStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      commitmentId,
      stepId,
      status,
    }: {
      userId: string;
      commitmentId: string;
      stepId: string;
      status: 'pending' | 'in_progress' | 'completed';
    }) => {
      return await commitmentRepository.updateActionPlanStep(userId, commitmentId, stepId, status);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [COMMITMENTS_KEY, data.userId] });
    },
  });
};

export const useGenerateActionPlan = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, commitment }: { userId: string; commitment: Commitment }) => {
      const plan = await aiPlanner.generateActionPlan(commitment);
      return await commitmentRepository.updateCommitment(userId, commitment.id, {
        actionPlan: plan,
      });
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [COMMITMENTS_KEY, data.userId] });
    },
  });
};

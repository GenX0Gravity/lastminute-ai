import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { taskRepository, aiPlanner, googleSyncService } from '../../infrastructure/service-provider';
import { Task } from '../../core/entities/task';

const TASKS_KEY = 'tasks';

export const useTasks = (userId: string | undefined) => {
  return useQuery({
    queryKey: [TASKS_KEY, userId],
    queryFn: () => {
      if (!userId) return [];
      return taskRepository.getTasks(userId);
    },
    enabled: !!userId,
  });
};

export const useCreateTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      task,
    }: {
      userId: string;
      task: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'userId'>;
    }) => {
      return await taskRepository.createTask(userId, task);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [TASKS_KEY, data.userId] });
    },
  });
};

export const useUpdateTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      taskId,
      updates,
    }: {
      userId: string;
      taskId: string;
      updates: Partial<Task>;
    }) => {
      return await taskRepository.updateTask(userId, taskId, updates);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [TASKS_KEY, data.userId] });
    },
  });
};

export const useDeleteTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, taskId }: { userId: string; taskId: string }) => {
      await taskRepository.deleteTask(userId, taskId);
      return { userId, taskId };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [TASKS_KEY, data.userId] });
    },
  });
};

export const useEstimateTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, task }: { userId: string; task: Task }) => {
      // 1. Fetch AI estimates
      const estimates = await aiPlanner.estimateTaskAttributes(task);
      
      // 2. Update task in database
      return await taskRepository.updateTask(userId, task.id, estimates);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [TASKS_KEY, data.userId] });
    },
  });
};

export const usePrioritizeTasks = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      tasks,
      commitments,
      onboarding,
    }: {
      userId: string;
      tasks: Task[];
      commitments: any[];
      onboarding: any;
    }) => {
      // 1. Fetch AI Prioritization
      const response = await fetch('/api/ai/prioritize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tasks, commitments, onboarding }),
      });

      if (!response.ok) {
        throw new Error('Prioritization engine request failed');
      }

      const { prioritizedTasks } = await response.json();

      // 2. Bulk update each task with its priority quadrant & reasoning
      const updatePromises = prioritizedTasks.map(async (pt: any) => {
        const matchingTask = tasks.find((t) => t.id === pt.taskId);
        if (!matchingTask) return;

        const updatedEstimates = {
          ...(matchingTask.aiEstimates || { difficulty: 'medium', timeNeeded: 1 }),
          priorityScore: pt.priorityScore,
          urgency: pt.urgency,
          importance: pt.importance,
          riskScore: pt.riskScore,
          quadrant: pt.quadrant,
          reasoning: pt.reasoning,
        };

        return await taskRepository.updateTask(userId, pt.taskId, {
          aiEstimates: updatedEstimates,
        });
      });

      await Promise.all(updatePromises);
      return userId;
    },
    onSuccess: (userId) => {
      queryClient.invalidateQueries({ queryKey: [TASKS_KEY, userId] });
    },
  });
};

export const useGenerateDailySchedule = () => {
  return useMutation({
    mutationFn: async ({
      tasks,
      commitments,
      onboarding,
    }: {
      tasks: Task[];
      commitments: any[];
      onboarding: any;
    }) => {
      const response = await fetch('/api/ai/schedule', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tasks, commitments, onboarding }),
      });

      if (!response.ok) {
        throw new Error('Scheduler engine failed');
      }

      const { timeBlocks } = await response.json();
      return timeBlocks;
    },
  });
};

export const useSyncScheduleToGoogle = () => {
  return useMutation({
    mutationFn: async ({
      userId,
      timeBlocks,
    }: {
      userId: string;
      timeBlocks: any[];
    }) => {
      const workBlocks = timeBlocks.filter((b) => b.type === 'work_session');
      const syncPromises = workBlocks.map(async (block) => {
        const mockCommitment = {
          id: block.id,
          userId,
          title: block.title,
          description: block.reasoning,
          type: 'other' as const,
          deadline: new Date(new Date().setHours(block.endHour, block.endMin)).toISOString(),
          priority: 'medium' as const,
          status: 'pending' as const,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        return await googleSyncService.syncToCalendar(userId, mockCommitment);
      });

      return await Promise.all(syncPromises);
    },
  });
};

export const usePredictTaskRisk = () => {
  return useMutation({
    mutationFn: async ({
      task,
      commitments,
      onboarding,
    }: {
      task: Task;
      commitments: any[];
      onboarding: any;
    }) => {
      const response = await fetch('/api/ai/predict-risk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ task, commitments, onboarding }),
      });

      if (!response.ok) {
        throw new Error('Risk assessment failed');
      }

      return await response.json();
    },
  });
};

export const useProductivityCoach = () => {
  return useMutation({
    mutationFn: async ({
      messages,
      taskStats,
      onboarding,
      persona,
    }: {
      messages: any[];
      taskStats: any;
      onboarding: any;
      persona: 'strict' | 'empathetic' | 'analytical';
    }) => {
      const response = await fetch('/api/ai/coach', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ messages, taskStats, onboarding, persona }),
      });

      if (!response.ok) {
        throw new Error('Coach response failed');
      }

      return await response.json();
    },
  });
};

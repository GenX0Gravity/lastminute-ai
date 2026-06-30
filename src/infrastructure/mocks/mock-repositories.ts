import { ICommitmentRepository } from '../../core/repositories/commitment-repository.interface';
import { IAIPlanner } from '../../core/repositories/ai-planner.interface';
import { IGoogleSyncService } from '../../core/repositories/google-sync.interface';
import { ITaskRepository } from '../../core/repositories/task-repository.interface';
import { Commitment } from '../../core/entities/commitment';
import { ActionPlan, ActionPlanStep } from '../../core/entities/action-plan';
import { Task } from '../../core/entities/task';

const LOCAL_STORAGE_KEY = 'lastminute_commitments';

// Helper to get dates relative to today
const getRelativeDateStr = (daysAhead: number, hour: number = 9): string => {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

const DEFAULT_COMMITMENTS = (userId: string): Commitment[] => [
  {
    id: 'mock-1',
    title: 'React & Next.js Final Exam',
    description: 'Covers Server Components, Server Actions, Middleware, and state management systems.',
    type: 'exam',
    deadline: getRelativeDateStr(2, 10), // 2 days from now at 10:00 AM
    priority: 'high',
    status: 'pending',
    userId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    actionPlan: {
      id: 'plan-1',
      commitmentId: 'mock-1',
      analysis: 'This is a high-priority exam in 2 days. To ensure success, focus on structured review sessions, particularly addressing advanced Server Components and routing mechanisms. Spaced practice is key.',
      updatedAt: new Date().toISOString(),
      steps: [
        {
          id: 'step-1-1',
          title: 'Review Server Components & Hydration',
          description: 'Study documentation on Next.js hydration boundaries and client/server split.',
          status: 'completed',
          dueDate: getRelativeDateStr(0, 18),
          estimatedHours: 2,
          completedAt: getRelativeDateStr(0, 19),
        },
        {
          id: 'step-1-2',
          title: 'Practice Server Actions & Middleware',
          description: 'Build a small form using Server Actions with dynamic validation and state display.',
          status: 'in_progress',
          dueDate: getRelativeDateStr(1, 12),
          estimatedHours: 3,
        },
        {
          id: 'step-1-3',
          title: 'Attempt Mock Practice Exam',
          description: 'Set a timer for 1 hour and attempt the sample questions from the lecturer.',
          status: 'pending',
          dueDate: getRelativeDateStr(1, 19),
          estimatedHours: 2,
        },
        {
          id: 'step-1-4',
          title: 'Final Revision & Review Key Terms',
          description: 'Skim cards for key API definitions and go to sleep early.',
          status: 'pending',
          dueDate: getRelativeDateStr(2, 8),
          estimatedHours: 1.5,
        }
      ]
    }
  },
  {
    id: 'mock-2',
    title: 'Monthly Electricity Bill',
    description: 'Ensure payment is processed to avoid late fees on service account #88921.',
    type: 'bill_payment',
    deadline: getRelativeDateStr(4, 17), // 4 days from now at 5:00 PM
    priority: 'medium',
    status: 'pending',
    userId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    actionPlan: {
      id: 'plan-2',
      commitmentId: 'mock-2',
      analysis: 'Straightforward bill payment. Requires checking funds and processing before the bank clearing deadline.',
      updatedAt: new Date().toISOString(),
      steps: [
        {
          id: 'step-2-1',
          title: 'Verify Billing Invoice Amount',
          description: 'Double check the statement invoice matches the utility dashboard calculation.',
          status: 'completed',
          dueDate: getRelativeDateStr(1, 10),
          estimatedHours: 0.5,
          completedAt: getRelativeDateStr(1, 10),
        },
        {
          id: 'step-2-2',
          title: 'Verify Account Funds & Pay Bill',
          description: 'Log into bank app, verify balance, and authorize the automated payment.',
          status: 'pending',
          dueDate: getRelativeDateStr(3, 12),
          estimatedHours: 0.5,
        }
      ]
    }
  },
  {
    id: 'mock-3',
    title: 'Technical Interview at Google',
    description: 'Systems design and coding interview with the Advanced Agentic Coding team.',
    type: 'interview',
    deadline: getRelativeDateStr(7, 14), // 7 days from now at 2:00 PM
    priority: 'high',
    status: 'pending',
    userId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    actionPlan: {
      id: 'plan-3',
      commitmentId: 'mock-3',
      analysis: 'High-stakes systems design and engineering interview. We should organize daily preparation, split between system design principles, coding patterns, and mock interviews.',
      updatedAt: new Date().toISOString(),
      steps: [
        {
          id: 'step-3-1',
          title: 'Review System Design Fundamentals',
          description: 'Re-study rate limiters, load balancers, caching layers, and database sharding.',
          status: 'completed',
          dueDate: getRelativeDateStr(1, 18),
          estimatedHours: 4,
          completedAt: getRelativeDateStr(1, 18),
        },
        {
          id: 'step-3-2',
          title: 'Practice Coding Patterns (Trees & Graphs)',
          description: 'Solve 3 graph traversal problems on DFS/BFS and topological sorting.',
          status: 'pending',
          dueDate: getRelativeDateStr(3, 18),
          estimatedHours: 3,
        },
        {
          id: 'step-3-3',
          title: 'Do a Mock Behavioral Interview',
          description: 'Draft answers in STAR format focusing on ownership, collaboration, and scaling.',
          status: 'pending',
          dueDate: getRelativeDateStr(5, 18),
          estimatedHours: 2,
        },
        {
          id: 'step-3-4',
          title: 'Prepare Questions for Interviewers',
          description: 'Research recent publications by Google DeepMind and devise technical questions.',
          status: 'pending',
          dueDate: getRelativeDateStr(6, 18),
          estimatedHours: 1,
        }
      ]
    }
  }
];

export class MockCommitmentRepository implements ICommitmentRepository {
  private getLocalData(userId: string): Commitment[] {
    if (typeof window === 'undefined') return [];
    const raw = localStorage.getItem(`${LOCAL_STORAGE_KEY}_${userId}`);
    if (!raw) {
      const initial = DEFAULT_COMMITMENTS(userId);
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_${userId}`, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  }

  private saveLocalData(userId: string, data: Commitment[]): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_${userId}`, JSON.stringify(data));
    }
  }

  async getCommitments(userId: string): Promise<Commitment[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(this.getLocalData(userId));
      }, 500);
    });
  }

  async createCommitment(
    userId: string,
    commitment: Omit<Commitment, 'id' | 'createdAt' | 'updatedAt' | 'userId'>
  ): Promise<Commitment> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const list = this.getLocalData(userId);
        const newRecord: Commitment = {
          ...commitment,
          id: `commitment-${Math.random().toString(36).substr(2, 9)}`,
          userId,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        list.push(newRecord);
        this.saveLocalData(userId, list);
        resolve(newRecord);
      }, 600);
    });
  }

  async updateCommitment(
    userId: string,
    commitmentId: string,
    updates: Partial<Commitment>
  ): Promise<Commitment> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const list = this.getLocalData(userId);
        const idx = list.findIndex((c) => c.id === commitmentId);
        if (idx === -1) {
          reject(new Error('Commitment not found'));
          return;
        }
        const updatedRecord = {
          ...list[idx],
          ...updates,
          updatedAt: new Date().toISOString(),
        };
        list[idx] = updatedRecord;
        this.saveLocalData(userId, list);
        resolve(updatedRecord);
      }, 400);
    });
  }

  async deleteCommitment(userId: string, commitmentId: string): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const list = this.getLocalData(userId);
        const filtered = list.filter((c) => c.id !== commitmentId);
        this.saveLocalData(userId, filtered);
        resolve();
      }, 400);
    });
  }

  async updateActionPlanStep(
    userId: string,
    commitmentId: string,
    stepId: string,
    status: 'pending' | 'in_progress' | 'completed'
  ): Promise<Commitment> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const list = this.getLocalData(userId);
        const idx = list.findIndex((c) => c.id === commitmentId);
        if (idx === -1) {
          reject(new Error('Commitment not found'));
          return;
        }

        const commitment = list[idx];
        if (!commitment.actionPlan) {
          reject(new Error('Action plan not found on this commitment'));
          return;
        }

        const updatedSteps = commitment.actionPlan.steps.map((s) => {
          if (s.id === stepId) {
            return {
              ...s,
              status,
              completedAt: status === 'completed' ? new Date().toISOString() : undefined,
            };
          }
          return s;
        });

        const updatedCommitment: Commitment = {
          ...commitment,
          actionPlan: {
            ...commitment.actionPlan,
            steps: updatedSteps,
            updatedAt: new Date().toISOString(),
          },
          updatedAt: new Date().toISOString(),
        };

        list[idx] = updatedCommitment;
        this.saveLocalData(userId, list);
        resolve(updatedCommitment);
      }, 300);
    });
  }
}

export class MockAIPlanner implements IAIPlanner {
  async generateActionPlan(commitment: Commitment): Promise<ActionPlan> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const type = commitment.type;
        const daysToDeadline = Math.max(
          1,
          Math.ceil((new Date(commitment.deadline).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
        );

        let steps: ActionPlanStep[] = [];
        let analysis = '';

        const mockId = () => Math.random().toString(36).substr(2, 9);

        if (type === 'exam') {
          analysis = `You have an exam coming up in ${daysToDeadline} days. To ensure you retain knowledge, we have spaced out review sessions and added a timed mock exam prior to test day.`;
          steps = [
            {
              id: mockId(),
              title: 'Consolidate Notes & Formulas',
              description: 'Create a single reference cheat sheet with key facts and active recall cues.',
              status: 'pending',
              dueDate: getRelativeDateStr(Math.max(0, daysToDeadline - 3), 18),
              estimatedHours: 2.5,
            },
            {
              id: mockId(),
              title: 'Attempt Sample / Practice Test',
              description: 'Do a full, timed run-through of sample problems to assess weakness areas.',
              status: 'pending',
              dueDate: getRelativeDateStr(Math.max(0, daysToDeadline - 2), 16),
              estimatedHours: 3,
            },
            {
              id: mockId(),
              title: 'Target Difficult Topics',
              description: 'Review sections that you struggled with in the practice test.',
              status: 'pending',
              dueDate: getRelativeDateStr(Math.max(0, daysToDeadline - 1), 17),
              estimatedHours: 2,
            },
            {
              id: mockId(),
              title: 'Final Revision & Prep Materials',
              description: 'Pack pencils, calculators, or ID; review summary sheet. Sleep early.',
              status: 'pending',
              dueDate: getRelativeDateStr(daysToDeadline, 8),
              estimatedHours: 1,
            },
          ];
        } else if (type === 'bill_payment') {
          analysis = `This payment is due in ${daysToDeadline} days. Let's make sure funds are allocated in time to avoid interest charges or automated penalties.`;
          steps = [
            {
              id: mockId(),
              title: 'Verify Account Balance',
              description: 'Log into your bank portal and ensure there are sufficient clear funds.',
              status: 'pending',
              dueDate: getRelativeDateStr(Math.max(0, daysToDeadline - 2), 10),
              estimatedHours: 0.25,
            },
            {
              id: mockId(),
              title: 'Process Transfer / Payment',
              description: 'Initiate the payment. Make sure to input matching account references.',
              status: 'pending',
              dueDate: getRelativeDateStr(Math.max(0, daysToDeadline - 1), 12),
              estimatedHours: 0.5,
            },
          ];
        } else if (type === 'interview') {
          analysis = `You have an interview in ${daysToDeadline} days. A standard preparation path includes behavioral alignment and company research. Let's tackle them step-by-step.`;
          steps = [
            {
              id: mockId(),
              title: 'Research Company & Interviewers',
              description: 'Read the company blog, review their product, and look up panel profiles on LinkedIn.',
              status: 'pending',
              dueDate: getRelativeDateStr(Math.max(0, daysToDeadline - 4), 14),
              estimatedHours: 2,
            },
            {
              id: mockId(),
              title: 'Draft Answers using STAR method',
              description: 'Formulate anecdotes for collaboration, initiative, failure, and execution.',
              status: 'pending',
              dueDate: getRelativeDateStr(Math.max(0, daysToDeadline - 2), 18),
              estimatedHours: 3,
            },
            {
              id: mockId(),
              title: 'Test Interview Setup',
              description: 'Check webcam, microphone, lighting, and connection speed in the video tool.',
              status: 'pending',
              dueDate: getRelativeDateStr(Math.max(0, daysToDeadline - 1), 10),
              estimatedHours: 0.5,
            },
          ];
        } else if (type === 'assignment') {
          analysis = `This assignment deadline is in ${daysToDeadline} days. We've structured this into drafting, implementation, and refining to ensure you do not rush.`;
          steps = [
            {
              id: mockId(),
              title: 'Draft Project Outline / Skeleton',
              description: 'Define structure, arguments, or software files; clarify open requirements.',
              status: 'pending',
              dueDate: getRelativeDateStr(Math.max(0, daysToDeadline - 5), 18),
              estimatedHours: 2,
            },
            {
              id: mockId(),
              title: 'Core Development / Content Writing',
              description: 'Write the primary body sections or complete the core logic code.',
              status: 'pending',
              dueDate: getRelativeDateStr(Math.max(0, daysToDeadline - 2), 18),
              estimatedHours: 6,
            },
            {
              id: mockId(),
              title: 'Proofread & Clean Code/Text',
              description: 'Run tests, proofread spelling, verify citations, and format files.',
              status: 'pending',
              dueDate: getRelativeDateStr(Math.max(0, daysToDeadline - 1), 15),
              estimatedHours: 2,
            },
          ];
        } else {
          // Default steps
          analysis = `This commitment is scheduled in ${daysToDeadline} days. Here is a general preparation path.`;
          steps = [
            {
              id: mockId(),
              title: 'Review Requirements & Scope',
              description: 'Check what materials or tasks must be accomplished.',
              status: 'pending',
              dueDate: getRelativeDateStr(Math.max(0, daysToDeadline - 2), 12),
              estimatedHours: 1,
            },
            {
              id: mockId(),
              title: 'Execute & Double Check',
              description: 'Carry out the commitment and double-check key outcomes.',
              status: 'pending',
              dueDate: getRelativeDateStr(daysToDeadline, 12),
              estimatedHours: 2,
            },
          ];
        }

        resolve({
          id: `plan-${mockId()}`,
          commitmentId: commitment.id,
          steps,
          analysis,
          updatedAt: new Date().toISOString(),
        });
      }, 1500);
    });
  }

  async estimateTaskAttributes(task: Task): Promise<Partial<Task>> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const text = (task.title + ' ' + task.description).toLowerCase();
        
        // Estimate difficulty
        let difficulty: 'easy' | 'medium' | 'hard' = 'medium';
        if (text.includes('exam') || text.includes('algorithm') || text.includes('system design') || text.includes('gantt') || text.includes('deep')) {
          difficulty = 'hard';
        } else if (text.includes('bill') || text.includes('pay') || text.includes('invoice') || text.includes('clean')) {
          difficulty = 'easy';
        }

        // Estimate time needed (hours)
        let timeNeeded = 2;
        if (difficulty === 'hard') timeNeeded = 4.5;
        if (difficulty === 'easy') timeNeeded = 0.5;

        // Estimate priority score (1-100)
        let priorityScore = 50;
        if (task.priority === 'high') priorityScore = 85;
        if (task.priority === 'low') priorityScore = 25;

        // Estimate Urgency based on deadline
        const diffMs = new Date(task.deadline).getTime() - new Date().getTime();
        const diffDays = Math.max(0.1, diffMs / (1000 * 60 * 60 * 24));
        const urgency = Math.max(1, Math.min(100, Math.round(100 - (diffDays * 10))));

        // Importance
        const importance = Math.max(10, Math.min(100, priorityScore + (difficulty === 'hard' ? 10 : 0)));

        // Risk of missing deadline
        const riskScore = Math.max(5, Math.min(95, Math.round((urgency * 0.7) + (difficulty === 'hard' ? 20 : 0))));

        resolve({
          aiEstimates: {
            difficulty,
            timeNeeded,
            priorityScore,
            riskScore,
            urgency,
            importance,
          }
        });
      }, 1000); // 1s simulation
    });
  }
}

const TASKS_LOCAL_STORAGE_KEY = 'lastminute_tasks';

const DEFAULT_TASKS = (userId: string): Task[] => [
  {
    id: 'task-1',
    userId,
    title: 'Solve 3 Graph DFS/BFS Problems',
    description: 'Prepare coding patterns for topological sort and short paths questions.',
    deadline: getRelativeDateStr(2, 18),
    priority: 'high',
    status: 'in_progress',
    estimatedDuration: 3,
    actualDuration: 1.5,
    category: 'Study',
    tags: ['dsa', 'google'],
    energyLevel: 'high',
    difficulty: 'hard',
    dependencies: [],
    recurring: 'none',
    attachments: [],
    notes: 'Reference LeetCode questions 207, 210, and 785.',
    checklist: [
      { id: 'chk-1-1', text: 'Solve Course Schedule I (207)', completed: true },
      { id: 'chk-1-2', text: 'Solve Course Schedule II (210)', completed: false },
      { id: 'chk-1-3', text: 'Solve Is Graph Bipartite? (785)', completed: false }
    ],
    subtasks: [
      { id: 'sub-1-1', title: 'Draw graph nodes on scratchpad', completed: true },
      { id: 'sub-1-2', title: 'Write topological recursion', completed: false }
    ],
    completionPercent: 50,
    aiEstimates: {
      difficulty: 'hard',
      timeNeeded: 3,
      priorityScore: 88,
      riskScore: 72,
      urgency: 68,
      importance: 82
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'task-2',
    userId,
    title: 'Review Electricity Bill Statement',
    description: 'Ensure charges match automated smart meter metrics.',
    deadline: getRelativeDateStr(4, 12),
    priority: 'medium',
    status: 'todo',
    estimatedDuration: 0.5,
    actualDuration: 0,
    category: 'Personal',
    tags: ['utilities', 'finance'],
    energyLevel: 'low',
    difficulty: 'easy',
    dependencies: [],
    recurring: 'monthly',
    attachments: [],
    notes: 'Utility account dashboard link: pg-electric.com/users/dashboard',
    checklist: [],
    subtasks: [],
    completionPercent: 0,
    aiEstimates: {
      difficulty: 'easy',
      timeNeeded: 0.5,
      priorityScore: 55,
      riskScore: 28,
      urgency: 42,
      importance: 50
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'task-3',
    userId,
    title: 'Implement Interactive SVG Charts',
    description: 'Construct the weekly bar charts using custom SVG graphics inside tailwind panels.',
    deadline: getRelativeDateStr(1, 17),
    priority: 'high',
    status: 'completed',
    estimatedDuration: 4,
    actualDuration: 4,
    category: 'Work',
    tags: ['ui', 'framer-motion'],
    energyLevel: 'high',
    difficulty: 'medium',
    dependencies: [],
    recurring: 'none',
    attachments: ['charts_mockup.png'],
    notes: 'Reference globals.css keyframes for custom dash offsets.',
    checklist: [
      { id: 'chk-3-1', text: 'Code custom radial progress circle', completed: true },
      { id: 'chk-3-2', text: 'Setup vertical bar SVG tracks', completed: true }
    ],
    subtasks: [],
    completionPercent: 100,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

export class MockTaskRepository implements ITaskRepository {
  private getLocalData(userId: string): Task[] {
    if (typeof window === 'undefined') return [];
    const raw = localStorage.getItem(`${TASKS_LOCAL_STORAGE_KEY}_${userId}`);
    if (!raw) {
      const initial = DEFAULT_TASKS(userId);
      localStorage.setItem(`${TASKS_LOCAL_STORAGE_KEY}_${userId}`, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  }

  private saveLocalData(userId: string, data: Task[]): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem(`${TASKS_LOCAL_STORAGE_KEY}_${userId}`, JSON.stringify(data));
    }
  }

  async getTasks(userId: string): Promise<Task[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(this.getLocalData(userId));
      }, 500);
    });
  }

  async createTask(
    userId: string,
    task: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'userId'>
  ): Promise<Task> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const list = this.getLocalData(userId);
        const newRecord: Task = {
          ...task,
          id: `task-${Math.random().toString(36).substr(2, 9)}`,
          userId,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        list.push(newRecord);
        this.saveLocalData(userId, list);
        resolve(newRecord);
      }, 600);
    });
  }

  async updateTask(
    userId: string,
    taskId: string,
    updates: Partial<Task>
  ): Promise<Task> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const list = this.getLocalData(userId);
        const idx = list.findIndex((t) => t.id === taskId);
        if (idx === -1) {
          reject(new Error('Task not found'));
          return;
        }
        const updatedRecord = {
          ...list[idx],
          ...updates,
          updatedAt: new Date().toISOString(),
        };
        list[idx] = updatedRecord;
        this.saveLocalData(userId, list);
        resolve(updatedRecord);
      }, 400);
    });
  }

  async deleteTask(userId: string, taskId: string): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const list = this.getLocalData(userId);
        const filtered = list.filter((t) => t.id !== taskId);
        this.saveLocalData(userId, filtered);
        resolve();
      }, 400);
    });
  }
}

export class MockGoogleSyncService implements IGoogleSyncService {
  async syncToCalendar(userId: string, commitment: Commitment): Promise<string> {
    console.log(`[Google Calendar Sync] Syncing commitment: ${commitment.title} for user: ${userId}`);
    return `gcal-${Math.random().toString(36).substr(2, 9)}`;
  }

  async syncToTasks(userId: string, commitment: Commitment): Promise<string> {
    console.log(`[Google Tasks Sync] Syncing commitment: ${commitment.title} for user: ${userId}`);
    return `gtask-${Math.random().toString(36).substr(2, 9)}`;
  }

  async deleteCalendarEvent(userId: string, eventId: string): Promise<void> {
    console.log(`[Google Calendar Sync] Deleting event: ${eventId} for user: ${userId}`);
  }

  async deleteTask(userId: string, taskId: string): Promise<void> {
    console.log(`[Google Tasks Sync] Deleting task: ${taskId} for user: ${userId}`);
  }
}

import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { IAIPlanner } from '../../core/repositories/ai-planner.interface';
import { Commitment } from '../../core/entities/commitment';
import { ActionPlan, ActionPlanStep } from '../../core/entities/action-plan';
import { Task } from '../../core/entities/task';

export class GeminiPlanner implements IAIPlanner {
  private genAI: GoogleGenerativeAI | null = null;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      this.genAI = new GoogleGenerativeAI(apiKey);
    }
  }

  async generateActionPlan(commitment: Commitment): Promise<ActionPlan> {
    if (!this.genAI) {
      throw new Error('Gemini API key is not configured. Please set the GEMINI_API_KEY environment variable.');
    }

    try {
      const model = this.genAI.getGenerativeModel({
        model: 'gemini-2.5-flash',
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: SchemaType.OBJECT,
            properties: {
              analysis: {
                type: SchemaType.STRING,
                description: 'A 2-3 sentence analysis of this deadline, indicating why this plan was structured this way and giving the user confidence.',
              },
              steps: {
                type: SchemaType.ARRAY,
                description: 'A chronological list of preparation steps, starting with the earliest step.',
                items: {
                  type: SchemaType.OBJECT,
                  properties: {
                    title: { type: SchemaType.STRING },
                    description: { type: SchemaType.STRING, description: 'Actionable instructions for this step.' },
                    estimatedHours: { type: SchemaType.NUMBER, description: 'Estimated time to complete in decimal hours (e.g. 1.5).' },
                    daysBeforeDeadline: {
                      type: SchemaType.NUMBER,
                      description: 'Positive integer of how many days BEFORE the commitment deadline this step should be completed (e.g., 3 means 3 days before the deadline).',
                    },
                  },
                  required: ['title', 'description', 'estimatedHours', 'daysBeforeDeadline'],
                },
              },
            },
            required: ['analysis', 'steps'],
          },
        },
      });

      const today = new Date().toLocaleDateString();
      const prompt = `
        You are a proactive, supportive productivity assistant for "LastMinute AI".
        Analyze the following user commitment and create a structured preparation action plan.
        
        Commitment Title: "${commitment.title}"
        Description: "${commitment.description || 'No description provided.'}"
        Type: "${commitment.type}"
        Priority: "${commitment.priority}"
        Deadline Date & Time: "${commitment.deadline}"
        Current Time: "${new Date().toISOString()}" (Today is ${today})
        
        Help the user divide this commitment into small, actionable milestones. Schedule them logically, taking into account how much time is remaining.
        Ensure that the steps are scheduled *prior* to the deadline.
      `;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const rawData = JSON.parse(text);

      const deadlineDate = new Date(commitment.deadline);
      const mockId = () => Math.random().toString(36).substr(2, 9);

      // Convert relative offsets (daysBeforeDeadline) into real ISO timestamps
      const steps: ActionPlanStep[] = rawData.steps.map((step: any, index: number) => {
        const stepDueDate = new Date(deadlineDate.getTime());
        // Subtract daysBeforeDeadline from the deadline
        stepDueDate.setDate(stepDueDate.getDate() - Math.max(0, step.daysBeforeDeadline));
        
        // If the calculated date is in the past, default it to today or slightly ahead to make it actionable
        if (stepDueDate.getTime() < new Date().getTime()) {
          const hoursOffset = index * 4 + 2; // Spread steps out during today
          const tempDate = new Date();
          tempDate.setHours(tempDate.getHours() + hoursOffset);
          stepDueDate.setTime(tempDate.getTime());
        } else {
          // Set to 6 PM on the due date for general planning
          stepDueDate.setHours(18, 0, 0, 0);
        }

        return {
          id: `step-${mockId()}`,
          title: step.title,
          description: step.description,
          status: 'pending',
          dueDate: stepDueDate.toISOString(),
          estimatedHours: Number(step.estimatedHours) || 1,
        };
      });

      // Sort steps chronologically
      steps.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

      return {
        id: `plan-${mockId()}`,
        commitmentId: commitment.id,
        steps,
        analysis: rawData.analysis,
        updatedAt: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Gemini planner failed:', error);
      throw error;
    }
  }

  async estimateTaskAttributes(task: Task): Promise<Partial<Task>> {
    if (!this.genAI) {
      throw new Error('Gemini API key is not configured. Please set the GEMINI_API_KEY environment variable.');
    }

    try {
      const model = this.genAI.getGenerativeModel({
        model: 'gemini-2.5-flash',
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: SchemaType.OBJECT,
            properties: {
              difficulty: {
                type: SchemaType.STRING,
                description: 'Complexity: "easy", "medium", or "hard".',
              },
              timeNeeded: {
                type: SchemaType.NUMBER,
                description: 'Recommended estimated duration in hours to complete this task (can be decimal like 1.5).',
              },
              priorityScore: {
                type: SchemaType.NUMBER,
                description: 'Aggregated priority score between 1 and 100.',
              },
              riskScore: {
                type: SchemaType.NUMBER,
                description: 'Likelihood of missing the deadline if delayed, score between 1 and 100.',
              },
              urgency: {
                type: SchemaType.NUMBER,
                description: 'Urgency rating based on remaining days to deadline, score between 1 and 100.',
              },
              importance: {
                type: SchemaType.NUMBER,
                description: 'Relevance to core user productivity and long-term goals, score between 1 and 100.',
              },
            },
            required: ['difficulty', 'timeNeeded', 'priorityScore', 'riskScore', 'urgency', 'importance'],
          },
        },
      });

      const today = new Date().toLocaleDateString();
      const prompt = `
        You are the "LastMinute AI Attribute Estimator".
        Analyze the following task and estimate its cognitive complexity, time footprint, and scheduling properties.
        
        Task Title: "${task.title}"
        Description: "${task.description || 'No description.'}"
        Category: "${task.category || 'General'}"
        Tags: [${task.tags?.join(', ') || ''}]
        Deadline Date: "${task.deadline}"
        User Configured Priority: "${task.priority}"
        Current Time: "${new Date().toISOString()}" (Today is ${today})
        
        Generate the numerical estimates. Urgency should be high if the deadline is close (e.g. less than 48 hours).
        Risk score should increase for complex tasks (hard difficulty) with near deadlines.
      `;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const estimates = JSON.parse(text);

      return {
        aiEstimates: {
          difficulty: estimates.difficulty.toLowerCase() as 'easy' | 'medium' | 'hard',
          timeNeeded: Number(estimates.timeNeeded) || 1,
          priorityScore: Number(estimates.priorityScore) || 50,
          riskScore: Number(estimates.riskScore) || 50,
          urgency: Number(estimates.urgency) || 50,
          importance: Number(estimates.importance) || 50,
        }
      };
    } catch (error) {
      console.error('Gemini task estimator failed:', error);
      throw error;
    }
  }
}

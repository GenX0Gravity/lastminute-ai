import { NextResponse } from 'next/server';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';

export async function POST(request: Request) {
  try {
    const { task, commitments, onboarding } = await request.json();
    if (!task) {
      return NextResponse.json({ error: 'Task data is required' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey) {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({
        model: 'gemini-2.5-flash',
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: SchemaType.OBJECT,
            properties: {
              willBeCompleted: {
                type: SchemaType.STRING,
                description: 'Whether the task will be finished in time: "yes", "no", or "likely_delay".',
              },
              probabilityOfDelay: {
                type: SchemaType.NUMBER,
                description: 'Likelihood of delay from 0 to 100.',
              },
              expectedCompletionDate: {
                type: SchemaType.STRING,
                description: 'Expected completion date in YYYY-MM-DD format.',
              },
              riskPercent: {
                type: SchemaType.NUMBER,
                description: 'Aggregated risk score from 0 to 100.',
              },
              confidencePercent: {
                type: SchemaType.NUMBER,
                description: 'Confidence in this assessment from 0 to 100.',
              },
              reasons: {
                type: SchemaType.ARRAY,
                description: 'List of reasons for this assessment.',
                items: { type: SchemaType.STRING },
              },
              suggestions: {
                type: SchemaType.ARRAY,
                description: 'Remedies for resolving the risk.',
                items: {
                  type: SchemaType.OBJECT,
                  properties: {
                    type: {
                      type: SchemaType.STRING,
                      description: 'Type of remedy: "earlier_start", "split_task", "ask_help", "reschedule", "increase_priority".',
                    },
                    text: { type: SchemaType.STRING, description: 'Explanation of this suggestion.' },
                    actionLabel: { type: SchemaType.STRING, description: 'Text for the action button.' },
                    proposedValue: { type: SchemaType.STRING, description: 'The value to apply (e.g. "high" for priority, a YYYY-MM-DD date for reschedule, or comma-separated subtasks).' },
                  },
                  required: ['type', 'text', 'actionLabel', 'proposedValue'],
                },
              },
            },
            required: [
              'willBeCompleted', 'probabilityOfDelay', 'expectedCompletionDate', 
              'riskPercent', 'confidencePercent', 'reasons', 'suggestions'
            ],
          },
        },
      });

      const today = new Date().toLocaleDateString();
      const prompt = `
        You are the "LastMinute AI Deadline Risk Predictor".
        Evaluate the risk profile for the following task and suggest actionable fixes.
        
        Task Title: "${task.title}"
        Description: "${task.description || 'No description.'}"
        Deadline Date: "${task.deadline}"
        Priority: "${task.priority}"
        Difficulty: "${task.difficulty}"
        Energy: "${task.energyLevel}"
        Checklist Count: ${task.checklist?.length || 0}
        Subtasks Count: ${task.subtasks?.length || 0}
        Completion Progress: ${task.completionPercent}%
        
        User Routine settings:
        - Work hours: ${onboarding?.workingHoursStart || '09:00'} to ${onboarding?.workingHoursEnd || '17:00'}
        - Sleep schedule: Wake at ${onboarding?.wakeTime || '07:00'}, Sleep at ${onboarding?.sleepTime || '23:00'}
        
        Current Time: "${new Date().toISOString()}" (Today is ${today})
        
        Assess:
        - If due in < 24h and progress is low (< 30%), willBeCompleted should be "no" or "likely_delay".
        - Suggest 2-3 specific remedies (like "increase_priority", "reschedule" to a date +3 days, or "split_task" suggesting 2 subtasks).
      `;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const output = JSON.parse(text);

      return NextResponse.json(output);
    } else {
      console.warn('GEMINI_API_KEY is not configured. Simulating task deadline risk prediction.');
      
      // Heuristic Rules-based simulation
      const diffMs = new Date(task.deadline).getTime() - new Date().getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      
      let willBeCompleted: 'yes' | 'no' | 'likely_delay' = 'yes';
      let probabilityOfDelay = 15;
      let riskPercent = 10;
      const confidencePercent = 85;
      const reasons: string[] = [];
      const suggestions: any[] = [];

      if (diffDays <= 1.5 && task.completionPercent < 50) {
        willBeCompleted = 'likely_delay';
        probabilityOfDelay = 75;
        riskPercent = 80;
        reasons.push(
          'Deadline is in less than 36 hours.',
          'Current completion progress is low.',
          `Task difficulty is rated as ${task.difficulty}.`
        );

        // Reschedule date (3 days later)
        const newD = new Date();
        newD.setDate(newD.getDate() + 3);
        const newDStr = newD.toISOString().split('T')[0];

        suggestions.push(
          {
            type: 'reschedule',
            text: 'Extend deadline by 3 days to allow focus without rushing.',
            actionLabel: 'Reschedule Deadline',
            proposedValue: newDStr,
          },
          {
            type: 'split_task',
            text: 'Split this task into smaller checkpoints: "Setup workspace", "Write draft".',
            actionLabel: 'Split Task',
            proposedValue: 'Setup workspace, Write draft',
          }
        );
      } else {
        reasons.push(
          'Generous time buffer remaining.',
          'Task difficulty and priority are well-balanced.',
          'Personal energy matching falls within peak focus hours.'
        );
        suggestions.push({
          type: 'increase_priority',
          text: 'Escalate to High priority to keep this on top of your planner dashboard.',
          actionLabel: 'Escalate Priority',
          proposedValue: 'high',
        });
      }

      // Expected Completion Date calculation
      const expDate = new Date();
      expDate.setDate(expDate.getDate() + Math.max(1, Math.round(diffDays * 0.7)));

      return NextResponse.json({
        willBeCompleted,
        probabilityOfDelay,
        expectedCompletionDate: expDate.toISOString().split('T')[0],
        riskPercent,
        confidencePercent,
        reasons,
        suggestions,
      });
    }
  } catch (error: any) {
    console.error('API /api/ai/predict-risk error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

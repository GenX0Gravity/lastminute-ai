import { NextResponse } from 'next/server';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { MockAIPlanner } from '@/infrastructure/mocks/mock-repositories';

export async function POST(request: Request) {
  try {
    const { task } = await request.json();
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

      return NextResponse.json({
        aiEstimates: {
          difficulty: estimates.difficulty.toLowerCase() as 'easy' | 'medium' | 'hard',
          timeNeeded: Number(estimates.timeNeeded) || 1,
          priorityScore: Number(estimates.priorityScore) || 50,
          riskScore: Number(estimates.riskScore) || 50,
          urgency: Number(estimates.urgency) || 50,
          importance: Number(estimates.importance) || 50,
        }
      });
    } else {
      console.warn('GEMINI_API_KEY not configured. Simulating task estimates.');
      const planner = new MockAIPlanner();
      const estimate = await planner.estimateTaskAttributes(task);
      return NextResponse.json(estimate);
    }
  } catch (error: any) {
    console.error('API /api/ai/estimate-task error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

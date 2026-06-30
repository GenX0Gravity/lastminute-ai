import { NextResponse } from 'next/server';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';

export async function POST(request: Request) {
  try {
    const { tasks, commitments, onboarding } = await request.json();
    if (!tasks || !Array.isArray(tasks)) {
      return NextResponse.json({ error: 'Tasks list is required' }, { status: 400 });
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
              prioritizedTasks: {
                type: SchemaType.ARRAY,
                description: 'List of tasks with prioritized classifications.',
                items: {
                  type: SchemaType.OBJECT,
                  properties: {
                    taskId: { type: SchemaType.STRING },
                    quadrant: { 
                      type: SchemaType.STRING, 
                      description: 'Eisenhower Quadrant: "q1" (Critical/Do), "q2" (Important/Plan), "q3" (Can Wait/Delegate), "q4" (Eliminate/Avoid).' 
                    },
                    priorityScore: { type: SchemaType.NUMBER, description: 'Prioritization score between 1 and 100.' },
                    urgency: { type: SchemaType.NUMBER },
                    importance: { type: SchemaType.NUMBER },
                    riskScore: { type: SchemaType.NUMBER },
                    reasoning: { type: SchemaType.STRING, description: '1-sentence reasoning explaining this priority based on deadlines, energy, and goals.' }
                  },
                  required: ['taskId', 'quadrant', 'priorityScore', 'urgency', 'importance', 'riskScore', 'reasoning']
                }
              }
            },
            required: ['prioritizedTasks']
          }
        }
      });

      const today = new Date().toLocaleDateString();
      const prompt = `
        You are the "LastMinute AI Eisenhower Prioritization Engine".
        Evaluate and reorder the user's tasks based on deadlines, habits, and active hour schedules.
        
        User Onboarding Schedule Profile:
        - Profession: ${onboarding?.profession || 'General'}
        - Active hours: ${onboarding?.workingHoursStart || '09:00'} to ${onboarding?.workingHoursEnd || '17:00'}
        - Sleep schedule: Wake at ${onboarding?.wakeTime || '07:00'}, Sleep at ${onboarding?.sleepTime || '23:00'}
        - Productivity Persona: ${onboarding?.productivityStyle || 'Deep Work'}
        - Goals: ${onboarding?.goals || 'Be more productive'}
        
        High-Level Commitments (Upcoming milestones):
        ${commitments?.map((c: any) => `- Title: "${c.title}", Deadline: "${c.deadline}", Status: "${c.status}"`).join('\n') || 'None'}
        
        Tasks List to Prioritize:
        ${tasks.map((t: any) => `- ID: "${t.id}", Title: "${t.title}", Desc: "${t.description}", Deadline: "${t.deadline}", Priority: "${t.priority}", Difficulty: "${t.difficulty}", Energy: "${t.energyLevel}", Status: "${t.status}"`).join('\n')}
        
        Prioritize according to these rules:
        - Q1 (q1 - Critical): Urgent & Important. Task has near deadline (< 48h) AND directly aligns with goals/commitments or is hard.
        - Q2 (q2 - Important): Not Urgent & Important. Due in > 3 days but has high difficulty, requires deep work, or aligns with major goals.
        - Q3 (q3 - Can Wait / Delegate): Urgent & Not Important. Due soon but represents low-difficulty, low-energy items like bills, admin tasks.
        - Q4 (q4 - Eliminate): Not Urgent & Not Important. Due in the far future, low importance, does not relate to core goals.
        
        Current Time: "${new Date().toISOString()}" (Today is ${today})
        
        Output a prioritized list mapping each taskId to its quadrant, scores (1-100), and a brief custom reasoning statement.
      `;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const output = JSON.parse(text);

      return NextResponse.json(output);
    } else {
      console.warn('GEMINI_API_KEY is not configured. Simulating Eisenhower Matrix prioritization.');
      
      // Heuristic Rules-based simulation
      const prioritizedTasks = tasks.map((t) => {
        const diffMs = new Date(t.deadline).getTime() - new Date().getTime();
        const diffDays = diffMs / (1000 * 60 * 60 * 24);
        
        let quadrant: 'q1' | 'q2' | 'q3' | 'q4' = 'q2';
        let reasoning = '';

        const isUrgent = diffDays <= 2;
        const isImportant = t.priority === 'high' || t.difficulty === 'hard';

        if (isUrgent && isImportant) {
          quadrant = 'q1';
          reasoning = `Placed in Critical (Q1) due to imminent deadline (${Math.round(diffDays * 24)}h remaining) and high task complexity.`;
        } else if (!isUrgent && isImportant) {
          quadrant = 'q2';
          reasoning = `Placed in Important (Q2). High value and difficulty, but deadline is scheduled in ${Math.round(diffDays)} days.`;
        } else if (isUrgent && !isImportant) {
          quadrant = 'q3';
          reasoning = `Placed in Can Wait (Q3). Near deadline, but represents a lower difficulty admin item.`;
        } else {
          quadrant = 'q4';
          reasoning = `Placed in Eliminate (Q4). Low priority item scheduled far out in the calendar.`;
        }

        const urgency = Math.max(1, Math.min(100, Math.round(100 - (diffDays * 10))));
        const importance = t.priority === 'high' ? 90 : t.priority === 'medium' ? 60 : 30;
        const priorityScore = Math.round((urgency + importance) / 2);
        const riskScore = Math.round((urgency * 0.7) + (t.difficulty === 'hard' ? 25 : 0));

        return {
          taskId: t.id,
          quadrant,
          priorityScore,
          urgency,
          importance,
          riskScore,
          reasoning,
        };
      });

      return NextResponse.json({ prioritizedTasks });
    }
  } catch (error: any) {
    console.error('API /api/ai/prioritize error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

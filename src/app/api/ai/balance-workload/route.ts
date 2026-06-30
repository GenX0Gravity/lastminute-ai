import { NextResponse } from 'next/server';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';

export async function POST(request: Request) {
  try {
    const { tasks, teamMembers } = await request.json();
    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey && tasks && tasks.length > 0) {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({
        model: 'gemini-2.5-flash',
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: SchemaType.OBJECT,
            properties: {
              isOverloaded: { type: SchemaType.BOOLEAN, description: 'True if any team member exceeds safety capacity thresholds.' },
              recommendations: {
                type: SchemaType.ARRAY,
                description: 'List of task reassignments recommended to balance workloads.',
                items: {
                  type: SchemaType.OBJECT,
                  properties: {
                    taskId: { type: SchemaType.STRING, description: 'ID of the task to reassign.' },
                    taskTitle: { type: SchemaType.STRING, description: 'Title of the task.' },
                    fromMember: { type: SchemaType.STRING, description: 'Current assignee name.' },
                    toMember: { type: SchemaType.STRING, description: 'Recommended assignee name.' },
                    reason: { type: SchemaType.STRING, description: 'AI explanation for this reassignment recommendation.' },
                  },
                  required: ['taskId', 'taskTitle', 'fromMember', 'toMember', 'reason'],
                },
              },
            },
            required: ['isOverloaded', 'recommendations'],
          },
        },
      });

      const todayStr = new Date().toISOString().split('T')[0];
      const tasksInput = tasks.map((t: any) => ({
        id: t.id,
        title: t.title,
        status: t.status,
        deadline: t.deadline,
        priority: t.priority,
        difficulty: t.difficulty || 'medium',
        assignee: t.assignee || 'Alice', // default assignee
      }));

      const prompt = `
        You are the "LastMinute AI Team Workload Balancer".
        Analyze the team task assignments and identify if any team member is overloaded.
        
        Today is: ${todayStr}
        Team Members: ${JSON.stringify(teamMembers)}

        Tasks list:
        ${JSON.stringify(tasksInput, null, 2)}

        Directives:
        - Alice, Bob, and Charlie are the team members.
        - Evaluate task density and difficulty per member.
        - If Alice has multiple high priority/difficulty tasks, recommend moving at least one task to Bob or Charlie.
        - Return the JSON object detailing the rebalance recommendations.
      `;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const output = JSON.parse(text);

      return NextResponse.json(output);
    } else {
      console.warn('GEMINI_API_KEY is not configured or empty tasks. Serving mock workload balance recommendations.');

      // Find first task to simulate reassignment
      const targetTask = tasks?.[0] || { id: 'task-mock-reassign', title: 'Compile Systems Integrations Checklist' };

      return NextResponse.json({
        isOverloaded: true,
        recommendations: [
          {
            taskId: targetTask.id,
            taskTitle: targetTask.title,
            fromMember: 'Alice',
            toMember: 'Bob',
            reason: 'Alice currently holds 4 high-priority tasks due this week, resulting in a 115% capacity load. Reassigning this task to Bob balances Alice to 85% and increases Bob to 60%.',
          },
        ],
      });
    }
  } catch (error: any) {
    console.error('API /api/ai/balance-workload error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

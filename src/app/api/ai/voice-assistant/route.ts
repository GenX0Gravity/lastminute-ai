import { NextResponse } from 'next/server';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';

export async function POST(request: Request) {
  try {
    const { speechQuery, tasks, commitments } = await request.json();
    if (!speechQuery) {
      return NextResponse.json({ error: 'Speech query is required' }, { status: 400 });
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
              response: {
                type: SchemaType.STRING,
                description: 'The verbal briefing or spoken response to read out loud to the user.',
              },
              action: {
                type: SchemaType.OBJECT,
                description: 'Structured database command to execute on the client.',
                properties: {
                  type: {
                    type: SchemaType.STRING,
                    description: 'Command type: "ADD_TASK", "DELETE_TASK", "UPDATE_TASK", "SCHEDULE_MEETING", "NONE".',
                  },
                  payload: {
                    type: SchemaType.OBJECT,
                    description: 'Payload parameters for task operations.',
                    properties: {
                      title: { type: SchemaType.STRING },
                      priority: { type: SchemaType.STRING },
                      deadline: { type: SchemaType.STRING },
                      taskTitle: { type: SchemaType.STRING },
                    },
                  },
                },
                required: ['type', 'payload'],
              },
            },
            required: ['response', 'action'],
          },
        },
      });

      const todayStr = new Date().toISOString().split('T')[0];
      const tasksSummary = tasks?.map((t: any) => `Task "${t.title}" (ID: ${t.id}, Status: ${t.status}, Priority: ${t.priority}, Due: ${t.deadline})`).join('\n') || 'None';

      const prompt = `
        You are "LastMinute AI Voice Assistant".
        Translate the user's spoken command into a structured action and construct a vocal response.
        
        Today is: ${todayStr}
        Active Task List in workspace:
        ${tasksSummary}
        
        Spoken Command: "${speechQuery}"
        
        Action Specifications:
        - If user asks to add/create a task, type should be "ADD_TASK" and payload should contain title, priority, and deadline.
        - If user asks to delete a task, type should be "DELETE_TASK" and payload should contain taskTitle.
        - If user asks to update or edit a task, type should be "UPDATE_TASK" and payload should contain taskTitle and updates.
        - If user asks "what is my schedule today", "ask today's plan", or "calendar summary", type is "NONE" and response should read out a friendly daily briefing of today's tasks and commitments.
        - If user asks about deadlines, list them in the response.
      `;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const output = JSON.parse(text);

      return NextResponse.json(output);
    } else {
      console.warn('GEMINI_API_KEY is not configured. Running mock vocal assistant intent parser.');
      
      const query = speechQuery.toLowerCase();
      let response = '';
      let actionType: 'ADD_TASK' | 'DELETE_TASK' | 'UPDATE_TASK' | 'NONE' = 'NONE';
      let payload: any = {};

      const todayStr = new Date().toISOString().split('T')[0];

      if (query.startsWith('add task') || query.startsWith('create task') || query.startsWith('add')) {
        const title = speechQuery.replace(/^(add task|create task|add)\s+/i, '').replace(/\s+due.*$/i, '').trim();
        actionType = 'ADD_TASK';
        payload = {
          title: title || 'New Vocal Task',
          priority: query.includes('high') ? 'high' : 'medium',
          deadline: todayStr,
        };
        response = `I have added the task: "${payload.title}" to your planning board.`;
      } else if (query.startsWith('delete task') || query.startsWith('remove task') || query.startsWith('delete')) {
        const title = speechQuery.replace(/^(delete task|remove task|delete)\s+/i, '').trim();
        actionType = 'DELETE_TASK';
        payload = { taskTitle: title };
        response = `I am processing the deletion of task matching: "${title}".`;
      } else if (query.startsWith('update task') || query.startsWith('set task') || query.startsWith('change task')) {
        const title = speechQuery.replace(/^(update task|set task|change task)\s+/i, '').replace(/\s+priority.*$/i, '').trim();
        actionType = 'UPDATE_TASK';
        payload = {
          taskTitle: title,
          updates: {
            priority: query.includes('high') ? 'high' : 'medium',
          },
        };
        response = `Updating priority of task "${title}" to high.`;
      } else if (query.includes('plan') || query.includes('schedule') || query.includes('today')) {
        const activeCount = tasks?.filter((t: any) => t.status !== 'completed').length || 0;
        response = `Here is your briefing for today. You have ${activeCount} active tasks remaining on your board. I recommend focusing on your high-priority goals. Let me know if you would like me to reschedule any deadlines.`;
      } else if (query.includes('deadline') || query.includes('due')) {
        const overdue = tasks?.filter((t: any) => t.status !== 'completed' && new Date(t.deadline) < new Date()) || [];
        response = overdue.length > 0
          ? `You have ${overdue.length} overdue tasks. Specifically, "${overdue.map((o: any) => o.title).join('", and "')}" are past their deadlines.`
          : 'You have no overdue items on your timeline. All tasks are currently on track.';
      } else {
        response = `I heard: "${speechQuery}". I can add, delete, or update tasks if you speak commands like: "add task buy groceries" or "what is my plan today".`;
      }

      return NextResponse.json({
        response,
        action: {
          type: actionType,
          payload,
        },
      });
    }
  } catch (error: any) {
    console.error('API /api/ai/voice-assistant error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

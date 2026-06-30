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
              timeBlocks: {
                type: SchemaType.ARRAY,
                description: 'Chronological list of scheduled blocks for the day.',
                items: {
                  type: SchemaType.OBJECT,
                  properties: {
                    id: { type: SchemaType.STRING },
                    title: { type: SchemaType.STRING },
                    type: { 
                      type: SchemaType.STRING, 
                      description: 'Type of block: "work_session", "break", or "commitment".' 
                    },
                    startHour: { type: SchemaType.NUMBER, description: 'Start hour (0-23).' },
                    startMin: { type: SchemaType.NUMBER, description: 'Start minutes (0-59).' },
                    endHour: { type: SchemaType.NUMBER, description: 'End hour (0-23).' },
                    endMin: { type: SchemaType.NUMBER, description: 'End minutes (0-59).' },
                    taskId: { type: SchemaType.STRING, description: 'The task ID if this is a work session.' },
                    reasoning: { type: SchemaType.STRING, description: 'Reason for scheduling this task in this specific time slot.' }
                  },
                  required: ['id', 'title', 'type', 'startHour', 'startMin', 'endHour', 'endMin', 'reasoning']
                }
              }
            },
            required: ['timeBlocks']
          }
        }
      });

      const today = new Date().toLocaleDateString();
      const prompt = `
        You are the "LastMinute AI Daily Focus Scheduler".
        Your goal is to construct an optimized daily timeline of work sessions and breaks for today.
        
        User Routine Profile:
        - Active hours: ${onboarding?.workingHoursStart || '09:00'} to ${onboarding?.workingHoursEnd || '17:00'}
        - Sleep schedule: Wake up at ${onboarding?.wakeTime || '07:00'}, Sleep at ${onboarding?.sleepTime || '23:00'}
        - Preferred Focus Style: ${onboarding?.productivityStyle || 'Deep Work'}
        
        Milestone Deadlines:
        ${commitments?.map((c: any) => `- Commitment: "${c.title}", due at "${c.deadline}"`).join('\n') || 'None'}
        
        Active Tasks list:
        ${tasks.map((t: any) => `- Task ID: "${t.id}", Title: "${t.title}", Priority: "${t.priority}", Difficulty: "${t.difficulty}", Duration: ${t.estimatedDuration} hours`).join('\n')}
        
        Rules:
        1. Do NOT schedule anything before wake time or after sleep time.
        2. Schedule "work_session" blocks (e.g. 60-90 mins each) matching tasks.
        3. Insert "break" blocks (e.g. 15 mins) between work sessions to prevent burnout.
        4. Place high priority and high difficulty (hard) tasks during the early parts of working hours.
        5. Map the corresponding taskId to the work session blocks.
        
        Current Time: "${new Date().toISOString()}" (Today is ${today})
        Output the chronological timeline array.
      `;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const output = JSON.parse(text);

      return NextResponse.json(output);
    } else {
      console.warn('GEMINI_API_KEY is not configured. Simulating daily schedule creation.');
      
      // Heuristics Rules-based schedule calculation
      const timeBlocks: any[] = [];
      const wakeTime = onboarding?.wakeTime || '07:00';
      const sleepTime = onboarding?.sleepTime || '23:00';
      const wakeHour = parseInt(wakeTime.split(':')[0]);
      const sleepHour = parseInt(sleepTime.split(':')[0]);
      
      let currentHour = wakeHour + 1; // start scheduling 1h after wake up
      let currentMin = 0;

      const activeTasks = tasks.filter((t) => t.status !== 'completed');

      activeTasks.forEach((t, idx) => {
        if (currentHour >= sleepHour) return;

        const duration = t.estimatedDuration || 1;
        const startH = currentHour;
        const startM = currentMin;

        // Calculate end time
        let endH = currentHour + Math.floor(duration);
        let endM = currentMin + Math.round((duration % 1) * 60);
        if (endM >= 60) {
          endH += 1;
          endM -= 60;
        }

        if (endH >= sleepHour) return;

        // Add work session block
        timeBlocks.push({
          id: `block-work-${t.id}`,
          title: `Focus Session: ${t.title}`,
          type: 'work_session',
          startHour: startH,
          startMin: startM,
          endHour: endH,
          endMin: endM,
          taskId: t.id,
          reasoning: `Scheduled during active hours based on priority ${t.priority} and local duration bounds.`
        });

        // Add a 15-minute break
        currentHour = endH;
        currentMin = endM + 15;
        if (currentMin >= 60) {
          currentHour += 1;
          currentMin -= 60;
        }

        if (currentHour < sleepHour) {
          timeBlocks.push({
            id: `block-break-${idx}`,
            title: 'Recharge Break ☕',
            type: 'break',
            startHour: endH,
            startMin: endM,
            endHour: currentHour,
            endMin: currentMin,
            reasoning: 'Pomodoro-style recharge block to maintain high brain focus.'
          });
        }
      });

      return NextResponse.json({ timeBlocks });
    }
  } catch (error: any) {
    console.error('API /api/ai/schedule error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

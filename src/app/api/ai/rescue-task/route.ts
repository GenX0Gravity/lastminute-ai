import { NextResponse } from 'next/server';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';

export async function POST(request: Request) {
  try {
    const { task, allTasks } = await request.json();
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
              finishProbabilityPercent: { type: SchemaType.INTEGER, description: 'Estimated probability of completion after plan (0-100).' },
              motivationalCoaching: { type: SchemaType.STRING, description: 'Intense, high-focus motivational warning coaching.' },
              splitTasks: {
                type: SchemaType.ARRAY,
                description: 'Bite-sized task subdivisions (exactly 3 items).',
                items: { type: SchemaType.STRING },
              },
              removedLowPriorityTasks: {
                type: SchemaType.ARRAY,
                description: 'Titles of low priority tasks to reschedule/postpone.',
                items: { type: SchemaType.STRING },
              },
              hourlyRoadmap: {
                type: SchemaType.ARRAY,
                description: 'Hourly roadmap sequence to complete the task.',
                items: {
                  type: SchemaType.OBJECT,
                  properties: {
                    timeSlot: { type: SchemaType.STRING, description: 'Time interval (e.g. "09:00 - 10:00").' },
                    title: { type: SchemaType.STRING },
                    desc: { type: SchemaType.STRING },
                  },
                  required: ['timeSlot', 'title', 'desc'],
                },
              },
            },
            required: ['finishProbabilityPercent', 'motivationalCoaching', 'splitTasks', 'removedLowPriorityTasks', 'hourlyRoadmap'],
          },
        },
      });

      const prompt = `
        You are the "LastMinute AI Emergency Rescue Commander".
        A critical task is predicted to miss its deadline:
        - Title: "${task.title}"
        - Description: "${task.description || ''}"
        - Deadline: "${task.deadline}"
        - Priority: "${task.priority}"

        Here are all active tasks in the user's workspace:
        ${JSON.stringify(allTasks || [])}

        Formulate a step-by-step Emergency Rescue Plan:
        1. Split the delayed task into exactly 3 highly specific, bite-sized tasks.
        2. Identify at least 1-2 low priority tasks from the workspace that should be postponed or removed to make room.
        3. Create an hourly timeline agenda leading to the deadline.
        4. Estimate the finish probability after executing this plan (suggest > 80%).
        5. Write a highly intense, high-energy coaching statement to keep the user focused.
      `;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const output = JSON.parse(text);

      return NextResponse.json(output);
    } else {
      console.warn('GEMINI_API_KEY is not configured. Serving mock rescue blueprints.');

      // Find a mock low priority task
      const lowTasks = allTasks?.filter((t: any) => t.priority === 'low') || [];
      const lowTitle = lowTasks[0]?.title || 'Inbox Clean up';

      return NextResponse.json({
        finishProbabilityPercent: 85,
        motivationalCoaching: `🚨 RED ALERT: We are in the final countdown zone. Alice is handling communication. Bob is sorting database limits. Put down your phone, close slack. Focus 100% on "${task.title}". We can make this!`,
        splitTasks: [
          `Phase 1: Draft Index configurations for Postgres`,
          `Phase 2: Run diagnostic benchmark scripts`,
          `Phase 3: Deploy configuration modifications to production`,
        ],
        removedLowPriorityTasks: [lowTitle],
        hourlyRoadmap: [
          { timeSlot: 'Hour 1: Focus Block', title: 'Isolate Postgres Schema', desc: 'Isolate queries that trigger timeouts.' },
          { timeSlot: 'Hour 2: Focus Block', title: 'Diagnostic benchmark runs', desc: 'Deploy indexes and benchmark response metrics.' },
          { timeSlot: 'Hour 3: Deploy Block', title: 'Production release', desc: 'Release configuration changes and monitor error codes.' },
        ],
      });
    }
  } catch (error: any) {
    console.error('API /api/ai/rescue-task error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

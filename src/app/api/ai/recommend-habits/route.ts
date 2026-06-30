import { NextResponse } from 'next/server';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';

export async function POST(request: Request) {
  try {
    const { onboarding } = await request.json();
    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey) {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({
        model: 'gemini-2.5-flash',
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: SchemaType.ARRAY,
            description: 'List of recommended habits.',
            items: {
              type: SchemaType.OBJECT,
              properties: {
                title: { type: SchemaType.STRING, description: 'Title of the recommended habit.' },
                frequency: { type: SchemaType.STRING, description: 'Frequency: "daily" or "weekly".' },
                time: { type: SchemaType.STRING, description: 'Suggested daily timing (e.g. "07:15" or "22:30").' },
                category: { type: SchemaType.STRING, description: 'Category: "Health", "Productivity", "Learning".' },
                reasoning: { type: SchemaType.STRING, description: 'Why this habit matches the user routine constraints.' },
              },
              required: ['title', 'frequency', 'time', 'category', 'reasoning'],
            },
          },
        },
      });

      const prompt = `
        You are the "LastMinute AI Habit Consultant".
        Generate exactly 3 custom productivity or health habits for the user based on their routine.
        
        Routine Constraints:
        - Wake time: ${onboarding?.wakeTime || '07:00'}
        - Sleep time: ${onboarding?.sleepTime || '23:00'}
        - Working hours: ${onboarding?.workingHoursStart || '09:00'} to ${onboarding?.workingHoursEnd || '17:00'}
        - Profession: ${onboarding?.profession || 'Professional'}
        - Productivity Style: ${onboarding?.productivityStyle || 'Focus Blocks'}
        
        Directives:
        - One habit must align close to their Wake time (e.g. 15 mins after waking).
        - One habit must align close to their Sleep time (e.g. 30 mins before sleeping).
        - One habit must align with their working hours or focus blocks.
      `;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const output = JSON.parse(text);

      return NextResponse.json(output);
    } else {
      console.warn('GEMINI_API_KEY is not configured. Running mock habit recommendation builder.');

      const wake = onboarding?.wakeTime || '07:00';
      const sleep = onboarding?.sleepTime || '23:00';
      const workStart = onboarding?.workingHoursStart || '09:00';

      // Parse and compute offsets
      const wakeTimeParts = wake.split(':');
      const wakeH = parseInt(wakeTimeParts[0]);
      const wakeM = parseInt(wakeTimeParts[1]);
      const morningHabitTime = `${(wakeH).toString().padStart(2, '0')}:${(wakeM + 15).toString().padStart(2, '0')}`;

      const sleepTimeParts = sleep.split(':');
      const sleepH = parseInt(sleepTimeParts[0]);
      const sleepM = parseInt(sleepTimeParts[1]);
      const nightHabitTime = `${(sleepH - 1).toString().padStart(2, '0')}:${sleepM.toString().padStart(2, '0')}`;

      return NextResponse.json([
        {
          title: 'Morning Hydration & Light Stretching',
          frequency: 'daily',
          time: morningHabitTime,
          category: 'Health',
          reasoning: `Recommended 15 minutes after your wake time (${wake}) to kickstart circulatory system energy before you begin work.`,
        },
        {
          title: 'Digital Wind-down & Kindle Reading',
          frequency: 'daily',
          time: nightHabitTime,
          category: 'Health',
          reasoning: `Recommended 1 hour before your sleep time (${sleep}) to block blue-light stimulation and optimize deep sleep cycles.`,
        },
        {
          title: 'Deep Work Block Calibration',
          frequency: 'daily',
          time: workStart,
          category: 'Productivity',
          reasoning: `Recommended right at your working start time (${workStart}) to outline the single highest priority task before checking email.`,
        },
      ]);
    }
  } catch (error: any) {
    console.error('API /api/ai/recommend-habits error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';

export async function POST(request: Request) {
  try {
    const { task, channel } = await request.json();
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
              message: { type: SchemaType.STRING, description: 'The main body content of the notification message.' },
              subject: { type: SchemaType.STRING, description: 'The email subject line. Leave empty for desktop or whatsapp channels.' },
              urgencyLevel: { type: SchemaType.STRING, description: 'Alert level: "info", "warn", or "critical".' },
            },
            required: ['message', 'subject', 'urgencyLevel'],
          },
        },
      });

      const prompt = `
        You are the "LastMinute AI Notification Engine".
        Generate an AI-tailored notification alert for the following task:
        - Title: "${task.title}"
        - Description: "${task.description || ''}"
        - Deadline: "${task.deadline}"
        - Priority: "${task.priority}"

        Target Channel: "${channel}" (options: "desktop", "email", "whatsapp")

        Directives:
        - For "desktop": Create a short, urgent, 1-sentence warning (max 80 chars).
        - For "whatsapp": Keep it conversational, motivational, using emojis and a friendly tone.
        - For "email": Craft a professional email outline with a Subject line. Explain what task is due and recommend a focus block.
      `;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const output = JSON.parse(text);

      return NextResponse.json(output);
    } else {
      console.warn('GEMINI_API_KEY is not configured. Returning mock alert scripts.');

      let message = '';
      let subject = '';
      let urgencyLevel: 'info' | 'warn' | 'critical' = 'info';

      if (channel === 'desktop') {
        message = `⚠️ Warning: "${task.title}" is due soon. Open focus mode to start.`;
        urgencyLevel = 'warn';
      } else if (channel === 'whatsapp') {
        message = `Hey! 🚀 Just checking in. Your task "${task.title}" is scheduled on your timeline. Let's knock out a 25-min Pomodoro session to finish it! 🧘`;
        urgencyLevel = 'info';
      } else {
        subject = `Action Needed: Reschedule or Focus on "${task.title}"`;
        message = `Hi there,\n\nWe noticed "${task.title}" is approaching its deadline. We recommend booking a focus block or rescheduling to prevent deadline collision.\n\nBest,\nLastMinute AI`;
        urgencyLevel = 'critical';
      }

      return NextResponse.json({ message, subject, urgencyLevel });
    }
  } catch (error: any) {
    console.error('API /api/ai/generate-notification error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

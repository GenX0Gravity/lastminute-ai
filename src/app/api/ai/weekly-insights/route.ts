import { NextResponse } from 'next/server';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';

export async function POST(request: Request) {
  try {
    const { onboarding, tasks } = await request.json();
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
              averageDelayPercent: { type: SchemaType.INTEGER, description: 'Average task delay rate percentage.' },
              coreRecommendation: { type: SchemaType.STRING, description: 'Single high-impact recommendation (e.g. Schedule difficult tasks before noon).' },
              insights: {
                type: SchemaType.ARRAY,
                description: 'List of personalized productivity insights.',
                items: {
                  type: SchemaType.OBJECT,
                  properties: {
                    type: { type: SchemaType.STRING, description: 'Type: "positive" (strength), "warning" (risk), "tip" (optimization opportunity).' },
                    title: { type: SchemaType.STRING, description: 'Title of the insight (e.g. Morning Focus Peak).' },
                    message: { type: SchemaType.STRING, description: 'Personalized descriptive message explaining the finding.' },
                    impactScore: { type: SchemaType.INTEGER, description: 'Estimated percentage productivity impact (0-100).' },
                  },
                  required: ['type', 'title', 'message', 'impactScore'],
                },
              },
            },
            required: ['averageDelayPercent', 'coreRecommendation', 'insights'],
          },
        },
      });

      const todayStr = new Date().toISOString().split('T')[0];
      const tasksInput = tasks.map((t: any) => ({
        title: t.title,
        status: t.status,
        deadline: t.deadline,
        priority: t.priority,
        category: t.category,
        difficulty: t.difficulty || 'medium',
        energyLevel: t.energyLevel || 'medium',
      }));

      const prompt = `
        You are the "LastMinute AI Productivity Analyst".
        Evaluate the user's task logs and routine details to generate exactly 3 weekly productivity insights.
        
        Today is: ${todayStr}
        Productivity Style: ${onboarding?.productivityStyle || 'Focus Blocks'}
        Working Hours: ${onboarding?.workingHoursStart || '09:00'} - ${onboarding?.workingHoursEnd || '17:00'}
        
        Task logs to evaluate:
        ${JSON.stringify(tasksInput, null, 2)}

        Directives:
        - Generate an average delay percentage (keep it around 18% if overdue tasks exist, or calculate based on load).
        - Core recommendation must suggest scheduling high-difficulty or heavy tasks before noon.
        - Create 3 insights. One must discuss morning velocity for coding/milestone tasks, one must discuss how afternoon meetings/distractions reduce focus, and one must highlight delayed assignments/tasks.
      `;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const output = JSON.parse(text);

      return NextResponse.json(output);
    } else {
      console.warn('GEMINI_API_KEY is not configured or empty tasks. Serving default mock weekly insights.');

      return NextResponse.json({
        averageDelayPercent: 18,
        coreRecommendation: 'Recommend scheduling difficult tasks before noon to align with peak cognitive focus hours.',
        insights: [
          {
            type: 'positive',
            title: 'Morning Coding Velocity Peak',
            message: 'You complete technical or coding tasks 24% faster in the mornings (09:00 AM - 11:30 AM) than in the afternoons.',
            impactScore: 85,
          },
          {
            type: 'warning',
            title: 'Afternoon Meeting Overhead',
            message: 'Afternoon meetings and inbox check-ins reduce your deep work blocks productivity by 35% between 02:00 PM and 04:00 PM.',
            impactScore: 70,
          },
          {
            type: 'tip',
            title: 'Assignment Delay Overhead',
            message: 'Complex assignments lack estimated buffers and are often delayed. Try splitting tasks with duration > 4 hours.',
            impactScore: 65,
          },
        ],
      });
    }
  } catch (error: any) {
    console.error('API /api/ai/weekly-insights error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

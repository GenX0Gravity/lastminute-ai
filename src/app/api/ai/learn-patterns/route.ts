import { NextResponse } from 'next/server';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';

export async function POST(request: Request) {
  try {
    const { tasks, profile } = await request.json();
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
              favoriteSchedule: { type: SchemaType.STRING },
              productivityPatterns: { type: SchemaType.STRING },
              commonMistakes: { type: SchemaType.STRING },
              frequentDelays: { type: SchemaType.STRING },
              preferredWorkStyle: { type: SchemaType.STRING },
              mostProductiveHours: { type: SchemaType.STRING },
              frequentlyUsedTags: { type: SchemaType.STRING },
              learningStyle: { type: SchemaType.STRING },
              newMemories: {
                type: SchemaType.ARRAY,
                description: 'Newly synthesized memory logs (exactly 3 items).',
                items: { type: SchemaType.STRING },
              },
            },
            required: [
              'favoriteSchedule', 'productivityPatterns', 'commonMistakes', 
              'frequentDelays', 'preferredWorkStyle', 'mostProductiveHours', 
              'frequentlyUsedTags', 'learningStyle', 'newMemories'
            ],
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
        tags: t.tags || [],
      }));

      const prompt = `
        You are the "LastMinute AI Cognitive Memory Core".
        Analyze the user's task history and profiles to synthesize persistent memory:
        
        Today is: ${todayStr}
        Profile options: ${JSON.stringify(profile || {})}

        Task logs:
        ${JSON.stringify(tasksInput, null, 2)}

        Determine:
        - favoriteSchedule (e.g. Focus blocks)
        - productivityPatterns (e.g. Completed technical items faster in mornings)
        - commonMistakes (e.g. Underestimating backend dev time)
        - frequentDelays (e.g. Late Friday deadlines)
        - preferredWorkStyle (e.g. Visual roadmaps)
        - mostProductiveHours (e.g. 09:00 AM - 12:00 PM)
        - frequentlyUsedTags (e.g. Coding, Setup)
        - learningStyle (e.g. Bite-sized subtask breakdowns)
        
        Synthesize exactly 3 new memory log entries.
      `;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const output = JSON.parse(text);

      return NextResponse.json(output);
    } else {
      console.warn('GEMINI_API_KEY is not configured. Serving mock cognitive profiles.');

      return NextResponse.json({
        favoriteSchedule: 'Focus blocks in the mornings',
        productivityPatterns: 'Technical coding tasks completed 24% faster in morning hours',
        commonMistakes: 'Underestimating Postgres schema migrations (avg delay: 4.2 hours)',
        frequentDelays: 'Friday afternoon submissions (average delay of 18%)',
        preferredWorkStyle: 'Visual Gantt timelines & Pomodoro timers',
        mostProductiveHours: '09:00 AM - 11:30 AM',
        frequentlyUsedTags: 'Coding, Setup, Dev, Audit',
        learningStyle: 'Bite-sized subtasks & step-by-step roadmaps',
        newMemories: [
          'Synthesized: User completes coding tasks 24% faster in the mornings.',
          'Synthesized: Detected high delay risk on late Friday afternoon tasks.',
          'Synthesized: Frequently used tags are "Coding" and "Setup".'
        ],
      });
    }
  } catch (error: any) {
    console.error('API /api/ai/learn-patterns error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';

export async function POST(request: Request) {
  try {
    const { messages, taskStats, onboarding, persona } = await request.json();

    const apiKey = process.env.GEMINI_API_KEY;

    // Local diagnostic formulas
    const overdueCount = taskStats?.overdueCount || 0;
    const highDifficultyCount = taskStats?.highDifficultyCount || 0;
    const totalEstHours = taskStats?.totalEstHours || 0;

    const stressScore = Math.min(100, Math.round((overdueCount * 15) + (highDifficultyCount * 10)));
    const burnoutScore = Math.min(100, Math.round((totalEstHours * 8) + (overdueCount * 5)));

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
                description: 'The response message from the coach tailored to the persona.',
              },
              dailyTip: {
                type: SchemaType.STRING,
                description: 'A time management or motivational tip related to the conversation.',
              },
            },
            required: ['response', 'dailyTip'],
          },
        },
      });

      let systemPrompt = '';
      if (persona === 'strict') {
        systemPrompt = `
          You are "The Strict Mentor" productivity coach in LastMinute AI.
          Persona characteristics:
          - Zero excuses, direct, performance-driven.
          - Call out slacking and procrastination.
          - Give firm, disciplined, actionable time management targets.
          - Use a serious, urging, motivating tone. Avoid soft language.
        `;
      } else if (persona === 'empathetic') {
        systemPrompt = `
          You are "The Empathetic Supporter" productivity coach in LastMinute AI.
          Persona characteristics:
          - Warm, caring, highly compassionate.
          - Prioritize stress reduction, mental well-being, and boundaries.
          - Suggest resting, taking breaks, and celebrate small wins.
          - Reassuring, friendly, and non-judgmental tone.
        `;
      } else {
        systemPrompt = `
          You are "The Analytical Strategist" productivity coach in LastMinute AI.
          Persona characteristics:
          - Data-driven, quantitative, structured.
          - Focus on progress percentages, time budgets, and optimization patterns.
          - Suggest structural adjustments, time-blocking shifts, and checklist splitting.
          - Objective, logical, and strategizing tone.
        `;
      }

      const conversationHistory = messages?.map((m: any) => `${m.role === 'user' ? 'User' : 'Coach'}: ${m.content}`).join('\n') || '';

      const prompt = `
        ${systemPrompt}
        
        Context details:
        - Current stress diagnostic score: ${stressScore}%
        - Current burnout diagnostic score: ${burnoutScore}%
        - User wake time: ${onboarding?.wakeTime || '07:00'}, sleep time: ${onboarding?.sleepTime || '23:00'}
        - Total tasks planned today: ${taskStats?.todayCount || 0}
        
        Conversation history so far:
        ${conversationHistory}
        
        Generate the Coach's next response and a matching dailyTip in JSON format.
      `;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const output = JSON.parse(text);

      return NextResponse.json({
        ...output,
        stressScore,
        burnoutScore,
      });
    } else {
      console.warn('GEMINI_API_KEY is not configured. Running mock AI coach responses.');

      let response = '';
      let dailyTip = '';

      const lastUserMsg = messages && messages.length > 0 ? messages[messages.length - 1].content : '';

      if (persona === 'strict') {
        response = `Let's cut the excuses. You have ${overdueCount} overdue tasks and your stress is at ${stressScore}%. Procrastination is what's holding you back. Stop planning and start executing the first item on your milestone task board right now.`;
        dailyTip = 'Eat the frog. Start your morning with the single hardest task on your list. Everything else feels easy after.';
      } else if (persona === 'empathetic') {
        response = `I notice your stress score is at ${stressScore}% with ${overdueCount} overdue tasks. Please don't be too hard on yourself. Let's take a deep breath. Focus on just one tiny task today, and then permit yourself to rest.`;
        dailyTip = 'Give yourself permission to pause. A 10-minute walk without screen time restores cognitive energy.';
      } else {
        response = `Analyzing metrics: Your workload efficiency indicates a burnout vulnerability score of ${burnoutScore}% due to a ${totalEstHours} hours time footprint. I recommend dividing your tasks into 45-minute blocks with 10-minute rest buffers.`;
        dailyTip = 'Batch similar tasks together. Context-switching wastes up to 20% of your daily productivity energy.';
      }

      // If user asks about morning planning or evening review specifically
      if (lastUserMsg.toLowerCase().includes('morning') || lastUserMsg.toLowerCase().includes('plan')) {
        response = `Welcome to your Morning Check-in. Today you have ${taskStats?.todayCount || 0} tasks lined up. Let's secure your highest energy hours for your top priorities. What is the one non-negotiable goal you must complete today?`;
      } else if (lastUserMsg.toLowerCase().includes('evening') || lastUserMsg.toLowerCase().includes('review')) {
        response = `Welcome to your Evening Review. Let's reflect: you completed progress checks on your tasks. Don't worry about what got pushed; we will recalibrate. What felt like your biggest roadblock today?`;
      }

      return NextResponse.json({
        response,
        dailyTip,
        stressScore,
        burnoutScore,
      });
    }
  } catch (error: any) {
    console.error('API /api/ai/coach error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

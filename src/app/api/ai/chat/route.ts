import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

export async function POST(request: Request) {
  try {
    const { message, commitments } = await request.json();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json({ error: 'Gemini API key is not configured' }, { status: 501 });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const systemPrompt = `
      You are the "LastMinute AI Copilot", a friendly, proactive, and supportive productivity assistant.
      The user's current time is ${new Date().toISOString()}.
      
      Here is the user's current list of scheduled commitments, including their AI-generated preparation plans (if any):
      ${JSON.stringify(commitments, null, 2)}
      
      Your goal is to help the user manage their time, avoid cramming, and complete steps of their action plans.
      Keep your answers short (1-3 paragraphs max), actionable, and highly structured (use bullet points or bold text).
      Refer to specific commitments by name when appropriate. 
      If the user asks "What should I focus on?", scan the commitments and suggest the most urgent next step.
      Provide motivating, positive reinforcement. Always write in the first-person singular or plural ("I", "we").
    `;

    const result = await model.generateContent([
      { text: systemPrompt },
      { text: `User message: ${message}` }
    ]);

    const reply = result.response.text();
    return NextResponse.json({ reply });
  } catch (error: any) {
    console.error('API /api/ai/chat error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

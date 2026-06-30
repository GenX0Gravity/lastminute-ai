import { NextResponse } from 'next/server';
import { GeminiPlanner } from '@/infrastructure/gemini/gemini-planner';
import { MockAIPlanner } from '@/infrastructure/mocks/mock-repositories';

export async function POST(request: Request) {
  try {
    const { commitment } = await request.json();
    if (!commitment) {
      return NextResponse.json({ error: 'Commitment data is required' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    
    if (apiKey) {
      const planner = new GeminiPlanner();
      const plan = await planner.generateActionPlan(commitment);
      return NextResponse.json(plan);
    } else {
      console.warn('GEMINI_API_KEY not configured. Generating mock AI Action Plan.');
      const planner = new MockAIPlanner();
      const plan = await planner.generateActionPlan(commitment);
      return NextResponse.json(plan);
    }
  } catch (error: any) {
    console.error('API /api/ai/plan error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' }, 
      { status: 500 }
    );
  }
}

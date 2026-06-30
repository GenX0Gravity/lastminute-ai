import { NextResponse } from 'next/server';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';

export async function POST(request: Request) {
  try {
    const { tasks } = await request.json();
    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey && tasks && tasks.length > 0) {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({
        model: 'gemini-2.5-flash',
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: SchemaType.ARRAY,
            description: 'List of AI decisions for each task.',
            items: {
              type: SchemaType.OBJECT,
              properties: {
                taskId: { type: SchemaType.STRING, description: 'ID of the task.' },
                classification: { 
                  type: SchemaType.STRING, 
                  description: 'Eisenhower classification: "do_first" (urgent & important), "schedule" (important, not urgent), "delegate" (urgent, not important), "eliminate" (neither).' 
                },
                confidenceScore: { type: SchemaType.INTEGER, description: 'AI confidence score percentage (0-100).' },
                reasoningChain: {
                  type: SchemaType.ARRAY,
                  description: 'Step-by-step reasoning chain explaining the decision logic.',
                  items: { type: SchemaType.STRING },
                },
                explanation: { type: SchemaType.STRING, description: 'A concise summary of the decision rationale.' },
                recommendedAction: { type: SchemaType.STRING, description: 'Specific actionable remedy recommended by the AI.' },
              },
              required: ['taskId', 'classification', 'confidenceScore', 'reasoningChain', 'explanation', 'recommendedAction'],
            },
          },
        },
      });

      const todayStr = new Date().toISOString().split('T')[0];
      const tasksInput = tasks.map((t: any) => ({
        id: t.id,
        title: t.title,
        description: t.description || '',
        deadline: t.deadline,
        priority: t.priority,
        status: t.status,
        difficulty: t.difficulty || 'medium',
        energyLevel: t.energyLevel || 'medium',
      }));

      const prompt = `
        You are the "LastMinute AI Decision Engine".
        Analyze the following tasks and classify each into the Eisenhower Matrix quadrants:
        - "do_first": Urgent and Important. Immediate attention required.
        - "schedule": Important but not Urgent. Can be scheduled for later.
        - "delegate": Urgent but not Important. Can be handed off or automated.
        - "eliminate": Neither. Low value or unnecessary. Recommend removal.

        Today is: ${todayStr}

        Task list to evaluate:
        ${JSON.stringify(tasksInput, null, 2)}

        For each task, provide a step-by-step reasoning chain (3-4 points outlining the decision process) and a confidence score between 0 and 100.
      `;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const output = JSON.parse(text);

      return NextResponse.json({ decisions: output });
    } else {
      console.warn('GEMINI_API_KEY not configured or empty tasks. Generating mock decisions.');
      
      const decisions = tasks?.map((t: any) => {
        const isOverdue = new Date(t.deadline) < new Date();
        const isHigh = t.priority === 'high';
        
        let classification: 'do_first' | 'schedule' | 'delegate' | 'eliminate' = 'schedule';
        let score = 85;
        let reasoning: string[] = [];
        let action = '';
        let explanation = '';

        if (isOverdue || (isHigh && !t.completed)) {
          classification = 'do_first';
          score = 92;
          reasoning = [
            `1. Checked deadline: ${t.deadline} is near or past due.`,
            `2. Evaluated priority: Task priority is set to ${t.priority}.`,
            `3. Assessed completion: Status is active.`,
            `4. Classify as Do First due to imminent deadline impact.`
          ];
          explanation = 'Imminent deadline conflict detected with high priority. Requires immediate execution.';
          action = 'Launch Deep Focus session on this task immediately.';
        } else if (t.title.toLowerCase().includes('email') || t.title.toLowerCase().includes('cleanup')) {
          classification = 'delegate';
          score = 78;
          reasoning = [
            `1. Evaluated complexity of: "${t.title}".`,
            `2. Identified routine administrative category.`,
            `3. Classify as Delegate to save peak energy for milestone projects.`
          ];
          explanation = 'Low cognitive load administrative task. Can be automated or delegated.';
          action = 'Outsource or schedule for automated email sorting.';
        } else if (t.title.toLowerCase().includes('browse') || t.title.toLowerCase().includes('social')) {
          classification = 'eliminate';
          score = 95;
          reasoning = [
            `1. Analyzed task title for alignment with onboarding goals.`,
            `2. Detected non-essential scrolling/browsing indicators.`,
            `3. Classify as Eliminate to prevent procrastination loops.`
          ];
          explanation = 'Identified as low-value trigger with potential distraction risk.';
          action = 'Remove this task to maintain concentration on priority milestones.';
        } else {
          classification = 'schedule';
          score = 80;
          reasoning = [
            `1. Checked deadline and priority constraints.`,
            `2. Identified as important for milestones but has sufficient timeline buffer.`,
            `3. Classify as Schedule to balance current daily focus limits.`
          ];
          explanation = 'Important task with a comfortable buffer. Recommended for scheduled execution.';
          action = 'Book a 45-minute focus session for tomorrow afternoon.';
        }

        return {
          taskId: t.id,
          classification,
          confidenceScore: score,
          reasoningChain: reasoning,
          explanation,
          recommendedAction: action,
        };
      }) || [];

      return NextResponse.json({ decisions });
    }
  } catch (error: any) {
    console.error('API /api/ai/decide-tasks error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

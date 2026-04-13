export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = session.user as { role?: string };
    if (user.role !== 'admin') return NextResponse.json({ error: 'Admin only' }, { status: 403 });

    const idea = await prisma.adminIdea.findUnique({ where: { id: params.id } });
    if (!idea) return NextResponse.json({ error: 'Idea not found' }, { status: 404 });

    const apiKey = process.env.ABACUSAI_API_KEY;
    if (!apiKey) return NextResponse.json({ error: 'LLM API not configured' }, { status: 500 });

    const systemPrompt = `You are a senior product manager and technical architect for Semona's Dreams — a Next.js platform that transforms books into AI-generated cinematic movies. The tech stack is:
- Next.js 14 (App Router)
- Prisma + PostgreSQL
- NextAuth.js (credentials)
- Tailwind CSS + Framer Motion
- Stripe subscriptions (Storyteller $9.99, Visionary $24.99, Studio $49.99)
- AWS S3 for file storage
- Abacus AI LLM APIs for text/image generation
- FFmpeg API for video assembly
- Multi-provider video chain (Higgsfield, Luma AI, Kling AI, Ken Burns fallback)

Given a feature idea, generate a detailed, actionable prompt that can be given to an AI coding assistant to implement the feature. The prompt should:
1. Clearly describe the feature and its user-facing behavior
2. List specific files to create or modify
3. Describe database schema changes if needed
4. Detail the API endpoints required
5. Describe the UI components and their behavior
6. Note any edge cases or gotchas
7. Specify the acceptance criteria

Write the prompt in second person ("You will...", "Create a...") and be specific enough that the assistant can implement it without further clarification.`;

    const userPrompt = `Feature Idea: ${idea.title}\n\nDescription: ${idea.description || 'No additional details provided.'}\n\nCategory: ${idea.category}\nPriority: ${idea.priority}\n\nGenerate a comprehensive implementation prompt for this feature.`;

    const resp = await fetch('https://apps.abacus.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    if (!resp.ok) {
      console.error('LLM API error:', resp.status);
      return NextResponse.json({ error: 'AI generation failed' }, { status: 500 });
    }

    const data = await resp.json();
    const prompt = data.choices?.[0]?.message?.content || '';

    // Save the generated prompt to the idea
    await prisma.adminIdea.update({
      where: { id: params.id },
      data: { aiPrompt: prompt },
    });

    return NextResponse.json({ prompt });
  } catch (err) {
    console.error('Error generating prompt:', err);
    return NextResponse.json({ error: 'Failed to generate prompt' }, { status: 500 });
  }
}

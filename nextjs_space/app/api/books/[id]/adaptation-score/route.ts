import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { userCanAccessBook } from '@/lib/book-access';

export const dynamic = 'force-dynamic';

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const accessBook = await userCanAccessBook(user.id, params.id);
    if (!accessBook) return NextResponse.json({ error: 'Book not found' }, { status: 404 });

    const book = await prisma.book.findFirst({
      where: { id: params.id },
      select: { id: true, title: true, author: true, genre: true, description: true, extractedText: true, adaptationScore: true, adaptationAnalysis: true },
    });
    if (!book) return NextResponse.json({ error: 'Book not found' }, { status: 404 });

    // If already scored, return cached
    if (book.adaptationScore && book.adaptationAnalysis) {
      return NextResponse.json({ score: book.adaptationScore, analysis: JSON.parse(book.adaptationAnalysis) });
    }

    // Use LLM to generate adaptation score
    const textSample = (book.extractedText || '').slice(0, 4000);
    const prompt = `You are a Hollywood film development expert. Analyze this book for cinematic adaptation potential.

Title: ${book.title}
Author: ${book.author}
Genre: ${book.genre || 'Unknown'}
Description: ${book.description || 'N/A'}

Text excerpt:
${textSample}

Rate this book on a 1-100 scale for cinematic adaptation potential. Provide scores in these categories:
- visual: How visually compelling would scenes be? (1-100)
- dialogue: Quality of dialogue for screen adaptation? (1-100)
- pacing: How well does the pacing translate to film? (1-100)
- emotional: Emotional depth and audience connection? (1-100)
- worldbuilding: Richness of the world for visual storytelling? (1-100)
- overall: Overall adaptation score (1-100)
- summary: A 2-3 sentence cinematic pitch

Respond ONLY with valid JSON:
{"visual": number, "dialogue": number, "pacing": number, "emotional": number, "worldbuilding": number, "overall": number, "summary": "string"}`;

    const llmRes = await fetch('https://routellm.abacus.ai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.ABACUSAI_API_KEY}` },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        max_tokens: 500,
      }),
    });

    if (!llmRes.ok) return NextResponse.json({ error: 'AI analysis failed' }, { status: 500 });

    const llmData = await llmRes.json();
    const content = llmData.choices?.[0]?.message?.content || '';

    // Parse JSON from response
    let analysis;
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      analysis = JSON.parse(jsonMatch?.[0] || content);
    } catch {
      return NextResponse.json({ error: 'Failed to parse AI response' }, { status: 500 });
    }

    const overallScore = Math.min(100, Math.max(1, Math.round(analysis.overall || 50)));

    // Save to DB
    await prisma.book.update({
      where: { id: book.id },
      data: { adaptationScore: overallScore, adaptationAnalysis: JSON.stringify(analysis) },
    });

    return NextResponse.json({ score: overallScore, analysis });
  } catch (err) {
    console.error('Adaptation score error:', err);
    return NextResponse.json({ error: 'Failed to generate adaptation score' }, { status: 500 });
  }
}

export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const accessCheck = await userCanAccessBook(user.id, params.id);
    if (!accessCheck) return NextResponse.json({ error: 'Book not found' }, { status: 404 });

    const book = await prisma.book.findFirst({
      where: { id: params.id },
      select: { adaptationScore: true, adaptationAnalysis: true },
    });
    if (!book) return NextResponse.json({ error: 'Book not found' }, { status: 404 });

    if (!book.adaptationScore) return NextResponse.json({ score: null, analysis: null });

    return NextResponse.json({
      score: book.adaptationScore,
      analysis: book.adaptationAnalysis ? JSON.parse(book.adaptationAnalysis) : null,
    });
  } catch (err) {
    console.error('Get adaptation score error:', err);
    return NextResponse.json({ error: 'Failed to get adaptation score' }, { status: 500 });
  }
}

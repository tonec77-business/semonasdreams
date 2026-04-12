export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { logUsage } from '@/lib/usage-tracking';

const LLM_API_URL = 'https://routellm.abacus.ai/v1/chat/completions';

// GET /api/books/[id]/plot-points - Get existing plot points for a book
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const chapterIndex = searchParams.get('chapter');

    const where: { bookId: string; chapterIndex?: number; isActive?: boolean } = {
      bookId: params.id,
      isActive: true,
    };
    if (chapterIndex) {
      where.chapterIndex = parseInt(chapterIndex, 10);
    }

    const plotPoints = await prisma.plotPoint.findMany({
      where,
      include: {
        branches: {
          select: {
            id: true,
            title: true,
            premise: true,
            status: true,
            videoUrl: true,
            thumbnailUrl: true,
            likes: true,
            views: true,
            user: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: [{ chapterIndex: 'asc' }, { orderIndex: 'asc' }],
    });

    return NextResponse.json({ plotPoints });
  } catch (err) {
    console.error('Get plot points error:', err);
    return NextResponse.json({ error: 'Failed to fetch plot points' }, { status: 500 });
  }
}

// POST /api/books/[id]/plot-points - Analyze chapter and identify plot points
export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { chapterIndex } = await request.json();
    if (typeof chapterIndex !== 'number') {
      return NextResponse.json({ error: 'chapterIndex is required' }, { status: 400 });
    }

    // Get the book and chapter text
    const book = await prisma.book.findFirst({
      where: { id: params.id },
      select: { id: true, title: true, chapterData: true, userId: true },
    });

    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }

    // Parse chapter data
    let chapters: Array<{ title: string; text: string; content?: string }> = [];
    try {
      chapters = JSON.parse(book.chapterData || '[]');
    } catch {
      return NextResponse.json({ error: 'Invalid chapter data' }, { status: 400 });
    }

    const chapter = chapters[chapterIndex];
    if (!chapter) {
      return NextResponse.json({ error: 'Chapter not found' }, { status: 404 });
    }

    const chapterText = (chapter.text || chapter.content || '').substring(0, 12000); // Limit for API
    if (!chapterText) {
      return NextResponse.json({ error: 'Chapter has no text content' }, { status: 400 });
    }

    // Use LLM to identify key plot points
    const analysisPrompt = `Analyze this book chapter and identify 3-5 KEY DECISION POINTS or TURNING MOMENTS where the story could have gone differently.

For each plot point, identify:
1. title: A compelling title (e.g., "The Forbidden Choice")
2. description: Brief description of what happens (1-2 sentences)
3. originalText: The exact passage/quote from the text (50-100 words)
4. decisionType: One of 'choice', 'conflict', 'revelation', 'turning_point'
5. stakesLevel: One of 'low', 'medium', 'high', 'critical'
6. alternatives: Array of 3 possible "What If" scenarios (each 1 sentence describing an alternative path)

Chapter Text:
"""
${chapterText}
"""

Respond with ONLY valid JSON:
{
  "plotPoints": [
    {
      "title": "...",
      "description": "...",
      "originalText": "...",
      "decisionType": "...",
      "stakesLevel": "...",
      "alternatives": ["What if...", "What if...", "What if..."]
    }
  ]
}`;

    const llmRes = await fetch(LLM_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4.1',
        messages: [{ role: 'user', content: analysisPrompt }],
        max_tokens: 4000,
        response_format: { type: 'json_object' },
      }),
    });

    if (!llmRes.ok) {
      throw new Error('LLM analysis failed');
    }

    const llmData = await llmRes.json();
    const rawContent = llmData?.choices?.[0]?.message?.content || '{}';
    
    let parsed: { plotPoints?: Array<{
      title: string;
      description: string;
      originalText: string;
      decisionType: string;
      stakesLevel: string;
      alternatives: string[];
    }> };
    try {
      parsed = JSON.parse(rawContent);
    } catch {
      throw new Error('Failed to parse LLM response');
    }

    const identifiedPoints = parsed.plotPoints || [];

    // Log usage
    await logUsage({
      userId,
      operationType: 'scene_analysis',
      model: 'gpt-4.1',
      inputTokens: Math.round(chapterText.length / 4),
      outputTokens: Math.round(rawContent.length / 4),
      metadata: { type: 'plot_point_analysis', bookId: params.id, chapterIndex },
    });

    // Delete existing plot points for this chapter and recreate
    await prisma.plotPoint.deleteMany({
      where: { bookId: params.id, chapterIndex },
    });

    // Create new plot points
    const createdPoints = await Promise.all(
      identifiedPoints.map((pp, idx) =>
        prisma.plotPoint.create({
          data: {
            bookId: params.id,
            chapterIndex,
            orderIndex: idx,
            title: pp.title || `Plot Point ${idx + 1}`,
            description: pp.description || '',
            originalText: pp.originalText || '',
            decisionType: pp.decisionType || 'choice',
            stakesLevel: pp.stakesLevel || 'medium',
            alternatives: pp.alternatives || [],
          },
        })
      )
    );

    return NextResponse.json({
      message: `Identified ${createdPoints.length} plot points`,
      plotPoints: createdPoints,
    });
  } catch (err) {
    console.error('Plot point analysis error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Analysis failed' },
      { status: 500 }
    );
  }
}

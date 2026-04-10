export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { email: session.user.email! } });
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const { audienceType, platform, count = 5 } = await req.json();

    // Get existing handles to avoid duplicates
    const existing = await prisma.outreachContact.findMany({ select: { handle: true } });
    const existingHandles = existing.map(c => c.handle.toLowerCase());

    const audienceDescriptions: Record<string, string> = {
      bookstagrammer: 'Instagram accounts that post aesthetic book photos, reviews, and reading content (BookTok/Bookstagram). Focus on accounts with 1K-50K followers who post about classic literature, gothic fiction, sci-fi, fantasy, or literary fiction.',
      author: 'Self-published or indie authors who actively promote their books on social media. Look for authors in genres like literary fiction, fantasy, sci-fi, horror, romance, and historical fiction who might want to turn their books into cinematic AI videos.',
      book_lover: 'Passionate readers and book club organizers who share recommendations and reading lists. Focus on those who love classic literature, public domain books, and visual storytelling.',
      educator: 'Teachers, professors, and educational content creators who use literature in their curriculum. They could use AI book-to-movie adaptations as teaching tools.',
      publisher: 'Small press publishers, literary agents, and publishing industry professionals who might be interested in AI video adaptations as a marketing tool for their catalog.',
      influencer: 'Content creators and influencers in the entertainment, tech, or lifestyle space who cover AI tools, creative technology, or digital storytelling.',
    };

    const audienceDesc = audienceDescriptions[audienceType] || audienceDescriptions.bookstagrammer;
    const platformLabel = platform === 'linkedin' ? 'LinkedIn' : platform === 'twitter' ? 'X/Twitter' : platform === 'threads' ? 'Threads' : 'Instagram';

    const prompt = `You are a growth marketing expert for Semona's Dreams, an AI platform that transforms books into cinematic movies. Generate ${count} realistic outreach target suggestions for ${platformLabel}.

Target audience: ${audienceDesc}

For each target, provide:
- name: A realistic name for someone in this niche
- handle: A realistic ${platformLabel} handle (with @ prefix)
- followerCount: Estimated followers (number only)
- notes: 2-3 sentences about why they'd be a good outreach target and what angle to pitch them
- audienceType: "${audienceType}"

Do NOT include any of these existing handles: ${existingHandles.slice(0, 50).join(', ')}

IMPORTANT: Make these realistic and actionable. Include specific niche details that would help craft a personalized message. Think about what content they post, what they care about, and how Semona's Dreams would benefit them specifically.

Return ONLY a JSON array of objects with these exact fields: name, handle, followerCount, notes, audienceType. No markdown, no explanation.`;

    const res = await fetch('https://api.abacus.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.ABACUSAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.9,
        max_tokens: 2000,
      }),
    });

    const data = await res.json();
    const content = data.choices?.[0]?.message?.content || '[]';
    
    // Parse JSON from response (handle markdown code blocks)
    let suggestions;
    try {
      const cleaned = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      suggestions = JSON.parse(cleaned);
    } catch {
      suggestions = [];
    }

    // Filter out any that match existing handles
    const filtered = suggestions.filter((s: { handle: string }) => 
      !existingHandles.includes(s.handle?.toLowerCase())
    );

    return NextResponse.json({ suggestions: filtered });
  } catch (err) {
    console.error('Suggest targets error:', err);
    return NextResponse.json({ error: 'Failed to generate suggestions' }, { status: 500 });
  }
}

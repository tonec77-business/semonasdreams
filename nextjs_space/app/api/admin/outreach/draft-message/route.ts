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
    const { name, handle, platform, audienceType, notes, messageType } = await req.json();

    const platformLabel = platform === 'linkedin' ? 'LinkedIn' : platform === 'twitter' ? 'X/Twitter' : platform === 'threads' ? 'Threads' : 'Instagram';

    const toneGuide: Record<string, string> = {
      author_pitch: 'Professional but warm. Position Semona\'s Dreams as a marketing tool — they can turn their books into cinematic trailers. Mention the free author trial month.',
      book_lover_dm: 'Casual and enthusiastic. Connect over shared love of books. Mention the free Site Library with 400+ classic books they can watch as movies.',
      classic_lit_fan: 'Literary and appreciative. Reference specific classic books. Mention Dracula, Pride & Prejudice, Frankenstein — available free on the platform.',
      fantasy_reader: 'Excited and imaginative. Appeal to their love of worldbuilding and visual storytelling. Mention how AI brings fantasy worlds to life.',
      romance_reader: 'Warm and inviting. Focus on how cinematic scenes bring romantic moments to life. Mention the emotional impact of narration + visuals.',
      custom: 'Friendly and professional. Adapt the tone to the specific context provided in the notes.',
    };

    const tone = toneGuide[messageType] || toneGuide.custom;

    const prompt = `Write a personalized ${platformLabel} DM (direct message) for outreach on behalf of Semona's Dreams — an AI platform that transforms books into cinematic movies with AI illustrations, narration, and motion.

Recipient:
- Name: ${name}
- Handle: ${handle}
- Audience Type: ${audienceType}
- Platform: ${platformLabel}
${notes ? `- Notes about them: ${notes}` : ''}

Tone guide: ${tone}

Rules:
- Keep it under 250 words (DM-appropriate length)
- Open with something personal/specific to them (not generic "Hey!")
- Include ONE specific value prop for their situation
- End with a soft CTA (question, not hard sell)
- Include a link to semonasdreams.com
- Sound human, not corporate
- Use their first name
- No emojis in first line

Return ONLY the message text. No quotes, no explanation, no subject line.`;

    const res = await fetch('https://api.abacus.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.ABACUSAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.8,
        max_tokens: 500,
      }),
    });

    const data = await res.json();
    const message = data.choices?.[0]?.message?.content?.trim() || '';

    return NextResponse.json({ message });
  } catch (err) {
    console.error('Draft message error:', err);
    return NextResponse.json({ error: 'Failed to generate message' }, { status: 500 });
  }
}

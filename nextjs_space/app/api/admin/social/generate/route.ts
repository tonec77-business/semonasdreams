export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.ABACUSAI_API_KEY,
  baseURL: 'https://routellm.abacus.ai/v1',
});

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return null;
  const user = await prisma.user.findUnique({ where: { email: session.user.email! } });
  if (!user || user.role !== 'admin') return null;
  return user;
}

export async function POST() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  try {
    // Get recent posts to avoid repetition
    const recentPosts = await prisma.socialPost.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: { caption: true, postType: true },
    });

    const recentCaptions = recentPosts.map(p => `[${p.postType}] ${p.caption.slice(0, 100)}`).join('\n');

    const completion = await openai.chat.completions.create({
      model: 'gpt-4.1-mini',
      temperature: 0.9,
      messages: [
        {
          role: 'system',
          content: `You are a human social media creator (NOT a corporate brand manager) for Semona's Dreams — a small startup (semonasdreams.com) that transforms books into cinematic movies using AI. The founder is passionate about books and cinema. Hummingbird logo, gold/cinema aesthetic.

CRITICAL WRITING RULES — Make it sound HUMAN, not AI:
- Write like a real person talking to friends, NOT a marketing department
- Use casual, conversational language. "honestly", "low-key", "ngl", "idk about you but..."
- Vary sentence length. Mix short punchy lines with longer thoughts
- Include personal opinions and hot takes about books/movies
- Use imperfect grammar occasionally — start sentences with "And" or "But", use fragments
- DON'T start every post with a question. Mix it up: start with a statement, a reaction, a hot take, or a story
- DON'T use corporate phrases like "Introducing", "We're excited to", "Discover", "Unlock", "Elevate", "Transform your"
- DON'T overuse emojis — 2-4 per post max, placed naturally, not at the start of every line
- Sound like someone who genuinely loves books, not someone selling a product
- The CTA should feel like a casual suggestion, not a sales pitch
- Hashtags should mix popular and niche bookish community tags

Generate exactly 3 Instagram posts as a JSON array. MUST include at least 1 Reel. Each post object must have:
- "postType": one of "feed", "reel", "carousel"
- "caption": full caption written like a REAL HUMAN (max 2200 chars). For reels, include a scroll-stopping hook in the first line.
- "hashtags": 12-18 relevant hashtags as a string
- "imagePrompt": for feed/carousel: describe the visual. For reels: describe the EXACT video concept step-by-step (what to film, text overlays, suggested audio, duration 15-30 sec, transitions)
- "notes": posting strategy (best time, first comment strategy, engagement tips). For reels: filming instructions.

REEL IDEAS: screen recording of book→movie transformation, "POV: your book became a movie" reveal, book passage vs cinematic scene side-by-side, "books I'd turn into movies" ranking, trending audio + book aesthetic montage, "tell me a book and I'll show you it as a movie scene" engagement bait.

Vary content: hot takes, behind-the-scenes, engagement posts, literary appreciation, Reel concepts.
Do NOT repeat topics from these recent posts:
${recentCaptions || '(none yet)'}`,
        },
        {
          role: 'user',
          content: 'Generate 3 fresh Instagram posts for this week — make sure at least 1 is a Reel.',
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content || '[]';
    // Extract JSON from possible markdown
    const jsonMatch = raw.match(/\[\s*\{[\s\S]*\}\s*\]/);
    const posts: Array<{
      postType: string;
      caption: string;
      hashtags: string;
      imagePrompt: string;
      notes: string;
    }> = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(raw);

    // Save to database
    const created = await Promise.all(
      posts.map((p) =>
        prisma.socialPost.create({
          data: {
            platform: 'instagram',
            postType: p.postType || 'feed',
            caption: p.caption,
            hashtags: p.hashtags || null,
            imagePrompt: p.imagePrompt || null,
            notes: p.notes || null,
            status: 'draft',
          },
        })
      )
    );

    return NextResponse.json({ posts: created, count: created.length });
  } catch (err) {
    console.error('Social post generation error:', err);
    return NextResponse.json({ error: 'Failed to generate posts' }, { status: 500 });
  }
}

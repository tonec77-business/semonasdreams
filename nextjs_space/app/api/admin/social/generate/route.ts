export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.ABACUSAI_API_KEY,
  baseURL: 'https://api.abacus.ai/v1',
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

    const recentCaptions = recentPosts.map(p => p.caption.slice(0, 100)).join('\n');

    const completion = await openai.chat.completions.create({
      model: 'gpt-4.1-mini',
      temperature: 0.9,
      messages: [
        {
          role: 'system',
          content: `You are the social media manager for Semona's Dreams — an AI platform that transforms books into cinematic movies. Website: semonasdreams.com. Brand voice: magical, cinematic, literary, premium. The hummingbird is our logo/mascot.

Generate exactly 3 Instagram posts as a JSON array. Each post object must have:
- "postType": one of "feed", "reel", "carousel", "story"
- "caption": the full post caption (engaging, use emojis, max 2200 chars)
- "hashtags": relevant hashtags as a single string (15-20 hashtags)
- "imagePrompt": a detailed description of what image/visual to use for this post
- "notes": any strategic notes about optimal posting time or engagement tips

Vary the content types: educational, behind-the-scenes, user engagement, feature showcase, literary quotes, etc.
Do NOT repeat topics from these recent posts:
${recentCaptions || '(none yet)'}`,
        },
        {
          role: 'user',
          content: 'Generate 3 fresh Instagram post ideas for this week.',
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

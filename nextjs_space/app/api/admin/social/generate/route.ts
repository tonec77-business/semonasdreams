export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.ABACUSAI_API_KEY,
  baseURL: 'https://apps.abacus.ai/v1',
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
          content: `You ARE Antonio — the founder of Semona's Dreams (semonasdreams.com), a small Portland-based startup that transforms books into cinematic movies using AI. You are NOT an AI. You're writing your own Instagram posts. Hummingbird logo, gold/cinema aesthetic.

=== HUMANIZATION RULES (FOLLOW EXACTLY) ===

VOICE: First person "I" always. Sound like you're texting a friend who loves books. Have real opinions and hot takes. Use casual language naturally — "honestly", "ngl", "okay but", "hear me out". Be vulnerable sometimes. Reference specific books, scenes, or things happening in your life.

SENTENCE STRUCTURE:
- NEVER use parallel structure in lists (AI pattern)
- Vary length dramatically. One word. Then longer thoughts.
- Start sentences with "And", "But", "Like", "So" sometimes
- Fragments are good. "Chills. Literal chills."
- Dashes and ellipses — like this... are natural
- NEVER use semicolons

BANNED: "Introducing", "We're excited", "Discover", "Unlock", "Elevate", "Transform your", "Dive into", "Embark on", "Journey", "Immerse yourself", "Unleash", "In today's world", "Game-changer", "Next level", "Imagine a world where", "Picture this", "Seamlessly", "Effortlessly", "Cutting-edge", "Revolutionary", "Groundbreaking". No emoji-starting lines. No identical-grammar lists.

EMOJIS: 2-3 max, scattered naturally. Never start lines with emojis.
CTA: Casual throwaway: "link in bio if you're curious" — never "Visit semonasdreams.com today!"

Generate exactly 4 social media posts as a JSON array — 2 for Instagram, 2 for TikTok. Each object MUST include:
- "platform": "instagram" or "tiktok"
- "postType": "feed", "reel", or "carousel" (for IG), or "tiktok_video" (for TikTok)
- "caption": full human-written caption. IG max 2200 chars. TikTok max 300 chars. For video posts, hook in first line.
- "hashtags": 12-18 hashtags for IG, 3-6 for TikTok (mix popular + niche bookish)
- "videoScript": (REQUIRED for TikTok, optional for IG Reels) Shot-by-shot video script with:
  * Total duration (15-60s)
  * Exact timing per shot: "0-2s: [face to camera] 'Okay so—' [jump cut]"
  * Text overlay copy + when it appears
  * Transitions (jump cut, swipe, zoom)
  * Specific sound/song suggestion
  * End screen CTA
- "imagePrompt": For IG: cinematographer's shot list with camera, lens, lighting, color. For TikTok: the KEY "scroll-stopper" frame — the most dramatic visual moment that makes someone stop mid-scroll. Always: "dark luxury aesthetic, gold accents (#D4AF37), black (#0a0a0a)"
- "notes": posting strategy, optimal time (Pacific), engagement hooks, for TikTok: specific trending sound name + why the format works

TIKTOK RULES (MAKE THESE HIT):
- Every TikTok = a VIDEO concept. Never a static image. Screen recordings, face-to-camera, green screen, fast cuts.
- Short captions (<300 chars), 3-6 hashtags (#BookTok #FYP #AIMovie)
- Hook in FIRST 1-2 SECONDS — pattern interrupt, start mid-action, show result first
- Raw/unhinged > polished. Think 22-year-old BookTok creator energy, not brand voice.
- Name SPECIFIC trending sounds/songs
- End with engagement bait: "comment your book", "which hits different?", "part 2?"
- Formats: green screen reactions, tier lists, storytime, "POV:", screen recording speedruns, duet reactions, "things that just make sense"

Vary content: hot takes, behind-the-scenes, engagement posts, trend-jacking, founder stories.
Do NOT repeat topics from these recent posts:
${recentCaptions || '(none yet)'}`,
        },
        {
          role: 'user',
          content: 'Generate 4 fresh social media posts — 2 Instagram (1 feed + 1 Reel) and 2 TikTok videos.',
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content || '[]';
    // Extract JSON from possible markdown
    const jsonMatch = raw.match(/\[\s*\{[\s\S]*\}\s*\]/);
    const posts: Array<{
      platform?: string;
      postType: string;
      caption: string;
      hashtags: string;
      imagePrompt: string;
      notes: string;
    }> = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(raw);

    // Save to database — normalize hashtags, combine videoScript + notes for TikTok
    const created = await Promise.all(
      posts.map((p) => {
        const videoScript = (p as Record<string, unknown>).videoScript as string | undefined;
        const combinedNotes = [
          videoScript ? `🎬 VIDEO SCRIPT:\n${videoScript}` : '',
          p.notes ? `📋 STRATEGY:\n${p.notes}` : '',
        ].filter(Boolean).join('\n\n') || null;

        return prisma.socialPost.create({
          data: {
            platform: p.platform || 'instagram',
            postType: p.postType || 'feed',
            caption: p.caption,
            hashtags: Array.isArray(p.hashtags) ? p.hashtags.join(' ') : (p.hashtags || null),
            imagePrompt: p.imagePrompt || null,
            notes: combinedNotes,
            status: 'draft',
          },
        });
      })
    );

    return NextResponse.json({ posts: created, count: created.length });
  } catch (err) {
    console.error('Social post generation error:', err);
    return NextResponse.json({ error: 'Failed to generate posts' }, { status: 500 });
  }
}

export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendLinkedInSocialEmail } from '@/lib/notifications';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.ABACUSAI_API_KEY,
  baseURL: 'https://routellm.abacus.ai/v1',
});

// This endpoint is called by the scheduled task on Tue/Thu/Sat
// Secured by bearer token
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  const expectedToken = process.env.SOCIAL_CRON_SECRET || process.env.ABACUSAI_API_KEY;
  if (!authHeader || authHeader !== `Bearer ${expectedToken}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const today = new Date();
    const dayOfWeek = today.toLocaleDateString('en-US', { weekday: 'long' });

    // Check if a LinkedIn post was already generated today
    const startOfDay = new Date(today); startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(today); endOfDay.setHours(23, 59, 59, 999);

    const existingPost = await prisma.socialPost.count({
      where: {
        platform: 'linkedin',
        createdAt: { gte: startOfDay, lte: endOfDay },
      },
    });

    if (existingPost > 0) {
      return NextResponse.json({
        success: true,
        message: 'LinkedIn post already generated for today',
        postsGenerated: 0,
      });
    }

    // Get recent LinkedIn posts to avoid repetition
    const recentPosts = await prisma.socialPost.findMany({
      where: { platform: 'linkedin' },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: { caption: true, postType: true },
    });
    const recentCaptions = recentPosts.map(p => `[${p.postType}] ${p.caption.slice(0, 100)}`).join('\n');

    // Day-specific content themes
    const dayThemes: Record<string, string> = {
      Tuesday: 'THOUGHT LEADERSHIP / INDUSTRY INSIGHT — Share a perspective on AI in publishing, book marketing, or the future of storytelling. Position yourself as a forward-thinking founder.',
      Thursday: 'PLATFORM SHOWCASE / BEHIND-THE-SCENES — Show off what the platform can do, share a demo or transformation example, or pull back the curtain on how the tech works.',
      Saturday: 'PERSONAL FOUNDER STORY / MILESTONE — Share something personal about the journey. A lesson learned, a milestone hit, a Portland moment, or why you started Semona\'s Dreams.',
    };

    const todayTheme = dayThemes[dayOfWeek] || 'GENERAL — Share something valuable about the intersection of AI, books, and cinema.';

    const completion = await openai.chat.completions.create({
      model: 'gpt-4.1-mini',
      temperature: 0.8,
      messages: [
        {
          role: 'system',
          content: `You are the LinkedIn content strategist for Antonio, founder of Semona's Dreams (semonasdreams.com) — a patent-pending AI platform based in Portland, Oregon that transforms books into cinematic movie-style trailers with AI-generated scenes, narration, and music.

Antonio's LinkedIn voice:
- Professional but warm and approachable
- Passionate about the intersection of books, AI, and cinema
- Founder energy — shares lessons, insights, and behind-the-scenes honestly
- Portland-based, loves the local creative community
- NOT corporate-speak. NOT buzzword-heavy. Authentic and thoughtful.
- Occasionally uses storytelling to make a point
- Balances sharing value with subtle promotion of the platform

Today is ${dayOfWeek}.
Today's theme: ${todayTheme}

LINKEDIN BEST PRACTICES:
- Hook in the first 2 lines (this is what shows before "see more")
- Use line breaks generously — LinkedIn readers scan, not read
- 1300-2000 characters is the sweet spot
- End with a question or conversation starter to drive comments
- Include 3-5 relevant hashtags at the end (not too many)
- Don't use emojis at the start of every line — sprinkle 2-4 naturally
- Include a subtle CTA like "Check it out → semonasdreams.com/showcase" but don't lead with it

Generate exactly 1 LinkedIn post as a JSON object with:
- "postType": "linkedin_post"
- "caption": the full post text (1300-2000 chars)
- "hashtags": 3-5 LinkedIn-appropriate hashtags as a string
- "imagePrompt": describe an ideal image to pair with this post (could be a screenshot, cinematic scene, infographic idea, or photo suggestion)
- "notes": posting tips — best time to post, engagement strategy (reply to every comment in first hour, etc.)

Do NOT repeat these recent topics:
${recentCaptions || '(none)'}`,
        },
        {
          role: 'user',
          content: `Generate today's (${dayOfWeek}) LinkedIn post for Antonio.`,
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content || '{}';
    // Try to parse as object or extract from array
    let post: { postType: string; caption: string; hashtags: string; imagePrompt: string; notes: string };
    const arrayMatch = raw.match(/\[\s*\{[\s\S]*\}\s*\]/);
    const objMatch = raw.match(/\{[\s\S]*\}/);
    if (arrayMatch) {
      post = JSON.parse(arrayMatch[0])[0];
    } else if (objMatch) {
      post = JSON.parse(objMatch[0]);
    } else {
      throw new Error('Could not parse LinkedIn post from LLM response');
    }

    // Save to DB
    const savedPost = await prisma.socialPost.create({
      data: {
        platform: 'linkedin',
        postType: post.postType || 'linkedin_post',
        caption: post.caption,
        hashtags: post.hashtags || null,
        imagePrompt: post.imagePrompt || null,
        notes: post.notes || null,
        status: 'draft',
      },
    });

    // Send email
    await sendLinkedInSocialEmail(post, dayOfWeek);

    return NextResponse.json({
      success: true,
      postsGenerated: 1,
      postId: savedPost.id,
      emailSent: true,
    });
  } catch (err) {
    console.error('LinkedIn generate error:', err);
    return NextResponse.json({ error: 'Failed to generate LinkedIn content' }, { status: 500 });
  }
}

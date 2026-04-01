export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendDailySocialEmail } from '@/lib/notifications';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.ABACUSAI_API_KEY,
  baseURL: 'https://routellm.abacus.ai/v1',
});

// This endpoint is called by the scheduled task daily
// Secured by a simple bearer token
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  const expectedToken = process.env.SOCIAL_CRON_SECRET || process.env.ABACUSAI_API_KEY;
  if (!authHeader || authHeader !== `Bearer ${expectedToken}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const today = new Date();
    const startOfDay = new Date(today); startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(today); endOfDay.setHours(23, 59, 59, 999);

    // Check if tasks already exist for today
    const existingTasks = await prisma.socialTask.count({
      where: { dueDate: { gte: startOfDay, lte: endOfDay } },
    });

    let tasks: Array<{ title: string; description: string; category: string; priority: string }> = [];
    let posts: Array<{ caption: string; postType: string; hashtags: string; imagePrompt: string; notes: string }> = [];

    if (existingTasks === 0) {
      // Get day of week for context
      const dayOfWeek = today.toLocaleDateString('en-US', { weekday: 'long' });

      // Generate daily tasks via LLM
      const taskCompletion = await openai.chat.completions.create({
        model: 'gpt-4.1-mini',
        temperature: 0.8,
        messages: [
          {
            role: 'system',
            content: `You are the social media strategist for Semona's Dreams — an AI platform (semonasdreams.com) that transforms books into cinematic movies. The brand uses a hummingbird logo and gold/cinema aesthetic.

Today is ${dayOfWeek}. Generate exactly 7 actionable daily social media tasks as a JSON array. Each task object must have:
- "title": short action title (max 60 chars)
- "description": specific instructions on what to do (2-3 sentences, very actionable)
- "category": one of "engagement", "posting", "growth", "analytics"
- "priority": one of "high", "medium", "low"

Include a mix of:
1. (HIGH) One feed/carousel posting task — what to post and when (9-11 AM or 7-9 PM)
2. (HIGH) One Reels task — specific Reel idea to film/create today. Examples: record a 15-sec screen capture of a book being transformed into a movie on the platform, film a "POV: your favorite book just became a movie" reaction, create a before/after of book text vs cinematic scene, or do a trending audio + book aesthetic montage. Give the EXACT concept, duration (15-30 sec), and any trending audio suggestions.
3. (HIGH) One engagement task — specific accounts/posts to comment on
4. (MEDIUM) One growth task — follow/engage strategy for the day
5. (MEDIUM) One content creation task — prepare content for future (including Reel ideas)
6. (LOW) One analytics/learning task — check metrics, study Reels trends, or analyze what's working
7. (MEDIUM) One community task — DMs, replies, story interactions, respond to Reel comments

IMPORTANT: Instagram Reels get 3-5x more reach than static posts. At least 2 tasks should relate to Reels content.
Be specific. Don't say "engage with accounts" — say "Comment on 3 posts from @bookofthemonth with a thoughtful book-to-movie angle". Mention specific times like "Post between 9-11 AM" or "Reply to stories from 7-8 PM".`,
          },
          {
            role: 'user',
            content: `Generate today's (${dayOfWeek}) social media task list.`,
          },
        ],
      });

      const taskRaw = taskCompletion.choices[0]?.message?.content || '[]';
      const taskMatch = taskRaw.match(/\[\s*\{[\s\S]*\}\s*\]/);
      tasks = taskMatch ? JSON.parse(taskMatch[0]) : JSON.parse(taskRaw);

      // Save tasks to DB
      await Promise.all(
        tasks.map(t =>
          prisma.socialTask.create({
            data: {
              title: t.title,
              description: t.description,
              category: t.category || 'engagement',
              priority: t.priority || 'medium',
              dueDate: today,
            },
          })
        )
      );
    } else {
      // Fetch existing tasks
      const existingTaskRecords = await prisma.socialTask.findMany({
        where: { dueDate: { gte: startOfDay, lte: endOfDay } },
        select: { title: true, description: true, category: true, priority: true },
      });
      tasks = existingTaskRecords;
    }

    // Generate 2 post drafts daily (1 feed + 1 Reel)
    const recentPosts = await prisma.socialPost.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: { caption: true, postType: true },
    });
    const recentCaptions = recentPosts.map(p => `[${p.postType}] ${p.caption.slice(0, 80)}`).join('\n');

    const postCompletion = await openai.chat.completions.create({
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
- The CTA should feel like a casual suggestion, not a sales pitch. "link in bio if you're curious" not "Visit semonasdreams.com today!"
- Hashtags should mix popular and niche — include some bookish community tags

Generate exactly 2 Instagram posts as a JSON array:
1. One "feed" or "carousel" post (static image or multi-slide)
2. One "reel" post (short video 15-30 seconds)

Each object must have:
- "postType": "feed", "carousel", or "reel"
- "caption": full caption written like a REAL HUMAN (max 2200 chars). For reels, include a hook in the first line that makes people stop scrolling.
- "hashtags": 12-18 relevant hashtags as a string (mix of popular + niche bookish ones)
- "imagePrompt": for feed/carousel: describe the visual. For reels: describe the EXACT video concept step-by-step (what to film, what text overlays to add, suggested audio/trending sound, duration, and transitions)
- "notes": posting strategy (best time, first comment strategy, engagement tips). For reels: include specific filming instructions.

REEL IDEAS TO DRAW FROM (pick one or create similar):
- Screen recording of a book being transformed into a movie scene on the platform
- "POV: your favorite book just became a movie" with dramatic reveal
- Side-by-side: book passage on left, AI-generated cinematic scene on right
- "Books I'd turn into movies" tier list or ranking
- Quick montage of different book genres as movie scenes
- "What [classic book] would look like as a 2026 movie" 
- Reaction to seeing your own book become a movie for the first time
- "Tell me a book and I'll show you it as a movie scene" (engagement bait)
- Trending audio + aesthetic book-to-cinema transitions

Do NOT repeat these recent topics:
${recentCaptions || '(none)'}`,
        },
        { role: 'user', content: 'Generate 2 fresh Instagram posts for today — one feed post and one Reel.' },
      ],
    });

    const postRaw = postCompletion.choices[0]?.message?.content || '[]';
    const postMatch = postRaw.match(/\[\s*\{[\s\S]*\}\s*\]/);
    posts = postMatch ? JSON.parse(postMatch[0]) : JSON.parse(postRaw);

    // Save post to DB
    const savedPosts = await Promise.all(
      posts.map(p =>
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

    // Send daily email
    await sendDailySocialEmail(tasks, posts.map(p => ({ ...p, hashtags: p.hashtags || '' })));

    return NextResponse.json({
      success: true,
      tasksGenerated: tasks.length,
      postsGenerated: savedPosts.length,
      emailSent: true,
    });
  } catch (err) {
    console.error('Daily social generate error:', err);
    return NextResponse.json({ error: 'Failed to generate daily content' }, { status: 500 });
  }
}

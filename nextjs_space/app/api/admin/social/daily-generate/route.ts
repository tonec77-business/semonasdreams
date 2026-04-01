export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendDailySocialEmail } from '@/lib/notifications';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.ABACUSAI_API_KEY,
  baseURL: 'https://api.abacus.ai/v1',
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

Today is ${dayOfWeek}. Generate exactly 6 actionable daily social media tasks as a JSON array. Each task object must have:
- "title": short action title (max 60 chars)
- "description": specific instructions on what to do (2-3 sentences, very actionable)
- "category": one of "engagement", "posting", "growth", "analytics"
- "priority": one of "high", "medium", "low"

Include a mix of:
1. (HIGH) One posting task — what/when to post today
2. (HIGH) One engagement task — specific accounts/posts to comment on
3. (MEDIUM) One growth task — follow/engage strategy for the day
4. (MEDIUM) One content creation task — prepare content for future
5. (LOW) One analytics/learning task — check metrics or study trends
6. (MEDIUM) One community task — DMs, replies, story interactions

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

    // Generate 1 post draft (don't flood, just one daily)
    const recentPosts = await prisma.socialPost.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: { caption: true },
    });
    const recentCaptions = recentPosts.map(p => p.caption.slice(0, 80)).join('\n');

    const postCompletion = await openai.chat.completions.create({
      model: 'gpt-4.1-mini',
      temperature: 0.9,
      messages: [
        {
          role: 'system',
          content: `You are the social media copywriter for Semona's Dreams — an AI platform (semonasdreams.com) that transforms books into cinematic movies. Brand: magical, cinematic, literary, premium. Hummingbird logo.

Generate exactly 1 Instagram post as a JSON array with one object. The object must have:
- "postType": one of "feed", "reel", "carousel"
- "caption": full engaging caption with emojis (max 2200 chars)
- "hashtags": 15-20 relevant hashtags as a string
- "imagePrompt": description of the image/visual to create
- "notes": posting strategy notes (best time, engagement tips)

Do NOT repeat these recent topics:
${recentCaptions || '(none)'}`,
        },
        { role: 'user', content: 'Generate 1 fresh Instagram post for today.' },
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

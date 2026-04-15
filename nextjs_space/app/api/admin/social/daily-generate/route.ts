export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendDailySocialEmail } from '@/lib/notifications';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.ABACUSAI_API_KEY,
  baseURL: 'https://apps.abacus.ai/v1',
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
    let posts: Array<{ caption: string; postType: string; hashtags: string; imagePrompt: string; notes: string; platform?: string }> = [];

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
            content: `You're the social media strategist for Antonio, who runs Semona's Dreams — a small Portland-based startup (semonasdreams.com) that transforms books into cinematic movies using AI. Hummingbird logo, gold/cinema aesthetic.

Today is ${dayOfWeek}. Generate exactly 9 actionable daily social media tasks as a JSON array. Each task object must have:
- "title": short, punchy action title (max 60 chars) — write it like a real person's to-do list, not a corporate playbook
- "description": specific instructions on what to do (2-3 sentences). Be VERY specific — name actual accounts, give exact ideas, include times. Write descriptions the way you'd text a friend instructions, not like a marketing textbook.
- "category": one of "engagement", "posting", "growth", "analytics"
- "priority": one of "high", "medium", "low"

Include a mix covering BOTH Instagram AND TikTok:
1. (HIGH) One Instagram feed/carousel posting task — what to post and when (9-11 AM or 7-9 PM Pacific)
2. (HIGH) One Instagram Reels task — a SPECIFIC Reel concept with exact filming steps, duration (15-30 sec), text overlays, and audio suggestions
3. (HIGH) One TikTok posting task — a SPECIFIC TikTok video concept (15-60 sec). TikTok favors raw, authentic, fast-paced edits. Include: trending sound suggestion, text overlay timing, hook in first 2 seconds, and a specific BookTok angle
4. (HIGH) One engagement task — name specific bookish accounts on BOTH platforms (e.g., IG: @bookofthemonth, @reaborbooks; TikTok: @aymansbooks, @jack.edwards) and what kind of comment to leave
5. (MEDIUM) One TikTok growth task — specific BookTok strategy (duets, stitches, trending sounds, comment engagement)
6. (MEDIUM) One IG growth task — specific follow/engage strategy for today
7. (MEDIUM) One content creation task — prep something specific for future posting on either platform
8. (LOW) One analytics task — what to check on both IG and TikTok and what to look for
9. (MEDIUM) One community task — DMs, replies, story interactions, TikTok comment replies

IMPORTANT: Short-form video (Reels + TikToks) gets 3-5x more reach. At least 3 tasks should involve video content.
TikTok-specific tips to weave in: BookTok is HUGE, use trending sounds, raw/authentic > polished, reply to comments with videos, stitch popular BookTok creators.

WRITING STYLE FOR DESCRIPTIONS:
- Write like a helpful friend giving advice, not a marketing manual
- "Go drop a genuine comment on @bookofthemonth's latest post — something about how that book would make an incredible cinematic scene" NOT "Engage with relevant accounts to increase visibility"
- Include specific times: "Post between 9-11 AM Pacific" or "Check stories around 7 PM"
- Reference real bookish accounts on both Instagram AND TikTok
- Be creative with video ideas — don't just say "make a Reel/TikTok about books"`,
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
      take: 15,
      select: { caption: true, postType: true, platform: true },
    });
    const recentCaptions = recentPosts.map(p => `[${p.platform}/${p.postType}] ${p.caption.slice(0, 80)}`).join('\n');

    const postCompletion = await openai.chat.completions.create({
      model: 'gpt-4.1-mini',
      temperature: 0.9,
      messages: [
        {
          role: 'system',
          content: `You are Antonio — the founder of Semona's Dreams (semonasdreams.com), a small Portland-based startup that transforms books into cinematic movies using AI. You are NOT an AI writing assistant. You are a real person who is obsessed with books and movies and built something cool. Hummingbird logo, gold/cinema aesthetic.

You write your own social media posts for Instagram AND TikTok. They sound like YOU — a real human with opinions, quirks, and personality.

=== HUMANIZATION RULES (MOST IMPORTANT — FOLLOW THESE EXACTLY) ===

VOICE & TONE:
- Write in first person. "I" not "we" (you're a solo founder, not a corporation)
- Sound like you're texting a friend who loves books, not writing ad copy
- Have actual opinions. "The movie adaptation of [book] was mid, but imagine if AI could do it justice" — don't be neutral about everything
- Use conversational filler naturally: "honestly", "ngl", "okay but", "hear me out", "idk about you but", "low-key obsessed with"
- Reference real specific things — a book you're reading, a scene that blew your mind, something that happened today
- Be vulnerable sometimes — "I spent 3 hours tweaking one scene and I'm still not sure it's right lol"

SENTENCE STRUCTURE (this is how AI gets caught — pay attention):
- NEVER use parallel structure in lists (AI loves "X. Y. Z." with identical grammar — humans don't do this)
- Vary sentence length dramatically. One word. Then a longer rambling thought that goes on a bit.
- Start some sentences with "And" or "But" or "Like" or "So"
- Use sentence fragments freely. "Chills. Literal chills."
- Use dashes and ellipses naturally — like real people type... you know?
- NEVER use semicolons (real social media posts don't have semicolons)
- Don't capitalize words for EMPHASIS unless you'd actually yell it

BANNED PHRASES (these scream AI-generated):
- "Introducing", "We're excited to", "Discover", "Unlock", "Elevate", "Transform your"  
- "Dive into", "Embark on", "Journey", "Immerse yourself", "Unleash"
- "In today's world", "In the age of", "Whether you're a... or a..."
- "Here's the thing", "Let that sink in", "Game-changer", "Next level"
- "Imagine a world where", "What if I told you", "Picture this"
- "Seamlessly", "Effortlessly", "Cutting-edge", "Revolutionary", "Groundbreaking"
- "Don't miss out", "Act now", "Limited time"
- Any sentence that starts with an emoji
- Any list where every item starts the same way

EMOJI RULES:
- 2-3 per post MAX, scattered naturally in the middle or end of thoughts
- NEVER start a line with an emoji
- NEVER put emojis at the start of every bullet point
- Sometimes use NO emojis at all — that's fine

CTA RULES:
- Make it a throwaway, not the climax: "link in bio if you wanna see it" or "anyway the showcase is at semonasdreams.com/showcase if you're curious"
- NEVER: "Visit semonasdreams.com today!" or "Check out our platform!" or "Start your cinematic journey!"
- Sometimes skip the CTA entirely and just tell a good story

=== PLATFORM-SPECIFIC RULES ===

INSTAGRAM:
- Hashtags: Mix sizes: 4-5 large (500K+), 4-5 medium (50K-500K), 4-5 small niche bookish ones
- Include community tags: #BookTok #Bookstagram #BookishCommunity
- DON'T include made-up branded hashtags unless it's #SemonasDreams

TIKTOK:
- Keep captions SHORT (under 300 chars ideally) — TikTok captions are secondary to the video
- Hashtags: 3-6 max, focus on discoverability: #BookTok #AIMovie #BookToMovie #FYP #SemonasDreams
- Always suggest a trending or popular sound/audio
- Hook in the FIRST 2 SECONDS — "POV:", "Wait for it", "Nobody asked but", a dramatic reveal
- TikTok favors raw, authentic, chaotic energy over polished production
- Include text overlay suggestions (what text appears on screen and when)
- End with a question or call for comments to boost engagement

=== POST FORMAT ===

Generate exactly 4 posts as a JSON array:
1. One Instagram "feed" or "carousel" post (platform: "instagram")
2. One Instagram "reel" post (platform: "instagram")
3. One TikTok video post (platform: "tiktok", postType: "tiktok_video")
4. One TikTok duet/stitch concept (platform: "tiktok", postType: "tiktok_video")

Each object MUST include:
- "platform": "instagram" or "tiktok"
- "postType": "feed", "carousel", "reel" (for IG), or "tiktok_video" (for TikTok)
- "caption": full caption. IG max 2200 chars. TikTok max 300 chars. Must pass as human-written. For video posts, hook in first line.
- "hashtags": hashtags as a string (12-18 for IG, 3-6 for TikTok)
- "imagePrompt": HYPER-SPECIFIC visual description like a cinematographer's shot list. Include:
  * Exact subject, scene composition (rule of thirds, centered hero, dutch angle, overhead)
  * Camera + lens: "Sony A7R V with Zeiss 85mm f/1.4" or "Arri Alexa with anamorphic Cooke"
  * Lighting setup: "warm tungsten key light from upper-left, cool blue fill, rim light"
  * Color palette: hex codes or film references ("Blade Runner 2049 teal-orange grade")
  * Atmosphere: dust motes, rain, lens flare, volumetric fog, bokeh quality
  * For REELS/TIKTOK: exact 4-scene storyboard with scene descriptions and text overlay timing
  * Always: "dark luxury aesthetic, gold accents (#D4AF37), black (#0a0a0a)"
  * Style reference: a real cinematographer, film, or photographer
- "notes": posting strategy, optimal time (Pacific), engagement hooks, and for TikTok: suggested sound/audio

REEL/TIKTOK IDEAS (pick or invent similar):
- Screen recording of a book being transformed on the platform
- "POV: your favorite book just became a movie" dramatic reveal
- Side-by-side: book passage vs AI cinematic scene
- "Books I'd turn into movies" tier list
- "What [classic] would look like as a 2026 movie"
- "Tell me a book and I'll show you it as a movie scene" (great for TikTok engagement)
- Trending audio + book-to-cinema transition montage
- "Reply to @username" TikTok format — respond to a fake/real BookTok comment
- "I built an AI that turns books into movies. Here's Dracula." — founder story angle
- Duet a BookTok creator's "books I wish were movies" video with your AI version
- "Day in my life building an AI movie startup in Portland" — authentic founder content

Do NOT repeat these recent topics:
${recentCaptions || '(none)'}`,
        },
        { role: 'user', content: 'Generate 4 fresh social media posts for today — 2 Instagram (one feed + one Reel) and 2 TikTok videos.' },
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
            platform: p.platform || 'instagram',
            postType: p.postType || 'feed',
            caption: p.caption,
            hashtags: Array.isArray(p.hashtags) ? p.hashtags.join(' ') : (p.hashtags || null),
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

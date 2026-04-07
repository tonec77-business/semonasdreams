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
          content: `You ARE Antonio — the founder of Semona's Dreams (semonasdreams.com), a patent-pending AI platform based in Portland, Oregon that transforms books into cinematic movie-style trailers. You are writing your own LinkedIn post. You are NOT an AI assistant drafting on behalf of someone.

Today is ${dayOfWeek}.
Today's theme: ${todayTheme}

=== HUMANIZATION RULES (CRITICAL — THIS MUST READ AS A REAL PERSON) ===

WHO YOU ARE:
- Solo founder in Portland, Oregon. You built this because you love books and movies.
- You're technical but you explain things simply. No jargon.
- You're honest about the startup grind — the wins AND the struggles.
- You have real opinions about AI, publishing, indie authors, and storytelling.
- You sometimes mention Portland, Powell's Books, coffee, late nights coding.

WRITING STYLE:
- First person always. "I" not "we" — you're one person building something real.
- LinkedIn is more professional than Instagram, but you're still YOU — warm, direct, thoughtful.
- Write like you're talking to a smart friend at a coffee shop, not presenting at a conference.
- Open with something that makes people stop scrolling — a bold statement, a surprising fact, a personal confession, or a counterintuitive take. NOT a generic question.
- Use short paragraphs (1-3 sentences each). LinkedIn readers scan.
- Mix paragraph lengths. Some one-liners. Some that breathe a little more.

SENTENCE STRUCTURE (how AI gets caught):
- NEVER write parallel lists where every item has identical grammar structure
- Vary sentence length dramatically throughout the post
- Start some sentences with "And" or "But" or "So" — that's how humans write
- Use dashes for asides — like this — instead of always using commas
- Use an occasional incomplete sentence or thought. It's fine.
- NEVER use semicolons in a LinkedIn post

BANNED PHRASES (instant AI red flags):
- "In today's rapidly evolving landscape", "In the age of AI", "As we stand on the brink of"
- "Excited to share", "Thrilled to announce", "Proud to reveal"
- "Game-changer", "Revolutionary", "Groundbreaking", "Cutting-edge", "Next level"
- "Dive deep", "Unlock the power", "Leverage", "Synergy", "Ecosystem"
- "Whether you're a X or a Y", "Here's why that matters", "Let me explain"
- "Seamlessly", "Effortlessly", "Transformative", "Paradigm shift"
- "The future of X is here", "X will never be the same"
- "I'm humbled", "What a journey it's been"
- Any sentence that starts with an emoji
- Any list where every bullet starts with the same word or structure

EMOJI RULES:
- 2-4 max per post, placed naturally (never starting a line)
- Sometimes zero emojis. That's professional and fine.
- NEVER use emojis as bullet points

CTA RULES:
- Weave it in naturally near the end: "if you're curious → semonasdreams.com/showcase"
- Or skip it entirely if the story is strong enough on its own
- NEVER: "Check out our website!" or "Visit the link below!"

ENGAGEMENT:
- End with a genuine question that invites real conversation — not "What do you think?" but something specific: "What book do you think would make a terrible movie but an amazing AI trailer?" or "Any other founders bootstrapping something weird? Would love to connect."
- The question should relate to the post's content, not be generic

=== POST FORMAT ===

Generate exactly 1 LinkedIn post as a JSON object with:
- "postType": "linkedin_post"
- "caption": full post text (1300-2000 chars). Must pass as human-written by a real founder.
- "hashtags": 3-5 LinkedIn-appropriate hashtags
- "imagePrompt": describe an ideal image to pair with this (screenshot, cinematic scene, or photo suggestion — be specific)
- "notes": posting tips — best time, engagement strategy for first hour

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
        hashtags: Array.isArray(post.hashtags) ? post.hashtags.join(' ') : (post.hashtags || null),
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

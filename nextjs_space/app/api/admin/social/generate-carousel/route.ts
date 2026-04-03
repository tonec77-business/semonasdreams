export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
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

interface SlideResult {
  slideNumber: number;
  imageUrl: string;
  description: string;
}

async function generateImage(prompt: string): Promise<string | null> {
  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4.1-mini',
      messages: [{ role: 'user', content: prompt }],
      modalities: ['image'] as unknown as undefined,
      image_config: { width: 1024, height: 1024 } as unknown as undefined,
      stream: false,
    } as Parameters<typeof openai.chat.completions.create>[0]) as unknown as OpenAI.Chat.ChatCompletion;

    const content = response.choices[0]?.message?.content || '';
    // Extract image URL from response
    const urlMatch = content.match(/https:\/\/[^\s"'<>]+\.(png|jpg|jpeg|webp)/i);
    return urlMatch ? urlMatch[0] : null;
  } catch (err) {
    console.error('Image generation error:', err);
    return null;
  }
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  try {
    const body = await req.json().catch(() => ({}));
    const bookCount = body.bookCount || 3;

    // Get public books from the library
    const books = await prisma.book.findMany({
      where: { isPublic: true },
      select: { id: true, title: true, author: true, genre: true, description: true },
      take: 20,
    });

    if (books.length === 0) {
      return NextResponse.json({ error: 'No public books in library' }, { status: 400 });
    }

    // Use LLM to pick the best books and generate prompts
    const bookList = books.map(b => `${b.title} by ${b.author} (${b.genre})`).join('\n');

    const planResponse = await openai.chat.completions.create({
      model: 'gpt-4.1-mini',
      temperature: 0.8,
      messages: [
        {
          role: 'system',
          content: `You are a creative director for Semona's Dreams, a platform that transforms books into cinematic movies. You're planning an Instagram carousel that shows book pages side-by-side with AI-generated cinematic scenes.

Pick ${bookCount} visually interesting books from the list and create image generation prompts for each.

Return a JSON array of objects with:
- "title": book title
- "author": author name  
- "leftPrompt": prompt for the LEFT side image — a close-up photograph of a classic book page with visible text, warm lighting, vintage paper texture. Mention the specific book's style era.
- "rightPrompt": prompt for the RIGHT side image — a dramatic AI cinematic movie scene inspired by the book. Describe specific scenes, lighting, color grading, atmosphere. Hollywood film quality.
- "caption": a casual Instagram caption in Antonio's voice (founder, Portland startup guy, loves books). First person, authentic, not corporate.
- "hashtags": 15 relevant hashtags

Return ONLY the JSON array, no other text.`,
        },
        {
          role: 'user',
          content: `Available books:\n${bookList}\n\nPick ${bookCount} and create carousel prompts.`,
        },
      ],
    });

    const planRaw = planResponse.choices[0]?.message?.content || '[]';
    const jsonMatch = planRaw.match(/\[\s*\{[\s\S]*\}\s*\]/);
    if (!jsonMatch) {
      return NextResponse.json({ error: 'Failed to plan carousel' }, { status: 500 });
    }

    const plans: Array<{
      title: string;
      author: string;
      leftPrompt: string;
      rightPrompt: string;
      caption: string;
      hashtags: string;
    }> = JSON.parse(jsonMatch[0]);

    // Generate images for each book (left page + right cinematic)
    const slides: SlideResult[] = [];
    const allImageUrls: string[] = [];

    // Generate intro slide
    const introUrl = await generateImage(
      'Create a luxury Instagram slide (1080x1080). Dark background (#0a0a0a). Split design: LEFT shows an open vintage book with warm golden candlelight and visible serif text on aged pages. RIGHT shows a cinematic movie frame with dramatic lens flare and film lighting. Gold dividing line in the center. Gold serif text overlay "From Page to Cinema" at the top. Subtitle "See How AI Brings Stories to Life" below. Small text "Semona\'s Dreams" at bottom. Thin gold (#D4AF37) border frame around entire image. Luxurious cinema aesthetic.'
    );
    if (introUrl) {
      slides.push({ slideNumber: 1, imageUrl: introUrl, description: 'Intro: From Page to Cinema' });
      allImageUrls.push(introUrl);
    }

    // Generate book slides
    for (let i = 0; i < plans.length; i++) {
      const plan = plans[i];
      const slidePrompt = `Create a luxury Instagram carousel slide (1080x1080). Dark background. Split design with a vertical gold (#D4AF37) line in the center. LEFT HALF: ${plan.leftPrompt}. RIGHT HALF: ${plan.rightPrompt}. Small gold text at bottom: "${plan.title} — ${plan.author}". Small gold hummingbird silhouette watermark in bottom-right corner. Thin gold border frame around entire image. Cinematic luxury aesthetic.`;
      
      const url = await generateImage(slidePrompt);
      if (url) {
        slides.push({
          slideNumber: i + 2,
          imageUrl: url,
          description: `${plan.title} by ${plan.author}`,
        });
        allImageUrls.push(url);
      }
    }

    // Generate CTA slide
    const ctaUrl = await generateImage(
      'Create a luxury Instagram CTA slide (1080x1080). Dark background (#0a0a0a) with soft golden bokeh particles. Large gold (#D4AF37) serif text: "Every Page Has a Movie Inside". Subtitle in lighter gold: "Let AI reveal the cinema in your favorite stories". Gold-outlined button shape with text "Try Free → semonasdreams.com". Gold hummingbird silhouette logo above the headline. Brand name "Semona\'s Dreams" at bottom. Thin gold border frame. Elegant cinema aesthetic.'
    );
    if (ctaUrl) {
      slides.push({ slideNumber: slides.length + 1, imageUrl: ctaUrl, description: 'CTA: Try Free' });
      allImageUrls.push(ctaUrl);
    }

    // Build a combined caption from the best plan
    const mainCaption = plans[0]?.caption || 'What if your favorite book became a movie? Swipe to find out...';
    const mainHashtags = plans[0]?.hashtags || '#BookToMovie #SemonasDreams #AIFilmmaking #CinematicAI';

    // Save as social post
    const post = await prisma.socialPost.create({
      data: {
        platform: 'instagram',
        postType: 'carousel',
        caption: mainCaption,
        hashtags: mainHashtags,
        imageUrl: allImageUrls.join(','),
        imagePrompt: plans.map(p => `${p.title}: ${p.rightPrompt.slice(0, 100)}`).join(' | '),
        notes: `Carousel with ${slides.length} slides. Books featured: ${plans.map(p => p.title).join(', ')}. Post between 9-11 AM Pacific.`,
        status: 'draft',
      },
    });

    return NextResponse.json({
      success: true,
      post,
      slides,
      imageUrls: allImageUrls,
      booksUsed: plans.map(p => ({ title: p.title, author: p.author })),
    });
  } catch (err) {
    console.error('Carousel generation error:', err);
    return NextResponse.json({ error: 'Failed to generate carousel' }, { status: 500 });
  }
}

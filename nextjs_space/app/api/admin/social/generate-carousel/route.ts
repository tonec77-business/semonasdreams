export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { generatePresignedUploadUrl, getFileUrl } from '@/lib/s3';

/** Upload a base64 data-URI to S3 and return a public URL */
async function uploadBase64ToS3(dataUri: string, filenamePrefix: string): Promise<string> {
  const base64Data = dataUri.split(',')[1] ?? '';
  const buffer = Buffer.from(base64Data, 'base64');
  const ext = dataUri.includes('image/png') ? 'png' : 'jpg';
  const filename = `social_${filenamePrefix}_${Date.now()}.${ext}`;
  const contentType = ext === 'png' ? 'image/png' : 'image/jpeg';

  const { uploadUrl, cloud_storage_path } = await generatePresignedUploadUrl(filename, contentType, true);
  await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': contentType, 'Content-Disposition': 'attachment' },
    body: buffer,
  });
  return await getFileUrl(cloud_storage_path, true);
}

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
    const response = await fetch('https://apps.abacus.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.ABACUSAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-5.1',
        messages: [{ role: 'user', content: prompt }],
        modalities: ['image'],
        image_config: { aspect_ratio: '1:1', quality: 'high', num_images: 1 },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Image generation API error:', response.status, errText);
      return null;
    }

    const data = await response.json();
    const images = data.choices?.[0]?.message?.images;
    if (images && images.length > 0) {
      const imageData = images[0];
      const rawUrl = imageData?.image_url?.url || imageData?.url;
      if (rawUrl) {
        // If base64 data URI, upload to S3 first
        if (rawUrl.startsWith('data:')) {
          return await uploadBase64ToS3(rawUrl, 'carousel');
        }
        return rawUrl;
      }
    }

    // Fallback: check content for URL
    const content = data.choices?.[0]?.message?.content || '';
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

    const planResp = await fetch('https://apps.abacus.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.ABACUSAI_API_KEY}`,
      },
      body: JSON.stringify({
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
      }),
    });

    const planData = await planResp.json();
    const planRaw = planData.choices?.[0]?.message?.content || '[]';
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

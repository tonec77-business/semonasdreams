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
  const filename = `social_${filenamePrefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.${ext}`;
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

async function generateImage(prompt: string, aspectRatio: string = '1:1'): Promise<string | null> {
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
        image_config: { aspect_ratio: aspectRatio, quality: 'high', num_images: 1 },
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
        if (rawUrl.startsWith('data:')) {
          return await uploadBase64ToS3(rawUrl, 'carousel');
        }
        return rawUrl;
      }
    }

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
    const bookList = books.map(b => `${b.title} by ${b.author} (${b.genre}): ${(b.description || '').slice(0, 100)}`).join('\n');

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
            content: `You are an elite creative director for Semona's Dreams, a premium AI platform that transforms books into cinematic movies. You're planning an Instagram carousel that goes viral.

Pick ${bookCount} visually stunning books from the list and create HYPER-SPECIFIC image generation prompts.

Return a JSON array of objects with:
- "title": book title
- "author": author name  
- "slidePrompt": A DETAILED image generation prompt for a split-design slide. The prompt MUST include:
  * LEFT HALF: Extreme close-up of the physical book — specify the exact era of the cover design, paper texture, binding style, specific typography. Reference real photography techniques (macro lens, shallow DOF, warm tungsten lighting).
  * RIGHT HALF: A SPECIFIC cinematic scene from the book — name the exact scene, describe the environment in detail, specify camera angle (low angle hero shot, bird's eye, Dutch angle), lighting setup (Rembrandt lighting, chiaroscuro, neon noir), color palette, atmosphere (dust motes, rain, fog, lens flare). Reference real cinematographers or films for style (e.g., "Roger Deakins lighting style", "Blade Runner 2049 color palette").
  * Overall: Dark background (#0a0a0a), thin gold (#D4AF37) border frame, small gold text at bottom with title and author.
- "caption": casual Instagram caption in Antonio's voice (Portland startup founder, obsessed with books + cinema, authentic and unpolished)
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
      slidePrompt: string;
      caption: string;
      hashtags: string;
    }> = JSON.parse(jsonMatch[0]);

    const slides: SlideResult[] = [];
    const allImageUrls: string[] = [];

    // ─── Generate intro slide ───
    const introPrompt = [
      'Create a premium Instagram carousel cover slide (1080x1080).',
      'Composition: Dark background (#0a0a0a). Split design with vertical gold (#D4AF37) dividing line.',
      'LEFT: An ancient leather-bound book lying open on dark velvet, shot from above at 45 degrees. Warm tungsten candlelight casts dramatic shadows. Visible yellowed pages with serif text. Macro photography with Laowa 100mm f/2.8 — extreme detail on paper fiber texture. Dust particles floating in the light beam.',
      'RIGHT: A cinematic movie projector beam cutting through dark fog, revealing a vivid film frame within the light. Anamorphic lens flare in gold. The light creates volumetric god rays. Shot reference: Roger Deakins\' lighting in Blade Runner 2049.',
      'Text overlay: "FROM PAGE TO CINEMA" in elegant gold serif font (Playfair Display style) centered at top third. Subtitle: "Swipe to see the transformation" in thin white sans-serif below.',
      'Bottom: Small gold text "Semona\'s Dreams" with a minimal gold hummingbird silhouette.',
      'Thin gold border frame around the entire image. Ultra premium, editorial quality.',
      'Camera: Shot on Phase One IQ4 150MP. Color: ACES tonemap with teal shadows and gold highlights.',
    ].join(' ');

    const introUrl = await generateImage(introPrompt);
    if (introUrl) {
      slides.push({ slideNumber: 1, imageUrl: introUrl, description: 'Intro: From Page to Cinema' });
      allImageUrls.push(introUrl);
    }

    // ─── Generate book slides ───
    for (let i = 0; i < plans.length; i++) {
      const plan = plans[i];
      const slidePrompt = [
        `Create a premium Instagram carousel slide (1080x1080).`,
        plan.slidePrompt,
        `Photography specs: Shot on Sony A7R V. Zeiss Otus 55mm f/1.4. ISO 400. Color grading: Hollywood teal-orange with deep lifted blacks.`,
        `Quality: 8K photorealistic render. Hyperdetailed textures. No artifacts. No watermarks.`,
      ].join(' ');
      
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

    // ─── Generate CTA slide ───
    const ctaPrompt = [
      'Create a premium Instagram CTA slide (1080x1080).',
      'Dark background (#0a0a0a) with soft golden bokeh particles drifting through the frame like fireflies.',
      'Center: A glowing gold (#D4AF37) hummingbird silhouette, wings spread mid-flight, trailing golden light particles. The hummingbird is the focal point, surrounded by a soft golden aura.',
      'Below the hummingbird: Large elegant gold serif text: "Every Page Has a Cinema Inside".',
      'Smaller text below in thin white: "See your favorite book as a movie".',
      'At bottom: A minimal gold pill-shaped button outline with text "semonasdreams.com" inside.',
      'Brand name "Semona\'s Dreams" in small gold below.',
      'Thin gold border frame. The overall feel is luxurious, minimal, and aspirational.',
      'Lighting: Volumetric golden light from behind the hummingbird. Subtle lens flare.',
      'Quality: 8K render, clean vectors mixed with photorealistic lighting effects.',
    ].join(' ');

    const ctaUrl = await generateImage(ctaPrompt);
    if (ctaUrl) {
      slides.push({ slideNumber: slides.length + 1, imageUrl: ctaUrl, description: 'CTA: Try Free' });
      allImageUrls.push(ctaUrl);
    }

    // Build caption
    const mainCaption = plans[0]?.caption || 'What if your favorite book became a movie? Swipe to find out...';
    const rawHashtags = plans[0]?.hashtags;
    const mainHashtags = Array.isArray(rawHashtags) ? rawHashtags.join(' ') : (rawHashtags || '#BookToMovie #SemonasDreams #AIFilmmaking #CinematicAI');

    // Save as social post
    const post = await prisma.socialPost.create({
      data: {
        platform: 'instagram',
        postType: 'carousel',
        caption: mainCaption,
        hashtags: mainHashtags,
        imageUrl: allImageUrls.join(','),
        imagePrompt: plans.map(p => `${p.title}: ${(p.slidePrompt || '').slice(0, 100)}`).join(' | '),
        notes: `Carousel with ${slides.length} slides. Books featured: ${plans.map(p => p.title).join(', ')}. Post between 9-11 AM Pacific for max engagement.`,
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

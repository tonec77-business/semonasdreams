import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { userCanAccessBook } from '@/lib/book-access';

export const dynamic = 'force-dynamic';

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const accessBook = await userCanAccessBook(user.id, params.id);
    if (!accessBook) return NextResponse.json({ error: 'Book not found' }, { status: 404 });

    const book = await prisma.book.findFirst({
      where: { id: params.id },
      select: { id: true, title: true, author: true, genre: true, description: true, extractedText: true, posterUrl: true, posterPrompt: true, characters: { select: { name: true, faceDescription: true } } },
    });
    if (!book) return NextResponse.json({ error: 'Book not found' }, { status: 404 });

    const { style } = await req.json().catch(() => ({ style: 'cinematic' }));

    // Build poster prompt
    const characterNames = book.characters?.map(c => c.name).join(', ') || 'mysterious characters';
    const textSample = (book.extractedText || book.description || '').slice(0, 1500);
    
    const styleGuides: Record<string, string> = {
      cinematic: 'photorealistic cinematic movie poster style, dramatic lighting, lens flare, IMAX quality',
      noir: 'film noir style, high contrast black and white with gold accents, smoky atmosphere, venetian blinds shadows',
      anime: 'premium anime movie poster style, Studio Ghibli quality, vibrant colors, detailed background',
      vintage: 'vintage 1960s movie poster style, hand-painted, bold typography, retro color palette',
      minimalist: 'minimalist modern movie poster, clean design, bold single focal element, limited color palette',
    };

    const posterPrompt = `Create a stunning movie poster for "${book.title}" by ${book.author}. Genre: ${book.genre || 'Drama'}. Characters: ${characterNames}. Story: ${textSample.slice(0, 500)}. Style: ${styleGuides[style] || styleGuides.cinematic}. Include the movie title "${book.title}" prominently at the top. Professional Hollywood quality movie poster composition.`;

    // Generate image using RouteLLM with image modality
    const llmRes = await fetch('https://routellm.abacus.ai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.ABACUSAI_API_KEY}` },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        messages: [{ role: 'user', content: posterPrompt }],
        modalities: ['image'],
        image_config: { size: '1024x1536' },
      }),
    });

    if (!llmRes.ok) {
      console.error('LLM image gen failed:', await llmRes.text());
      return NextResponse.json({ error: 'Failed to generate poster' }, { status: 500 });
    }

    const llmData = await llmRes.json();
    
    // Extract image URL from response
    let posterUrl = '';
    const choice = llmData.choices?.[0];
    if (choice?.message?.content) {
      // Check for markdown image pattern
      const imgMatch = choice.message.content.match(/!\[.*?\]\((https?:\/\/[^)]+)\)/);
      if (imgMatch) {
        posterUrl = imgMatch[1];
      } else {
        // Check for direct URL
        const urlMatch = choice.message.content.match(/(https?:\/\/\S+\.(?:png|jpg|jpeg|webp)\S*)/i);
        if (urlMatch) posterUrl = urlMatch[1];
      }
    }
    // Also check for image in content parts
    if (!posterUrl && choice?.message?.content_parts) {
      for (const part of choice.message.content_parts) {
        if (part.type === 'image_url' || part.image_url) {
          posterUrl = part.image_url?.url || part.url || '';
          break;
        }
      }
    }

    if (!posterUrl) {
      return NextResponse.json({ error: 'No poster image generated' }, { status: 500 });
    }

    // Save to DB
    await prisma.book.update({
      where: { id: book.id },
      data: { posterUrl, posterPrompt },
    });

    return NextResponse.json({ posterUrl, posterPrompt });
  } catch (err) {
    console.error('Dream poster error:', err);
    return NextResponse.json({ error: 'Failed to generate dream poster' }, { status: 500 });
  }
}

export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const accessCheck = await userCanAccessBook(user.id, params.id);
    if (!accessCheck) return NextResponse.json({ error: 'Book not found' }, { status: 404 });

    const book = await prisma.book.findFirst({
      where: { id: params.id },
      select: { posterUrl: true, posterPrompt: true },
    });
    if (!book) return NextResponse.json({ error: 'Book not found' }, { status: 404 });

    return NextResponse.json({ posterUrl: book.posterUrl, posterPrompt: book.posterPrompt });
  } catch (err) {
    console.error('Get poster error:', err);
    return NextResponse.json({ error: 'Failed to get poster' }, { status: 500 });
  }
}

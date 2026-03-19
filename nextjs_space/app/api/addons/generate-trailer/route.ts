import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// POST - Generate AI Book Trailer after purchase
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const { bookId } = await req.json();
    if (!bookId) return NextResponse.json({ error: 'bookId required' }, { status: 400 });

    // Check active purchase
    const purchase = await prisma.addOnPurchase.findFirst({
      where: { userId: user.id, addonType: 'ai_book_trailer', bookId, status: 'active' },
    });
    if (!purchase) {
      return NextResponse.json({ error: 'No active AI Book Trailer purchase for this book. Please purchase first.' }, { status: 403 });
    }

    // If already delivered, return existing
    if (purchase.deliveredAt && purchase.deliveryData) {
      try {
        const data = JSON.parse(purchase.deliveryData);
        return NextResponse.json({ trailerUrl: data.trailerUrl, status: 'delivered' });
      } catch {}
    }

    // Get book info
    const book = await prisma.book.findFirst({
      where: { id: bookId },
      select: { id: true, title: true, author: true, genre: true, description: true, extractedText: true, posterUrl: true },
    });
    if (!book) return NextResponse.json({ error: 'Book not found' }, { status: 404 });

    const textSample = (book.extractedText || book.description || '').slice(0, 2000);

    // Step 1: Generate a cinematic trailer script using LLM
    const scriptRes = await fetch('https://routellm.abacus.ai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.ABACUSAI_API_KEY}` },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        messages: [{
          role: 'user',
          content: `Write a very brief cinematic trailer prompt (2-3 sentences max) for a book trailer video. The video will be 5 seconds long.\n\nBook: "${book.title}" by ${book.author}\nGenre: ${book.genre || 'Drama'}\nSynopsis: ${textSample.slice(0, 800)}\n\nWrite ONLY the visual description for the video. Focus on one dramatic cinematic scene that captures the essence of the book. Be specific about visuals, camera movement, lighting, atmosphere. Do NOT include text overlays or titles in the description.`
        }],
        max_tokens: 200,
      }),
    });

    if (!scriptRes.ok) {
      console.error('LLM script gen failed:', await scriptRes.text());
      return NextResponse.json({ error: 'Failed to generate trailer script' }, { status: 500 });
    }

    const scriptData = await scriptRes.json();
    const trailerPrompt = scriptData.choices?.[0]?.message?.content?.trim() || `Cinematic movie trailer scene for "${book.title}", dramatic lighting, epic atmosphere`;

    // Step 2: Generate trailer video using Luma AI
    const lumaApiKey = process.env.LUMA_API_KEY;
    if (!lumaApiKey) {
      return NextResponse.json({ error: 'Video generation not configured' }, { status: 500 });
    }

    // Use book poster as reference image if available
    const lumaBody: any = {
      prompt: trailerPrompt,
      aspect_ratio: '16:9',
      loop: false,
    };

    if (book.posterUrl) {
      lumaBody.keyframes = {
        frame0: { type: 'image', url: book.posterUrl },
      };
    }

    const lumaRes = await fetch('https://api.lumalabs.ai/dream-machine/v1/generations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${lumaApiKey}` },
      body: JSON.stringify(lumaBody),
    });

    if (!lumaRes.ok) {
      const errText = await lumaRes.text();
      console.error('Luma generation failed:', errText);
      return NextResponse.json({ error: 'Video generation failed' }, { status: 500 });
    }

    const lumaData = await lumaRes.json();
    const generationId = lumaData.id;

    // Poll for completion (max ~3 min)
    let trailerUrl = '';
    for (let i = 0; i < 36; i++) {
      await new Promise(r => setTimeout(r, 5000));
      const pollRes = await fetch(`https://api.lumalabs.ai/dream-machine/v1/generations/${generationId}`, {
        headers: { 'Authorization': `Bearer ${lumaApiKey}` },
      });
      if (!pollRes.ok) continue;
      const pollData = await pollRes.json();

      if (pollData.state === 'completed' && pollData.assets?.video) {
        trailerUrl = pollData.assets.video;
        break;
      }
      if (pollData.state === 'failed') {
        console.error('Luma generation failed:', pollData.failure_reason);
        return NextResponse.json({ error: 'Video generation failed: ' + (pollData.failure_reason || 'Unknown') }, { status: 500 });
      }
    }

    if (!trailerUrl) {
      return NextResponse.json({ error: 'Video generation timed out' }, { status: 504 });
    }

    // Update purchase with delivery data
    await prisma.addOnPurchase.update({
      where: { id: purchase.id },
      data: {
        deliveredAt: new Date(),
        deliveryData: JSON.stringify({ trailerUrl, trailerPrompt }),
      },
    });

    return NextResponse.json({ trailerUrl, status: 'delivered' });
  } catch (error: any) {
    console.error('Generate trailer error:', error);
    return NextResponse.json({ error: 'Failed to generate trailer' }, { status: 500 });
  }
}

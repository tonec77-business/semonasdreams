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
      select: { id: true, title: true, author: true, genre: true, description: true, extractedText: true, bookDna: true },
    });
    if (!book) return NextResponse.json({ error: 'Book not found' }, { status: 404 });

    if (book.bookDna) {
      return NextResponse.json({ dna: JSON.parse(book.bookDna) });
    }

    const textSample = (book.extractedText || '').slice(0, 4000);
    const prompt = `Analyze this book and create its "Book DNA" — a visual fingerprint profile.

Title: ${book.title}
Author: ${book.author}
Genre: ${book.genre || 'Unknown'}
Description: ${book.description || 'N/A'}

Text excerpt:
${textSample}

Provide a DNA profile with these elements (each as an array of {name, value} objects where value is 0-100):
- genres: Top 5 genre influences (e.g. Romance 80, Thriller 45, Mystery 60)
- moods: Top 5 dominant moods (e.g. Melancholy 70, Tension 85, Hope 40)
- themes: Top 5 core themes (e.g. Redemption 90, Love 75, Power 55)
- pacing: Pace profile {slow, medium, fast, climactic} as percentages
- visualStyle: Top 4 visual descriptors for adaptation (e.g. "Dark & Moody" 80, "Sweeping Landscapes" 65)
- era: Setting time period label
- complexity: Narrative complexity 1-100
- colorPalette: Array of 5 hex colors that represent the book's mood

Respond ONLY with valid JSON:
{"genres": [{"name": "string", "value": number}], "moods": [{"name": "string", "value": number}], "themes": [{"name": "string", "value": number}], "pacing": {"slow": number, "medium": number, "fast": number, "climactic": number}, "visualStyle": [{"name": "string", "value": number}], "era": "string", "complexity": number, "colorPalette": ["#hex", "#hex", "#hex", "#hex", "#hex"]}`;

    const llmRes = await fetch('https://routellm.abacus.ai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.ABACUSAI_API_KEY}` },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        max_tokens: 800,
      }),
    });

    if (!llmRes.ok) return NextResponse.json({ error: 'AI analysis failed' }, { status: 500 });

    const llmData = await llmRes.json();
    const content = llmData.choices?.[0]?.message?.content || '';

    let dna;
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      dna = JSON.parse(jsonMatch?.[0] || content);
    } catch {
      return NextResponse.json({ error: 'Failed to parse AI response' }, { status: 500 });
    }

    await prisma.book.update({
      where: { id: book.id },
      data: { bookDna: JSON.stringify(dna) },
    });

    return NextResponse.json({ dna });
  } catch (err) {
    console.error('Book DNA error:', err);
    return NextResponse.json({ error: 'Failed to generate Book DNA' }, { status: 500 });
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
      select: { bookDna: true },
    });
    if (!book) return NextResponse.json({ error: 'Book not found' }, { status: 404 });

    if (!book.bookDna) return NextResponse.json({ dna: null });

    return NextResponse.json({ dna: JSON.parse(book.bookDna) });
  } catch (err) {
    console.error('Get Book DNA error:', err);
    return NextResponse.json({ error: 'Failed to get Book DNA' }, { status: 500 });
  }
}

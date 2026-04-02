export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const bookId = params.id;
    const book = await prisma.book.findFirst({
      where: { id: bookId },
      select: { id: true, title: true, extractedText: true, userId: true },
    });

    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }

    if (!book.extractedText || book.extractedText.length < 50) {
      return NextResponse.json({ error: 'Book has no extracted text to analyze' }, { status: 400 });
    }

    // Use first ~15k chars for character extraction
    const textSample = book.extractedText.substring(0, 15000);

    const llmRes = await fetch('https://apps.abacus.ai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        messages: [{
          role: 'system',
          content: `You are a literary analyst. Extract the main characters from a book excerpt. Return ONLY valid JSON — no markdown, no code fences, no commentary. Return an array of character objects with these fields:
- name (string, required): The character's full name as used in the text
- faceDescription (string): Facial features described or implied
- hairDescription (string): Hair color, style, length
- bodyType (string): Build, physique
- age (string): Approximate age or age range
- skinTone (string): Skin tone if mentioned or implied
- defaultOutfit (string): Typical clothing/attire
- styleNotes (string): Any other visual or personality notes useful for creating a visual portrait

Extract up to 8 main characters. If a trait is not mentioned, provide a reasonable creative inference based on context. Focus on characters with significant appearances.`,
        }, {
          role: 'user',
          content: `Book title: "${book.title}"\n\nExcerpt:\n${textSample}\n\nExtract the main characters as a JSON array.`,
        }],
        max_tokens: 4000,
        temperature: 0.3,
      }),
    });

    if (!llmRes.ok) {
      return NextResponse.json({ error: 'AI character extraction failed' }, { status: 500 });
    }

    const llmData = await llmRes.json();
    const rawContent = llmData?.choices?.[0]?.message?.content ?? '';

    let characters: Array<{
      name: string;
      faceDescription?: string;
      hairDescription?: string;
      bodyType?: string;
      age?: string;
      skinTone?: string;
      defaultOutfit?: string;
      styleNotes?: string;
    }> = [];

    try {
      const cleaned = rawContent.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
      const parsed = JSON.parse(cleaned);
      characters = Array.isArray(parsed) ? parsed : (parsed.characters || []);
    } catch {
      const match = rawContent.match(/\[[\s\S]*\]/);
      if (match) {
        try { characters = JSON.parse(match[0]); } catch { /* ignore */ }
      }
    }

    if (!characters.length) {
      return NextResponse.json({ error: 'Could not identify characters in this book' }, { status: 400 });
    }

    const created: string[] = [];
    for (const char of characters) {
      if (!char.name) continue;

      const promptParts: string[] = [];
      if (char.age) promptParts.push(char.age);
      if (char.skinTone) promptParts.push(`${char.skinTone} skin`);
      if (char.faceDescription) promptParts.push(char.faceDescription);
      if (char.hairDescription) promptParts.push(char.hairDescription);
      if (char.bodyType) promptParts.push(char.bodyType);
      if (char.defaultOutfit) promptParts.push(`wearing ${char.defaultOutfit}`);
      if (char.styleNotes) promptParts.push(char.styleNotes);

      const visualPrompt = promptParts.length > 0
        ? `${char.name}: ${promptParts.join(', ')}`
        : char.name;

      try {
        await prisma.character.upsert({
          where: { bookId_name: { bookId, name: char.name } },
          update: {},
          create: {
            bookId,
            name: char.name,
            faceDescription: char.faceDescription || null,
            hairDescription: char.hairDescription || null,
            bodyType: char.bodyType || null,
            age: char.age || null,
            skinTone: char.skinTone || null,
            defaultOutfit: char.defaultOutfit || null,
            styleNotes: char.styleNotes || null,
            visualPrompt,
            isLocked: false,
          },
        });
        created.push(char.name);
      } catch (err) {
        console.error(`Failed to create character "${char.name}":`, err);
      }
    }

    // Fetch all characters for this book
    const allCharacters = await prisma.character.findMany({
      where: { bookId },
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json({
      message: `Extracted ${created.length} characters`,
      extracted: created,
      characters: allCharacters,
    });
  } catch (err) {
    console.error('Character extraction error:', err);
    return NextResponse.json({ error: 'Failed to extract characters' }, { status: 500 });
  }
}

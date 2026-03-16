import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET - List characters for a book
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const bookId = searchParams.get('bookId');

    if (!bookId) {
      return NextResponse.json({ error: 'bookId is required' }, { status: 400 });
    }

    // Verify book belongs to user
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }

    const characters = await prisma.character.findMany({
      where: { bookId },
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json({ characters });
  } catch (error) {
    console.error('Failed to fetch characters:', error);
    return NextResponse.json({ error: 'Failed to fetch characters' }, { status: 500 });
  }
}

// POST - Create a new character
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const {
      bookId,
      name,
      faceDescription,
      hairDescription,
      bodyType,
      height,
      age,
      skinTone,
      defaultOutfit,
      styleNotes,
      referenceImageUrl,
    } = body;

    if (!bookId || !name) {
      return NextResponse.json({ error: 'bookId and name are required' }, { status: 400 });
    }

    // Verify book belongs to user
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }

    // Build the composite visual prompt from all traits
    const promptParts: string[] = [];
    if (age) promptParts.push(age);
    if (skinTone) promptParts.push(`${skinTone} skin`);
    if (faceDescription) promptParts.push(faceDescription);
    if (hairDescription) promptParts.push(hairDescription);
    if (bodyType) promptParts.push(bodyType);
    if (height) promptParts.push(height);
    if (defaultOutfit) promptParts.push(`wearing ${defaultOutfit}`);
    if (styleNotes) promptParts.push(styleNotes);

    const visualPrompt = promptParts.length > 0
      ? `${name}: ${promptParts.join(', ')}`
      : `${name}`;

    const character = await prisma.character.create({
      data: {
        bookId,
        name,
        faceDescription,
        hairDescription,
        bodyType,
        height,
        age,
        skinTone,
        defaultOutfit,
        styleNotes,
        referenceImageUrl,
        visualPrompt,
        isLocked: false,
      },
    });

    return NextResponse.json({ character });
  } catch (error) {
    console.error('Failed to create character:', error);
    return NextResponse.json({ error: 'Failed to create character' }, { status: 500 });
  }
}

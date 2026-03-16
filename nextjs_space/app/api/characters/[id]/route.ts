import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET - Get a single character
export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const character = await prisma.character.findUnique({
      where: { id: params.id },
      include: { book: { select: { userId: true } } },
    });

    if (!character || character.book.userId !== userId) {
      return NextResponse.json({ error: 'Character not found' }, { status: 404 });
    }

    return NextResponse.json({ character });
  } catch (error) {
    console.error('Failed to fetch character:', error);
    return NextResponse.json({ error: 'Failed to fetch character' }, { status: 500 });
  }
}

// PUT - Update a character
export async function PUT(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const existing = await prisma.character.findUnique({
      where: { id: params.id },
      include: { book: { select: { userId: true } } },
    });

    if (!existing || existing.book.userId !== userId) {
      return NextResponse.json({ error: 'Character not found' }, { status: 404 });
    }

    // If character is locked, only allow updating referenceImageUrl and baseImageUrl
    if (existing.isLocked) {
      const body = await req.json();
      const { referenceImageUrl, baseImageUrl } = body;
      
      const character = await prisma.character.update({
        where: { id: params.id },
        data: { referenceImageUrl, baseImageUrl },
      });
      
      return NextResponse.json({ character, message: 'Character is locked. Only images can be updated.' });
    }

    const body = await req.json();
    const {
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
      baseImageUrl,
      isLocked,
    } = body;

    // Rebuild visual prompt
    const promptParts: string[] = [];
    if (age) promptParts.push(age);
    if (skinTone) promptParts.push(`${skinTone} skin`);
    if (faceDescription) promptParts.push(faceDescription);
    if (hairDescription) promptParts.push(hairDescription);
    if (bodyType) promptParts.push(bodyType);
    if (height) promptParts.push(height);
    if (defaultOutfit) promptParts.push(`wearing ${defaultOutfit}`);
    if (styleNotes) promptParts.push(styleNotes);

    const finalName = name || existing.name;
    const visualPrompt = promptParts.length > 0
      ? `${finalName}: ${promptParts.join(', ')}`
      : `${finalName}`;

    const character = await prisma.character.update({
      where: { id: params.id },
      data: {
        name: finalName,
        faceDescription,
        hairDescription,
        bodyType,
        height,
        age,
        skinTone,
        defaultOutfit,
        styleNotes,
        referenceImageUrl,
        baseImageUrl,
        visualPrompt,
        isLocked: isLocked ?? existing.isLocked,
      },
    });

    return NextResponse.json({ character });
  } catch (error) {
    console.error('Failed to update character:', error);
    return NextResponse.json({ error: 'Failed to update character' }, { status: 500 });
  }
}

// DELETE - Delete a character
export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const character = await prisma.character.findUnique({
      where: { id: params.id },
      include: { book: { select: { userId: true } } },
    });

    if (!character || character.book.userId !== userId) {
      return NextResponse.json({ error: 'Character not found' }, { status: 404 });
    }

    await prisma.character.delete({ where: { id: params.id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete character:', error);
    return NextResponse.json({ error: 'Failed to delete character' }, { status: 500 });
  }
}

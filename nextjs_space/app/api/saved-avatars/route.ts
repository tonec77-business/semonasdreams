import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET: List saved avatars for current user
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const avatars = await prisma.savedAvatar.findMany({
      where: { userId: session.user.id as string },
      orderBy: { updatedAt: 'desc' },
    });
    return NextResponse.json({ avatars });
  } catch (error) {
    console.error('Error fetching saved avatars:', error);
    return NextResponse.json({ error: 'Failed to fetch avatars' }, { status: 500 });
  }
}

// POST: Save a new avatar
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { name, imageUrl, imagePath, faceDescription, hairDescription, bodyType, age, skinTone, notes } = body;

    if (!name || !imageUrl) {
      return NextResponse.json({ error: 'Name and image URL are required' }, { status: 400 });
    }

    const avatar = await prisma.savedAvatar.create({
      data: {
        userId: session.user.id as string,
        name,
        imageUrl,
        imagePath: imagePath || null,
        faceDescription: faceDescription || null,
        hairDescription: hairDescription || null,
        bodyType: bodyType || null,
        age: age || null,
        skinTone: skinTone || null,
        notes: notes || null,
      },
    });
    return NextResponse.json({ avatar }, { status: 201 });
  } catch (error) {
    console.error('Error saving avatar:', error);
    return NextResponse.json({ error: 'Failed to save avatar' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Please sign in to like' }, { status: 401 });
    }

    const body = await req.json();
    const { chapterId } = body;

    if (!chapterId) {
      return NextResponse.json({ error: 'Chapter ID required' }, { status: 400 });
    }

    // Increment likes
    const chapter = await prisma.communityChapter.update({
      where: { id: chapterId },
      data: { likes: { increment: 1 } },
    });

    return NextResponse.json({ success: true, likes: chapter.likes });
  } catch (error) {
    console.error('Like error:', error);
    return NextResponse.json({ error: 'Failed to like chapter' }, { status: 500 });
  }
}

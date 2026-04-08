export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Return ONLY user-owned/uploaded books (not site library books)
    const books = await prisma.book.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: { id: true, title: true, author: true, fileName: true, fileType: true, totalChapters: true, createdAt: true, masterVideoUrl: true, masterThumbnailUrl: true, isPublic: true, userId: true },
    });
    return NextResponse.json({ books });
  } catch (err: unknown) {
    console.error('Books fetch error:', err);
    return NextResponse.json({ error: 'Failed to fetch books' }, { status: 500 });
  }
}

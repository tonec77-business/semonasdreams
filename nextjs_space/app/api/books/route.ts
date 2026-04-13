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

    // Get user's own uploaded/created books
    const ownBooks = await prisma.book.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: { id: true, title: true, author: true, fileName: true, fileType: true, totalChapters: true, createdAt: true, masterVideoUrl: true, masterThumbnailUrl: true, isPublic: true, userId: true, description: true, genre: true, coverImageUrl: true, adaptationScore: true, _count: { select: { characters: true, projects: true } } },
    });

    // Get books added from Site Library via UserLibrary
    const libraryEntries = await prisma.userLibrary.findMany({
      where: { userId },
      include: {
        book: {
          select: { id: true, title: true, author: true, fileName: true, fileType: true, totalChapters: true, createdAt: true, masterVideoUrl: true, masterThumbnailUrl: true, isPublic: true, userId: true, description: true, genre: true, coverImageUrl: true, adaptationScore: true, _count: { select: { characters: true, projects: true } } },
        },
      },
      orderBy: { addedAt: 'desc' },
    });
    const libraryBooks = libraryEntries.map((entry) => entry.book);

    // Merge, deduplicate (own books take priority)
    const ownBookIds = new Set(ownBooks.map((b) => b.id));
    const mergedBooks = [
      ...ownBooks,
      ...libraryBooks.filter((b) => !ownBookIds.has(b.id)),
    ];

    return NextResponse.json({ books: mergedBooks });
  } catch (err: unknown) {
    console.error('Books fetch error:', err);
    return NextResponse.json({ error: 'Failed to fetch books' }, { status: 500 });
  }
}

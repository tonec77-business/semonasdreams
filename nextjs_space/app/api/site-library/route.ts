export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

// GET: Browse all public books with user's add status
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Get all public books
    const publicBooks = await prisma.book.findMany({
      where: { isPublic: true },
      orderBy: { title: 'asc' },
      select: {
        id: true,
        title: true,
        author: true,
        genre: true,
        description: true,
        totalChapters: true,
        coverImageUrl: true,
        masterVideoUrl: true,
        masterThumbnailUrl: true,
        createdAt: true,
      },
    });

    // Get IDs of books user has added to their library
    const userLibrary = await prisma.userLibrary.findMany({
      where: { userId },
      select: { bookId: true },
    });
    const addedBookIds = new Set(userLibrary.map((ul) => ul.bookId));

    const books = publicBooks.map((book) => ({
      ...book,
      isAdded: addedBookIds.has(book.id),
    }));

    return NextResponse.json({ books });
  } catch (err: unknown) {
    console.error('Site library fetch error:', err);
    return NextResponse.json({ error: 'Failed to fetch site library' }, { status: 500 });
  }
}

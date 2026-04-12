export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { bookId } = await request.json();
    if (!bookId) return NextResponse.json({ error: 'Missing bookId' }, { status: 400 });

    // Verify the book exists and is public
    const book = await prisma.book.findFirst({ where: { id: bookId, isPublic: true } });
    if (!book) return NextResponse.json({ error: 'Book not found or not public' }, { status: 404 });

    // Add to user's library (upsert to avoid duplicates)
    await prisma.userLibrary.upsert({
      where: { userId_bookId: { userId, bookId } },
      update: {},
      create: { userId, bookId },
    });

    return NextResponse.json({ success: true, message: 'Book added to your library' });
  } catch (err: any) {
    console.error('Add to library error:', err);
    // Handle foreign key violation (user session has stale userId after DB reset)
    if (err?.code === 'P2003') {
      return NextResponse.json({ error: 'Your session has expired. Please log out and log back in.' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Failed to add book' }, { status: 500 });
  }
}

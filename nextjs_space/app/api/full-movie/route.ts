export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { getUserAccess } from '@/lib/access';

// GET: List user's full movies
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const movies = await prisma.fullMovie.findMany({
      where: { userId },
      include: {
        book: { select: { id: true, title: true, author: true, coverImageUrl: true, totalChapters: true } },
        chapterProjects: {
          orderBy: { orderIndex: 'asc' },
          select: { id: true, chapterIndex: true, chapterTitle: true, status: true, videoUrl: true, orderIndex: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ movies });
  } catch (err) {
    console.error('Error fetching full movies:', err);
    return NextResponse.json({ error: 'Failed to fetch movies' }, { status: 500 });
  }
}

// POST: Create a new full movie
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Check access — Studio tier or higher required
    const access = await getUserAccess(userId);
    if (!access.isStudioTier && !access.hasFullAccess) {
      return NextResponse.json(
        { error: 'Full Movie Mode requires a Studio subscription or higher.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { bookId, title, chapterIndices, voiceStyle, pacing, sceneCount, aestheticEngine } = body;

    if (!bookId || !chapterIndices || !Array.isArray(chapterIndices) || chapterIndices.length < 2) {
      return NextResponse.json({ error: 'Select at least 2 chapters for a full movie.' }, { status: 400 });
    }

    // Verify book access
    const book = await prisma.book.findFirst({ where: { id: bookId } });
    if (!book) return NextResponse.json({ error: 'Book not found' }, { status: 404 });

    // Parse chapter data to get titles
    let chapters: { title: string; text: string }[] = [];
    try {
      chapters = JSON.parse(book.chapterData || '[]');
    } catch { chapters = []; }

    // Create the full movie record
    const fullMovie = await prisma.fullMovie.create({
      data: {
        title: title || `${book.title} — Full Movie`,
        bookId,
        userId,
        chapterIndices: JSON.stringify(chapterIndices),
        totalChapters: chapterIndices.length,
        voiceStyle: voiceStyle || 'dramatic',
        pacing: pacing || 'balanced',
        sceneCount: sceneCount || 6,
        aestheticEngine: aestheticEngine || null,
        status: 'draft',
      },
    });

    // Create chapter entries
    const chapterEntries = chapterIndices.map((chIdx: number, orderIdx: number) => ({
      fullMovieId: fullMovie.id,
      chapterIndex: chIdx,
      chapterTitle: chapters[chIdx]?.title || `Chapter ${chIdx + 1}`,
      orderIndex: orderIdx,
      status: 'pending',
    }));

    await prisma.fullMovieChapter.createMany({ data: chapterEntries });

    return NextResponse.json({
      movie: {
        id: fullMovie.id,
        title: fullMovie.title,
        totalChapters: fullMovie.totalChapters,
        status: fullMovie.status,
      },
    });
  } catch (err) {
    console.error('Error creating full movie:', err);
    return NextResponse.json({ error: 'Failed to create movie' }, { status: 500 });
  }
}

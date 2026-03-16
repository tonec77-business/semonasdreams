import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface SessionUser {
  id?: string;
  role?: string;
}

// GET - List chapter drops (for subscribers or author)
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as SessionUser)?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const bookId = searchParams.get('bookId');
    const authorId = searchParams.get('authorId');
    const upcoming = searchParams.get('upcoming') === 'true';

    const where: Record<string, unknown> = {};

    if (bookId) {
      where.bookId = bookId;
    }

    if (authorId) {
      where.book = { userId: authorId };
    }

    if (upcoming) {
      where.status = 'scheduled';
      where.scheduledAt = { gt: new Date() };
    }

    const drops = await prisma.chapterDrop.findMany({
      where,
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            coverImageUrl: true,
            userId: true,
            user: { select: { id: true, name: true, profileImageUrl: true } },
          },
        },
      },
      orderBy: { scheduledAt: 'asc' },
    });

    return NextResponse.json({ drops });
  } catch (error) {
    console.error('Error fetching chapter drops:', error);
    return NextResponse.json({ error: 'Failed to fetch chapter drops' }, { status: 500 });
  }
}

// POST - Create a new chapter drop (author only)
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as SessionUser)?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { bookId, chapterIndex, title, description, scheduledAt, previewText, exclusiveHours } = body;

    if (!bookId || chapterIndex === undefined || !title || !scheduledAt) {
      return NextResponse.json({ error: 'Missing required fields: bookId, chapterIndex, title, scheduledAt' }, { status: 400 });
    }

    // Verify the book belongs to the user
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) {
      return NextResponse.json({ error: 'Book not found or not yours' }, { status: 404 });
    }

    // Validate chapter index
    if (chapterIndex < 0 || chapterIndex >= book.totalChapters) {
      return NextResponse.json({ error: `Invalid chapter index. Book has ${book.totalChapters} chapters (0-${book.totalChapters - 1})` }, { status: 400 });
    }

    const scheduledDate = new Date(scheduledAt);
    if (scheduledDate <= new Date()) {
      return NextResponse.json({ error: 'Scheduled date must be in the future' }, { status: 400 });
    }

    const drop = await prisma.chapterDrop.create({
      data: {
        bookId,
        chapterIndex,
        title,
        description: description || null,
        scheduledAt: scheduledDate,
        previewText: previewText || null,
        exclusiveHours: exclusiveHours || 0,
      },
      include: {
        book: {
          select: { id: true, title: true, author: true },
        },
      },
    });

    return NextResponse.json({ message: 'Chapter drop scheduled', drop });
  } catch (error: unknown) {
    console.error('Error creating chapter drop:', error);
    if (error instanceof Error && error.message.includes('Unique constraint')) {
      return NextResponse.json({ error: 'A chapter drop already exists for this chapter' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Failed to create chapter drop' }, { status: 500 });
  }
}

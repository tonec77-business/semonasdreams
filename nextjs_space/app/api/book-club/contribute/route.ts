import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const PAID_PLANS = ['storyteller', 'visionary', 'studio'];

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Please sign in to contribute' }, { status: 401 });
    }

    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    // Check user's subscription plan
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { subscriptionPlan: true, name: true, email: true },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (!PAID_PLANS.includes(user.subscriptionPlan.toLowerCase())) {
      return NextResponse.json(
        { error: 'Upgrade to a paid plan to contribute to community stories' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { bookId, title, content } = body;

    if (!bookId || !content) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (content.length < 100) {
      return NextResponse.json({ error: 'Chapter must be at least 100 characters' }, { status: 400 });
    }

    if (content.length > 10000) {
      return NextResponse.json({ error: 'Chapter must be less than 10,000 characters' }, { status: 400 });
    }

    // Get the book
    const book = await prisma.communityBook.findUnique({
      where: { id: bookId },
      include: { chapters: { orderBy: { chapterNumber: 'desc' }, take: 1 } },
    });

    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }

    if (book.status !== 'active') {
      return NextResponse.json({ error: 'This book is no longer accepting contributions' }, { status: 400 });
    }

    // Get the next chapter number
    const lastChapter = book.chapters[0];
    const nextChapterNumber = lastChapter ? lastChapter.chapterNumber + 1 : 1;

    // Create the chapter
    const chapter = await prisma.communityChapter.create({
      data: {
        communityBookId: bookId,
        chapterNumber: nextChapterNumber,
        title: title || `Chapter ${nextChapterNumber}`,
        content,
        authorId: userId,
        authorName: user.name || user.email?.split('@')[0] || 'Anonymous',
        isAIGenerated: false,
      },
    });

    // Update the book's total chapters
    await prisma.communityBook.update({
      where: { id: bookId },
      data: { totalChapters: nextChapterNumber },
    });

    return NextResponse.json({
      success: true,
      chapter: {
        id: chapter.id,
        chapterNumber: chapter.chapterNumber,
        title: chapter.title,
      },
    });
  } catch (error) {
    console.error('Contribute error:', error);
    return NextResponse.json({ error: 'Failed to add contribution' }, { status: 500 });
  }
}

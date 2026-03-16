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
    const projects = await prisma.project.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { book: { select: { title: true } }, scenes: { select: { id: true, imageUrl: true, orderIndex: true }, orderBy: { orderIndex: 'asc' } } },
    });
    return NextResponse.json({ projects });
  } catch (err: unknown) {
    console.error(err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { bookId, chapterIndex, chapterTitle, chapterText, voiceStyle, title, voiceConfig, aestheticEngine } = await request.json();
    if (!bookId || chapterText === undefined) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    
    // Check if book exists
    const book = await prisma.book.findFirst({ where: { id: bookId } });
    if (!book) return NextResponse.json({ error: 'Book not found' }, { status: 404 });

    // Access check: user owns book OR it's a public book in their library
    if (book.userId !== userId) {
      if (!book.isPublic) return NextResponse.json({ error: 'Book not found' }, { status: 404 });
      const inLibrary = await prisma.userLibrary.findUnique({
        where: { userId_bookId: { userId, bookId: book.id } },
      });
      if (!inLibrary) return NextResponse.json({ error: 'Add this book to your library first' }, { status: 403 });
    }
    
    // Check if user is allowed to create their own version
    if (book.allowUserVideos === false && book.userId !== userId) {
      return NextResponse.json({ 
        error: 'This book does not allow custom video creation' 
      }, { status: 403 });
    }
    
    const project = await prisma.project.create({
      data: {
        title: title ?? `${book.title} - ${chapterTitle ?? 'Chapter'}`,
        chapterIndex: chapterIndex ?? 0,
        chapterTitle: chapterTitle ?? 'Chapter 1',
        chapterText: chapterText ?? '',
        voiceStyle: voiceStyle ?? 'dramatic',
        userId,
        bookId,
        status: 'draft',
        // Create voice config if provided
        ...(voiceConfig?.voiceName ? {
          voiceConfig: {
            create: {
              voiceName: voiceConfig.voiceName,
              language: voiceConfig.language || 'en-US',
              style: voiceConfig.style || null,
              pitch: voiceConfig.pitch || null,
              rate: voiceConfig.rate || null,
            },
          },
        } : {}),
      },
    });

    // Store aesthetic engine preference in the book if user owns it
    // (For non-owners, the aesthetic is applied per-project in generate route)
    // We'll pass this info to the generate route through a different mechanism
    
    return NextResponse.json({ 
      project: { id: project.id },
      aestheticEngine: aestheticEngine || book.aestheticEngine || null,
    }, { status: 201 });
  } catch (err: unknown) {
    console.error(err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

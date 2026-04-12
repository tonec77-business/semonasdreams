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

    const { bookId, chapters, voiceStyle, voiceConfig, aestheticEngine } = await request.json();
    // chapters: Array<{ index: number; title: string; text: string }>
    if (!bookId || !chapters || !Array.isArray(chapters) || chapters.length === 0) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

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
        error: 'This book does not allow custom video creation',
      }, { status: 403 });
    }

    // Combine all selected chapters into ONE project
    const sortedChapters = chapters.sort((a: { index: number }, b: { index: number }) => a.index - b.index);

    // Build combined title
    const chapterLabels = sortedChapters.map((ch: { title?: string; index: number }) =>
      ch.title || `Chapter ${ch.index + 1}`
    );
    const projectTitle = sortedChapters.length === 1
      ? `${book.title} — ${chapterLabels[0]}`
      : `${book.title} — ${chapterLabels.length} Chapters`;

    // Build combined chapter title and text
    const combinedTitle = sortedChapters.length === 1
      ? chapterLabels[0]
      : chapterLabels.join(' • ');

    const combinedText = sortedChapters
      .map((ch: { title?: string; index: number; text?: string }) => {
        const heading = ch.title || `Chapter ${ch.index + 1}`;
        return `--- ${heading} ---\n\n${ch.text || ''}`;
      })
      .join('\n\n\n');

    const project = await prisma.project.create({
      data: {
        title: projectTitle,
        chapterIndex: sortedChapters[0].index ?? 0,
        chapterTitle: combinedTitle,
        chapterText: combinedText,
        voiceStyle: voiceStyle || 'dramatic',
        aestheticEngine: aestheticEngine || null,
        userId,
        bookId,
        status: 'draft',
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

    return NextResponse.json({
      project: { id: project.id, title: project.title },
      projects: [{ id: project.id, title: project.title, chapterIndex: sortedChapters[0].index }],
      count: 1,
    }, { status: 201 });
  } catch (err: unknown) {
    console.error('Batch project creation error:', err);
    return NextResponse.json({ error: 'Failed to create projects' }, { status: 500 });
  }
}

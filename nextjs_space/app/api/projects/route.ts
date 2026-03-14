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
    const { bookId, chapterIndex, chapterTitle, chapterText, voiceStyle, title } = await request.json();
    if (!bookId || chapterText === undefined) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    const book = await prisma.book.findFirst({ where: { id: bookId, userId } });
    if (!book) return NextResponse.json({ error: 'Book not found' }, { status: 404 });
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
      },
    });
    return NextResponse.json({ project: { id: project.id } }, { status: 201 });
  } catch (err: unknown) {
    console.error(err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

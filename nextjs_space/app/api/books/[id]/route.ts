export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const book = await prisma.book.findFirst({ where: { id: params?.id } });
    if (!book) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // Allow access if: user owns the book, or it's a public book in their library
    if (book.userId !== userId) {
      if (!book.isPublic) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      const inLibrary = await prisma.userLibrary.findUnique({
        where: { userId_bookId: { userId, bookId: book.id } },
      });
      if (!inLibrary) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json({ book });
  } catch (err: unknown) {
    console.error(err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    const book = await prisma.book.findFirst({ where: { id: params?.id, userId } });
    if (!book) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    await prisma.book.delete({ where: { id: params?.id } });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error(err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

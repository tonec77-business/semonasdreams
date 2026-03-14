export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = session.user as { id?: string; role?: string };
    if (!user.id || (user.role !== 'author' && user.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const books = await prisma.book.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { projects: true } },
      },
    });

    const formatted = books.map((b: any) => ({
      id: b.id,
      title: b.title,
      author: b.author,
      fileName: b.fileName,
      fileType: b.fileType,
      totalChapters: b.totalChapters,
      status: b.status,
      genre: b.genre,
      description: b.description,
      coverImageUrl: b.coverImageUrl,
      downloadCount: b.downloadCount,
      createdAt: b.createdAt,
      projectCount: b._count.projects,
    }));

    return NextResponse.json({ books: formatted });
  } catch (err: unknown) {
    console.error('Author books fetch error:', err);
    return NextResponse.json({ error: 'Failed to fetch books' }, { status: 500 });
  }
}

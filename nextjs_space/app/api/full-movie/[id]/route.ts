export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

// GET: Get full movie details
export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const movie = await prisma.fullMovie.findFirst({
      where: { id: params.id, userId },
      include: {
        book: { select: { id: true, title: true, author: true, coverImageUrl: true, totalChapters: true, chapterData: true } },
        chapterProjects: {
          orderBy: { orderIndex: 'asc' },
          include: {
            project: {
              select: { id: true, title: true, status: true, videoUrl: true, thumbnailUrl: true },
            },
          },
        },
      },
    });

    if (!movie) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    return NextResponse.json({ movie });
  } catch (err) {
    console.error('Error fetching full movie:', err);
    return NextResponse.json({ error: 'Failed to fetch movie' }, { status: 500 });
  }
}

// DELETE: Delete a full movie
export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;

    const movie = await prisma.fullMovie.findFirst({ where: { id: params.id, userId } });
    if (!movie) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    await prisma.fullMovie.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Error deleting full movie:', err);
    return NextResponse.json({ error: 'Failed to delete movie' }, { status: 500 });
  }
}

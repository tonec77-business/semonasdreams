import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface SessionUser {
  id?: string;
  role?: string;
}

// PATCH - Update a chapter drop (reschedule, edit, publish, cancel)
export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as SessionUser)?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const drop = await prisma.chapterDrop.findUnique({
      where: { id: params.id },
      include: { book: { select: { userId: true } } },
    });

    if (!drop) {
      return NextResponse.json({ error: 'Chapter drop not found' }, { status: 404 });
    }

    if (drop.book.userId !== userId) {
      return NextResponse.json({ error: 'Not your book' }, { status: 403 });
    }

    const body = await request.json();
    const updateData: Record<string, unknown> = {};

    if (body.title) updateData.title = body.title;
    if (body.description !== undefined) updateData.description = body.description;
    if (body.previewText !== undefined) updateData.previewText = body.previewText;
    if (body.exclusiveHours !== undefined) updateData.exclusiveHours = body.exclusiveHours;
    if (body.scheduledAt) updateData.scheduledAt = new Date(body.scheduledAt);

    // Handle status changes
    if (body.status === 'published' && drop.status === 'scheduled') {
      updateData.status = 'published';
      updateData.publishedAt = new Date();
    } else if (body.status === 'cancelled') {
      updateData.status = 'cancelled';
    }

    const updated = await prisma.chapterDrop.update({
      where: { id: params.id },
      data: updateData,
      include: {
        book: { select: { id: true, title: true } },
      },
    });

    return NextResponse.json({ message: 'Chapter drop updated', drop: updated });
  } catch (error) {
    console.error('Error updating chapter drop:', error);
    return NextResponse.json({ error: 'Failed to update chapter drop' }, { status: 500 });
  }
}

// DELETE - Remove a chapter drop
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as SessionUser)?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const drop = await prisma.chapterDrop.findUnique({
      where: { id: params.id },
      include: { book: { select: { userId: true } } },
    });

    if (!drop) {
      return NextResponse.json({ error: 'Chapter drop not found' }, { status: 404 });
    }

    if (drop.book.userId !== userId) {
      return NextResponse.json({ error: 'Not your book' }, { status: 403 });
    }

    await prisma.chapterDrop.delete({ where: { id: params.id } });

    return NextResponse.json({ message: 'Chapter drop deleted' });
  } catch (error) {
    console.error('Error deleting chapter drop:', error);
    return NextResponse.json({ error: 'Failed to delete chapter drop' }, { status: 500 });
  }
}

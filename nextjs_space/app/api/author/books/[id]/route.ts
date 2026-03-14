export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { deleteFile } from '@/lib/s3';

type RouteContext = { params: { id: string } };

export async function GET(_req: Request, context: RouteContext) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = session.user as { id?: string; role?: string };
    if (!user.id || (user.role !== 'author' && user.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const book = await prisma.book.findFirst({
      where: { id: context.params.id, userId: user.id },
      include: { _count: { select: { projects: true } } },
    });
    if (!book) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    return NextResponse.json({ book });
  } catch (err: unknown) {
    console.error('Author book fetch error:', err);
    return NextResponse.json({ error: 'Failed to fetch book' }, { status: 500 });
  }
}

export async function PATCH(req: Request, context: RouteContext) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = session.user as { id?: string; role?: string };
    if (!user.id || (user.role !== 'author' && user.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const existing = await prisma.book.findFirst({ where: { id: context.params.id, userId: user.id } });
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const body = await req.json();
    const allowed: Record<string, unknown> = {};
    const fields = ['title', 'author', 'genre', 'description', 'coverImageUrl', 'status'] as const;
    for (const f of fields) {
      if (body[f] !== undefined) allowed[f] = body[f];
    }

    const book = await prisma.book.update({
      where: { id: context.params.id },
      data: allowed,
    });

    return NextResponse.json({ book });
  } catch (err: unknown) {
    console.error('Author book update error:', err);
    return NextResponse.json({ error: 'Failed to update book' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, context: RouteContext) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = session.user as { id?: string; role?: string };
    if (!user.id || (user.role !== 'author' && user.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const existing = await prisma.book.findFirst({
      where: { id: context.params.id, userId: user.id },
      include: { _count: { select: { projects: true } } },
    });
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (existing._count.projects > 0) {
      return NextResponse.json({ error: 'Cannot delete a book that has associated projects. Delete the projects first.' }, { status: 400 });
    }

    // Delete from S3 if path exists
    if (existing.cloudStoragePath) {
      try { await deleteFile(existing.cloudStoragePath); } catch { /* ignore */ }
    }

    await prisma.book.delete({ where: { id: context.params.id } });

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error('Author book delete error:', err);
    return NextResponse.json({ error: 'Failed to delete book' }, { status: 500 });
  }
}

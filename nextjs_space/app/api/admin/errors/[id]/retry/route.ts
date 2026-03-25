import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/errors/[id]/retry
 * Admin resets a failed project status so user can retry generation.
 * Body: { type: 'project' | 'chapter' }
 */
export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const role = (session.user as { role?: string })?.role;
    if (role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const { type = 'project' } = body;

    if (type === 'chapter') {
      const chapter = await prisma.fullMovieChapter.findUnique({
        where: { id: params.id },
      });
      if (!chapter) {
        return NextResponse.json({ error: 'Chapter not found' }, { status: 404 });
      }

      await prisma.fullMovieChapter.update({
        where: { id: params.id },
        data: { status: 'pending', errorMessage: null },
      });

      console.log(`[AdminRetry] Reset chapter ${params.id} to pending`);
      return NextResponse.json({ success: true, type: 'chapter', id: params.id });
    } else {
      const project = await prisma.project.findUnique({
        where: { id: params.id },
      });
      if (!project) {
        return NextResponse.json({ error: 'Project not found' }, { status: 404 });
      }

      await prisma.project.update({
        where: { id: params.id },
        data: { status: 'draft', errorMessage: null },
      });

      console.log(`[AdminRetry] Reset project ${params.id} to draft`);
      return NextResponse.json({ success: true, type: 'project', id: params.id });
    }
  } catch (error) {
    console.error('Admin retry error:', error);
    return NextResponse.json({ error: 'Failed to reset for retry' }, { status: 500 });
  }
}

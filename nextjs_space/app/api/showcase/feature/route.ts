export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

// POST /api/showcase/feature - Toggle featured status (admin only)
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = session.user as { id?: string; role?: string };
    if (user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { projectId, featured } = await request.json();
    if (!projectId || typeof featured !== 'boolean') {
      return NextResponse.json({ error: 'Missing projectId or featured boolean' }, { status: 400 });
    }

    const project = await prisma.project.update({
      where: { id: projectId },
      data: { isFeatured: featured },
      select: { id: true, title: true, isFeatured: true },
    });

    return NextResponse.json({ success: true, project });
  } catch (error) {
    console.error('Feature toggle error:', error);
    return NextResponse.json({ error: 'Failed to update' }, { status: 500 });
  }
}

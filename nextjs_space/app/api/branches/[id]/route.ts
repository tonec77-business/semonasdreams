export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

// GET /api/branches/[id] - Get a specific branch
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const branch = await prisma.narrativeBranch.findUnique({
      where: { id: params.id },
      include: {
        plotPoint: {
          include: {
            book: { select: { id: true, title: true, aestheticEngine: true } },
          },
        },
        user: { select: { id: true, name: true } },
        project: { select: { id: true, status: true, videoUrl: true } },
      },
    });

    if (!branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
    }

    // Increment views
    await prisma.narrativeBranch.update({
      where: { id: params.id },
      data: { views: { increment: 1 } },
    });

    return NextResponse.json({ branch });
  } catch (err) {
    console.error('Get branch error:', err);
    return NextResponse.json({ error: 'Failed to fetch branch' }, { status: 500 });
  }
}

// PATCH /api/branches/[id] - Update a branch (like, update content)
export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as { id?: string })?.id;

    const body = await request.json();
    const { action, title, premise, rewrittenText, scenes, status } = body;

    const branch = await prisma.narrativeBranch.findUnique({
      where: { id: params.id },
    });

    if (!branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
    }

    // Handle like action
    if (action === 'like') {
      const updated = await prisma.narrativeBranch.update({
        where: { id: params.id },
        data: { likes: { increment: 1 } },
      });
      return NextResponse.json({ branch: updated });
    }

    // Only owner can update content
    if (branch.userId !== userId) {
      return NextResponse.json({ error: 'Not authorized to edit' }, { status: 403 });
    }

    const updateData: {
      title?: string;
      premise?: string;
      rewrittenText?: string;
      scenes?: string;
      status?: string;
    } = {};
    if (title) updateData.title = title;
    if (premise) updateData.premise = premise;
    if (rewrittenText) updateData.rewrittenText = rewrittenText;
    if (scenes) updateData.scenes = scenes;
    if (status) updateData.status = status;

    const updated = await prisma.narrativeBranch.update({
      where: { id: params.id },
      data: updateData,
    });

    return NextResponse.json({ branch: updated });
  } catch (err) {
    console.error('Update branch error:', err);
    return NextResponse.json({ error: 'Failed to update branch' }, { status: 500 });
  }
}

// DELETE /api/branches/[id] - Delete a branch
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as { id?: string })?.id;

    const branch = await prisma.narrativeBranch.findUnique({
      where: { id: params.id },
    });

    if (!branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
    }

    if (branch.userId !== userId) {
      return NextResponse.json({ error: 'Not authorized to delete' }, { status: 403 });
    }

    await prisma.narrativeBranch.delete({ where: { id: params.id } });

    return NextResponse.json({ message: 'Branch deleted' });
  } catch (err) {
    console.error('Delete branch error:', err);
    return NextResponse.json({ error: 'Failed to delete branch' }, { status: 500 });
  }
}

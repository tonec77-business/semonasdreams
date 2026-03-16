import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

// GET workspace details
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = (session.user as { id?: string })?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const workspace = await prisma.workspace.findUnique({
      where: { id: params.id },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            coverImageUrl: true,
            totalChapters: true,
          },
        },
        owner: { select: { id: true, name: true, email: true, profileImageUrl: true } },
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, profileImageUrl: true } },
          },
        },
        assets: {
          orderBy: { updatedAt: 'desc' },
          include: {
            createdBy: { select: { id: true, name: true } },
            approvedBy: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    // Check access
    const isOwner = workspace.ownerId === userId;
    const isMember = workspace.members.some(m => m.userId === userId);

    if (!isOwner && !isMember) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const membership = workspace.members.find(m => m.userId === userId);

    return NextResponse.json({
      workspace: {
        ...workspace,
        userRole: isOwner ? 'owner' : membership?.role || 'viewer',
        userPermissions: isOwner 
          ? ['edit_backgrounds', 'edit_characters', 'edit_audio', 'approve_changes', 'manage_members']
          : membership?.permissions || [],
        isOwner,
      },
    });
  } catch (err) {
    console.error('Error fetching workspace:', err);
    return NextResponse.json({ error: 'Failed to fetch workspace' }, { status: 500 });
  }
}

// PATCH update workspace
export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = (session.user as { id?: string })?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const workspace = await prisma.workspace.findUnique({
      where: { id: params.id },
      select: { ownerId: true },
    });

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    if (workspace.ownerId !== userId) {
      return NextResponse.json({ error: 'Only the owner can update workspace settings' }, { status: 403 });
    }

    const body = await request.json();
    const { name, description, status } = body;

    const updateData: Record<string, unknown> = {};
    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description || null;
    if (status && ['active', 'archived', 'completed'].includes(status)) {
      updateData.status = status;
    }

    const updated = await prisma.workspace.update({
      where: { id: params.id },
      data: updateData,
    });

    return NextResponse.json({ workspace: updated });
  } catch (err) {
    console.error('Error updating workspace:', err);
    return NextResponse.json({ error: 'Failed to update workspace' }, { status: 500 });
  }
}

// DELETE workspace
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = (session.user as { id?: string })?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const workspace = await prisma.workspace.findUnique({
      where: { id: params.id },
      select: { ownerId: true },
    });

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    if (workspace.ownerId !== userId) {
      return NextResponse.json({ error: 'Only the owner can delete the workspace' }, { status: 403 });
    }

    await prisma.workspace.delete({ where: { id: params.id } });

    return NextResponse.json({ message: 'Workspace deleted successfully' });
  } catch (err) {
    console.error('Error deleting workspace:', err);
    return NextResponse.json({ error: 'Failed to delete workspace' }, { status: 500 });
  }
}

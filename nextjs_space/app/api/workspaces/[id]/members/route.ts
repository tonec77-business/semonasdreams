import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

// GET workspace members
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
      select: {
        ownerId: true,
        members: { where: { userId } },
      },
    });

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    // Check access
    const hasAccess = workspace.ownerId === userId || workspace.members.length > 0;
    if (!hasAccess) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const members = await prisma.workspaceMember.findMany({
      where: { workspaceId: params.id },
      include: {
        user: { select: { id: true, name: true, email: true, profileImageUrl: true } },
      },
      orderBy: { joinedAt: 'asc' },
    });

    // Get owner info separately
    const owner = await prisma.user.findUnique({
      where: { id: workspace.ownerId },
      select: { id: true, name: true, email: true, profileImageUrl: true },
    });

    return NextResponse.json({
      owner,
      members,
    });
  } catch (err) {
    console.error('Error fetching members:', err);
    return NextResponse.json({ error: 'Failed to fetch members' }, { status: 500 });
  }
}

// PATCH update member role/permissions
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
      return NextResponse.json({ error: 'Only the owner can update member roles' }, { status: 403 });
    }

    const body = await request.json();
    const { memberId, role, permissions } = body;

    if (!memberId) {
      return NextResponse.json({ error: 'Member ID is required' }, { status: 400 });
    }

    const updateData: Record<string, unknown> = {};
    const validRoles = ['set_design', 'casting', 'score', 'director', 'viewer'];
    if (role && validRoles.includes(role)) {
      updateData.role = role;
    }
    if (permissions && Array.isArray(permissions)) {
      updateData.permissions = permissions;
    }
    updateData.lastActiveAt = new Date();

    const updated = await prisma.workspaceMember.update({
      where: { id: memberId },
      data: updateData,
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({ member: updated });
  } catch (err) {
    console.error('Error updating member:', err);
    return NextResponse.json({ error: 'Failed to update member' }, { status: 500 });
  }
}

// DELETE remove member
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
    const { searchParams } = new URL(request.url);
    const memberId = searchParams.get('memberId');

    if (!memberId) {
      return NextResponse.json({ error: 'Member ID is required' }, { status: 400 });
    }

    const workspace = await prisma.workspace.findUnique({
      where: { id: params.id },
      select: { ownerId: true },
    });

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    const member = await prisma.workspaceMember.findUnique({
      where: { id: memberId },
      select: { userId: true, workspaceId: true },
    });

    if (!member || member.workspaceId !== params.id) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    // Allow owner to remove anyone, or member to remove themselves
    const canRemove = workspace.ownerId === userId || member.userId === userId;
    if (!canRemove) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }

    await prisma.workspaceMember.delete({ where: { id: memberId } });

    return NextResponse.json({ message: 'Member removed successfully' });
  } catch (err) {
    console.error('Error removing member:', err);
    return NextResponse.json({ error: 'Failed to remove member' }, { status: 500 });
  }
}

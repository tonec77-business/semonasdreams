import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

// POST join workspace with invite code
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = (session.user as { id?: string })?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { inviteCode, preferredRole } = body;

    if (!inviteCode) {
      return NextResponse.json({ error: 'Invite code is required' }, { status: 400 });
    }

    // Find workspace by invite code
    const workspace = await prisma.workspace.findUnique({
      where: { inviteCode: inviteCode.toUpperCase() },
      include: {
        members: { where: { userId } },
      },
    });

    if (!workspace) {
      return NextResponse.json({ error: 'Invalid invite code' }, { status: 404 });
    }

    if (workspace.status !== 'active') {
      return NextResponse.json({ error: 'This workspace is no longer active' }, { status: 400 });
    }

    // Check if already a member
    if (workspace.ownerId === userId || workspace.members.length > 0) {
      return NextResponse.json({ error: 'You are already a member of this workspace' }, { status: 400 });
    }

    // Valid roles
    const validRoles = ['set_design', 'casting', 'score', 'viewer'];
    const role = validRoles.includes(preferredRole) ? preferredRole : 'viewer';

    // Default permissions based on role
    const rolePermissions: Record<string, string[]> = {
      set_design: ['edit_backgrounds', 'view_all'],
      casting: ['edit_characters', 'view_all'],
      score: ['edit_audio', 'view_all'],
      viewer: ['view_all'],
    };

    const member = await prisma.workspaceMember.create({
      data: {
        workspaceId: workspace.id,
        userId,
        role,
        permissions: rolePermissions[role] || ['view_all'],
      },
      include: {
        workspace: {
          include: {
            book: { select: { id: true, title: true } },
          },
        },
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({
      membership: member,
      message: `Successfully joined workspace as ${role}`,
    });
  } catch (err) {
    console.error('Error joining workspace:', err);
    return NextResponse.json({ error: 'Failed to join workspace' }, { status: 500 });
  }
}

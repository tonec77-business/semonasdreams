import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface SessionUser {
  id?: string;
  role?: string;
}

// DELETE - Revoke an invite
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const sessionUser = session?.user as SessionUser;
    if (!sessionUser?.id || sessionUser?.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const invite = await prisma.familyInvite.findUnique({ where: { id: params.id } });
    if (!invite) {
      return NextResponse.json({ error: 'Invite not found' }, { status: 404 });
    }

    if (invite.status === 'redeemed') {
      return NextResponse.json({ error: 'Cannot revoke a redeemed invite' }, { status: 400 });
    }

    await prisma.familyInvite.update({
      where: { id: params.id },
      data: { status: 'revoked' },
    });

    return NextResponse.json({ message: 'Invite revoked' });
  } catch (error) {
    console.error('Error revoking invite:', error);
    return NextResponse.json({ error: 'Failed to revoke invite' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// DELETE: Remove a saved avatar
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const avatar = await prisma.savedAvatar.findUnique({ where: { id: params.id } });
    if (!avatar || avatar.userId !== (session.user.id as string)) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    await prisma.savedAvatar.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting avatar:', error);
    return NextResponse.json({ error: 'Failed to delete avatar' }, { status: 500 });
  }
}

// PATCH: Increment usage count when avatar is applied
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const avatar = await prisma.savedAvatar.findUnique({ where: { id: params.id } });
    if (!avatar || avatar.userId !== (session.user.id as string)) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const updated = await prisma.savedAvatar.update({
      where: { id: params.id },
      data: { usageCount: { increment: 1 } },
    });
    return NextResponse.json({ avatar: updated });
  } catch (error) {
    console.error('Error updating avatar:', error);
    return NextResponse.json({ error: 'Failed to update avatar' }, { status: 500 });
  }
}

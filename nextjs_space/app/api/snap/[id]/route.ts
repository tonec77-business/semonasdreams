import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface SessionUser { id?: string; }

// GET - Get snap project details (with view counting + expiry)
export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as SessionUser)?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const snap = await prisma.snapProject.findUnique({
      where: { id: params.id },
    });

    if (!snap || snap.userId !== userId) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    // Check expiry
    if (snap.expiresAt && new Date() > new Date(snap.expiresAt)) {
      await prisma.snapProject.update({
        where: { id: snap.id },
        data: { status: 'expired' },
      });
      return NextResponse.json({ ...snap, status: 'expired', videoUrl: null });
    }

    // Check view count
    if (snap.viewCount >= snap.maxViews && snap.status === 'ready') {
      await prisma.snapProject.update({
        where: { id: snap.id },
        data: { status: 'expired' },
      });
      return NextResponse.json({ ...snap, status: 'expired', videoUrl: null });
    }

    // Increment view count if ready
    if (snap.status === 'ready' && snap.videoUrl) {
      await prisma.snapProject.update({
        where: { id: snap.id },
        data: { viewCount: { increment: 1 } },
      });
    }

    return NextResponse.json(snap);
  } catch (error) {
    console.error('Error fetching snap:', error);
    return NextResponse.json({ error: 'Failed to fetch snap' }, { status: 500 });
  }
}

export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { bookId } = await request.json();
    if (!bookId) return NextResponse.json({ error: 'Missing bookId' }, { status: 400 });

    // Remove from user's library
    await prisma.userLibrary.deleteMany({
      where: { userId, bookId },
    });

    return NextResponse.json({ success: true, message: 'Book removed from your library' });
  } catch (err: unknown) {
    console.error('Remove from library error:', err);
    return NextResponse.json({ error: 'Failed to remove book' }, { status: 500 });
  }
}

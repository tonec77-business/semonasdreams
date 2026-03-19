import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET - List user's add-on purchases, optionally filtered by bookId or projectId
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const { searchParams } = new URL(req.url);
    const bookId = searchParams.get('bookId');
    const projectId = searchParams.get('projectId');
    const addonType = searchParams.get('type');

    const where: any = { userId: user.id, status: 'active' };
    if (bookId) where.bookId = bookId;
    if (projectId) where.projectId = projectId;
    if (addonType) where.addonType = addonType;

    const purchases = await prisma.addOnPurchase.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ purchases });
  } catch (error: any) {
    console.error('Failed to fetch add-ons:', error);
    return NextResponse.json({ error: 'Failed to fetch add-ons' }, { status: 500 });
  }
}

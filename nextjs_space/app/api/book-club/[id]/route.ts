import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const book = await prisma.communityBook.findUnique({
      where: { id: params.id },
      include: {
        chapters: {
          orderBy: { chapterNumber: 'asc' },
        },
      },
    });

    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }

    // Check if user is authenticated and their plan
    const session = await getServerSession(authOptions);
    let canContribute = false;
    let userPlan = 'free';

    if (session?.user) {
      const userId = (session.user as { id?: string })?.id;
      if (userId) {
        const user = await prisma.user.findUnique({
          where: { id: userId },
          select: { subscriptionPlan: true },
        });
        userPlan = user?.subscriptionPlan || 'dreamer';
        // Any paid plan can contribute (not dreamer/free)
        canContribute = !['dreamer', 'free'].includes(userPlan.toLowerCase());
      }
    }

    return NextResponse.json({
      book,
      canContribute,
      userPlan,
      isActive: book.status === 'active',
    });
  } catch (error) {
    console.error('Fetch book error:', error);
    return NextResponse.json({ error: 'Failed to fetch book' }, { status: 500 });
  }
}

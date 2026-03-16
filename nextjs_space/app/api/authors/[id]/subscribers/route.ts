import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface SessionUser {
  id?: string;
  role?: string;
}

// GET - Get list of subscribers for an author (author can see their own)
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const sessionUser = session?.user as SessionUser;
    const userId = sessionUser?.id;
    const userRole = sessionUser?.role;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const authorId = params.id;

    // Only the author themselves or admin can see subscribers
    if (userId !== authorId && userRole !== 'admin') {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    const subscribers = await prisma.authorSubscription.findMany({
      where: {
        authorId: authorId,
      },
      include: {
        subscriber: {
          select: {
            id: true,
            name: true,
            email: true,
            profileImageUrl: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    const subscriberCount = subscribers.length;

    return NextResponse.json({
      subscriberCount,
      subscribers,
    });
  } catch (error) {
    console.error('Error fetching subscribers:', error);
    return NextResponse.json(
      { error: 'Failed to fetch subscribers' },
      { status: 500 }
    );
  }
}

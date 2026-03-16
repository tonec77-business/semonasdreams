import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface SessionUser {
  id?: string;
  role?: string;
}

// GET - Check if user is subscribed to this author
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as SessionUser)?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const authorId = params.id;

    const subscription = await prisma.authorSubscription.findUnique({
      where: {
        subscriberId_authorId: {
          subscriberId: userId,
          authorId: authorId,
        },
      },
    });

    return NextResponse.json({
      isSubscribed: !!subscription,
      subscription: subscription,
    });
  } catch (error) {
    console.error('Error checking subscription:', error);
    return NextResponse.json(
      { error: 'Failed to check subscription' },
      { status: 500 }
    );
  }
}

// POST - Subscribe to an author
export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as SessionUser)?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const authorId = params.id;
    const body = await request.json().catch(() => ({}));

    // Can't subscribe to yourself
    if (authorId === userId) {
      return NextResponse.json(
        { error: 'Cannot subscribe to yourself' },
        { status: 400 }
      );
    }

    // Check author exists
    const author = await prisma.user.findUnique({
      where: { id: authorId },
      select: { id: true, name: true, email: true },
    });

    if (!author) {
      return NextResponse.json(
        { error: 'Author not found' },
        { status: 404 }
      );
    }

    // Create subscription
    const subscription = await prisma.authorSubscription.create({
      data: {
        subscriberId: userId,
        authorId: authorId,
        notifyOnNewBook: body.notifyOnNewBook ?? true,
        notifyOnNewVideo: body.notifyOnNewVideo ?? true,
        notifyOnUpdate: body.notifyOnUpdate ?? false,
      },
      include: {
        author: {
          select: { id: true, name: true, email: true, profileImageUrl: true },
        },
      },
    });

    return NextResponse.json({
      message: 'Successfully subscribed',
      subscription,
    });
  } catch (error: unknown) {
    console.error('Error subscribing:', error);
    
    // Handle duplicate subscription
    if (error instanceof Error && error.message.includes('Unique constraint')) {
      return NextResponse.json(
        { error: 'Already subscribed to this author' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to subscribe' },
      { status: 500 }
    );
  }
}

// DELETE - Unsubscribe from an author
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as SessionUser)?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const authorId = params.id;

    await prisma.authorSubscription.delete({
      where: {
        subscriberId_authorId: {
          subscriberId: userId,
          authorId: authorId,
        },
      },
    });

    return NextResponse.json({ message: 'Successfully unsubscribed' });
  } catch (error) {
    console.error('Error unsubscribing:', error);
    return NextResponse.json(
      { error: 'Failed to unsubscribe' },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { getSecurityHeaders, checkRateLimit } from '@/lib/security';

export const dynamic = 'force-dynamic';

// GET - Get friend list
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: getSecurityHeaders() });
    }

    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401, headers: getSecurityHeaders() });
    }

    // Get all friendships (both initiated and received)
    const friendships = await prisma.friendship.findMany({
      where: {
        OR: [
          { userId, status: 'accepted' },
          { friendId: userId, status: 'accepted' },
        ],
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            profileImageUrl: true,
            subscriptionPlan: true,
          },
        },
        friend: {
          select: {
            id: true,
            name: true,
            profileImageUrl: true,
            subscriptionPlan: true,
          },
        },
      },
    });

    // Get pending friend requests received
    const pendingRequests = await prisma.friendship.findMany({
      where: { friendId: userId, status: 'pending' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            profileImageUrl: true,
          },
        },
      },
    });

    // Format friends list
    const friends = friendships.map(f => {
      const friendData = f.userId === userId ? f.friend : f.user;
      return {
        friendshipId: f.id,
        ...friendData,
        since: f.createdAt,
      };
    });

    return NextResponse.json({
      friends,
      pendingRequests: pendingRequests.map(p => ({
        friendshipId: p.id,
        ...p.user,
        requestedAt: p.createdAt,
      })),
    }, { headers: getSecurityHeaders() });
  } catch (error) {
    console.error('Friends fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch friends' }, { status: 500, headers: getSecurityHeaders() });
  }
}

// POST - Send friend request
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: getSecurityHeaders() });
    }

    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401, headers: getSecurityHeaders() });
    }

    // Rate limit
    const rateLimitResponse = checkRateLimit(userId, 'friend-request', { maxRequests: 20 });
    if (rateLimitResponse) return rateLimitResponse;

    const body = await req.json();
    const { friendId } = body;

    if (!friendId) {
      return NextResponse.json({ error: 'Friend ID required' }, { status: 400, headers: getSecurityHeaders() });
    }

    if (friendId === userId) {
      return NextResponse.json({ error: 'Cannot add yourself' }, { status: 400, headers: getSecurityHeaders() });
    }

    // Check if friend exists
    const friend = await prisma.user.findUnique({ where: { id: friendId } });
    if (!friend) {
      return NextResponse.json({ error: 'User not found' }, { status: 404, headers: getSecurityHeaders() });
    }

    // Check existing friendship
    const existing = await prisma.friendship.findFirst({
      where: {
        OR: [
          { userId, friendId },
          { userId: friendId, friendId: userId },
        ],
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: existing.status === 'accepted' ? 'Already friends' : 'Request already pending' },
        { status: 400, headers: getSecurityHeaders() }
      );
    }

    // Create friend request
    const friendship = await prisma.friendship.create({
      data: {
        userId,
        friendId,
        status: 'pending',
      },
    });

    return NextResponse.json({ success: true, friendshipId: friendship.id }, { headers: getSecurityHeaders() });
  } catch (error) {
    console.error('Friend request error:', error);
    return NextResponse.json({ error: 'Failed to send friend request' }, { status: 500, headers: getSecurityHeaders() });
  }
}

// PATCH - Accept/reject friend request
export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: getSecurityHeaders() });
    }

    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401, headers: getSecurityHeaders() });
    }

    const body = await req.json();
    const { friendshipId, action } = body; // action: 'accept' | 'reject'

    if (!friendshipId || !['accept', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400, headers: getSecurityHeaders() });
    }

    // Find the friendship request (where user is the receiver)
    const friendship = await prisma.friendship.findFirst({
      where: { id: friendshipId, friendId: userId, status: 'pending' },
    });

    if (!friendship) {
      return NextResponse.json({ error: 'Friend request not found' }, { status: 404, headers: getSecurityHeaders() });
    }

    if (action === 'reject') {
      await prisma.friendship.delete({ where: { id: friendshipId } });
      return NextResponse.json({ success: true, message: 'Request rejected' }, { headers: getSecurityHeaders() });
    }

    // Accept
    await prisma.friendship.update({
      where: { id: friendshipId },
      data: { status: 'accepted' },
    });

    return NextResponse.json({ success: true, message: 'Friend request accepted' }, { headers: getSecurityHeaders() });
  } catch (error) {
    console.error('Friend action error:', error);
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500, headers: getSecurityHeaders() });
  }
}

// DELETE - Remove friend
export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: getSecurityHeaders() });
    }

    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401, headers: getSecurityHeaders() });
    }

    const { searchParams } = new URL(req.url);
    const friendshipId = searchParams.get('friendshipId');

    if (!friendshipId) {
      return NextResponse.json({ error: 'Friendship ID required' }, { status: 400, headers: getSecurityHeaders() });
    }

    // Find friendship where user is either party
    const friendship = await prisma.friendship.findFirst({
      where: {
        id: friendshipId,
        OR: [{ userId }, { friendId: userId }],
      },
    });

    if (!friendship) {
      return NextResponse.json({ error: 'Friendship not found' }, { status: 404, headers: getSecurityHeaders() });
    }

    await prisma.friendship.delete({ where: { id: friendshipId } });

    return NextResponse.json({ success: true }, { headers: getSecurityHeaders() });
  } catch (error) {
    console.error('Remove friend error:', error);
    return NextResponse.json({ error: 'Failed to remove friend' }, { status: 500, headers: getSecurityHeaders() });
  }
}

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { getSecurityHeaders } from '@/lib/security';

export const dynamic = 'force-dynamic';

// GET - View another user's public profile
export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const currentUserId = (session?.user as { id?: string })?.id;

    const user = await prisma.user.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        name: true,
        bio: true,
        profileImageUrl: true,
        isPublicProfile: true,
        subscriptionPlan: true,
        createdAt: true,
        _count: {
          select: {
            books: true,
            projects: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404, headers: getSecurityHeaders() });
    }

    // Check if profile is public or if it's the user's own profile
    if (!user.isPublicProfile && currentUserId !== params.id) {
      return NextResponse.json({ error: 'This profile is private' }, { status: 403, headers: getSecurityHeaders() });
    }

    // Check friendship status if logged in
    let friendshipStatus: string | null = null;
    if (currentUserId && currentUserId !== params.id) {
      const friendship = await prisma.friendship.findFirst({
        where: {
          OR: [
            { userId: currentUserId, friendId: params.id },
            { userId: params.id, friendId: currentUserId },
          ],
        },
      });
      friendshipStatus = friendship?.status || null;
    }

    return NextResponse.json({
      ...user,
      isOwnProfile: currentUserId === params.id,
      friendshipStatus,
    }, { headers: getSecurityHeaders() });
  } catch (error) {
    console.error('Profile view error:', error);
    return NextResponse.json({ error: 'Failed to fetch profile' }, { status: 500, headers: getSecurityHeaders() });
  }
}

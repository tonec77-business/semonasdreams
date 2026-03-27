import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { getSecurityHeaders, sanitizeInput } from '@/lib/security';

export const dynamic = 'force-dynamic';

// GET - Get shared content received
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

    const sharedContent = await prisma.sharedContent.findMany({
      where: { receiverId: userId },
      orderBy: { createdAt: 'desc' },
      include: {
        sharer: {
          select: { id: true, name: true, profileImageUrl: true },
        },
      },
    });

    // Enrich with content details
    const enriched = await Promise.all(
      sharedContent.map(async (item) => {
        let contentDetails: any = null;
        
        if (item.contentType === 'book') {
          const book = await prisma.book.findUnique({
            where: { id: item.contentId },
            select: { id: true, title: true, author: true, coverImageUrl: true },
          });
          contentDetails = book;
        } else if (item.contentType === 'project') {
          const project = await prisma.project.findUnique({
            where: { id: item.contentId },
            select: { id: true, title: true, thumbnailUrl: true, status: true },
          });
          contentDetails = project;
        } else if (item.contentType === 'community_book') {
          const communityBook = await prisma.communityBook.findUnique({
            where: { id: item.contentId },
            select: { id: true, title: true, genre: true, coverImageUrl: true },
          });
          contentDetails = communityBook;
        }

        return {
          ...item,
          contentDetails,
        };
      })
    );

    return NextResponse.json({ sharedContent: enriched }, { headers: getSecurityHeaders() });
  } catch (error) {
    console.error('Shared content fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch shared content' }, { status: 500, headers: getSecurityHeaders() });
  }
}

// POST - Share content with a friend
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

    const body = await req.json();
    const { receiverId, contentType, contentId, message } = body;

    if (!receiverId || !contentType || !contentId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400, headers: getSecurityHeaders() });
    }

    if (!['book', 'project', 'community_book'].includes(contentType)) {
      return NextResponse.json({ error: 'Invalid content type' }, { status: 400, headers: getSecurityHeaders() });
    }

    // Check friendship
    const friendship = await prisma.friendship.findFirst({
      where: {
        status: 'accepted',
        OR: [
          { userId, friendId: receiverId },
          { userId: receiverId, friendId: userId },
        ],
      },
    });

    if (!friendship) {
      return NextResponse.json({ error: 'You can only share with friends' }, { status: 403, headers: getSecurityHeaders() });
    }

    const share = await prisma.sharedContent.create({
      data: {
        sharerId: userId,
        receiverId,
        contentType,
        contentId,
        message: message ? sanitizeInput(message).slice(0, 500) : null,
      },
    });

    return NextResponse.json({ success: true, shareId: share.id }, { headers: getSecurityHeaders() });
  } catch (error) {
    console.error('Share content error:', error);
    return NextResponse.json({ error: 'Failed to share content' }, { status: 500, headers: getSecurityHeaders() });
  }
}

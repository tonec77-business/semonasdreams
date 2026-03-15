import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { getSecurityHeaders, checkRateLimit, sanitizeInput } from '@/lib/security';

export const dynamic = 'force-dynamic';

// GET - Get conversations or messages with a specific friend
export async function GET(req: Request) {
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
    const friendId = searchParams.get('friendId');

    if (friendId) {
      // Get messages with a specific friend
      const messages = await prisma.message.findMany({
        where: {
          OR: [
            { senderId: userId, receiverId: friendId },
            { senderId: friendId, receiverId: userId },
          ],
        },
        orderBy: { createdAt: 'asc' },
        take: 100, // Last 100 messages
      });

      // Mark unread messages as read
      await prisma.message.updateMany({
        where: {
          senderId: friendId,
          receiverId: userId,
          isRead: false,
        },
        data: { isRead: true },
      });

      return NextResponse.json({ messages }, { headers: getSecurityHeaders() });
    }

    // Get all conversations (latest message with each friend)
    const sentMessages = await prisma.message.findMany({
      where: { senderId: userId },
      orderBy: { createdAt: 'desc' },
      include: {
        receiver: {
          select: { id: true, name: true, profileImageUrl: true },
        },
      },
    });

    const receivedMessages = await prisma.message.findMany({
      where: { receiverId: userId },
      orderBy: { createdAt: 'desc' },
      include: {
        sender: {
          select: { id: true, name: true, profileImageUrl: true },
        },
      },
    });

    // Build conversations map
    const conversationsMap = new Map<string, {
      friendId: string;
      friendName: string;
      friendImage: string | null;
      lastMessage: string;
      lastMessageAt: Date;
      unreadCount: number;
    }>();

    for (const msg of [...sentMessages, ...receivedMessages]) {
      const friendId = msg.senderId === userId ? msg.receiverId : msg.senderId;
      const friend = msg.senderId === userId ? (msg as any).receiver : (msg as any).sender;
      
      if (!conversationsMap.has(friendId) || msg.createdAt > conversationsMap.get(friendId)!.lastMessageAt) {
        const existing = conversationsMap.get(friendId);
        conversationsMap.set(friendId, {
          friendId,
          friendName: friend?.name || 'Unknown',
          friendImage: friend?.profileImageUrl || null,
          lastMessage: msg.content.slice(0, 50) + (msg.content.length > 50 ? '...' : ''),
          lastMessageAt: msg.createdAt,
          unreadCount: existing?.unreadCount || 0,
        });
      }

      // Count unread
      if (msg.receiverId === userId && !msg.isRead) {
        const conv = conversationsMap.get(friendId)!;
        conv.unreadCount++;
      }
    }

    const conversations = Array.from(conversationsMap.values())
      .sort((a, b) => b.lastMessageAt.getTime() - a.lastMessageAt.getTime());

    return NextResponse.json({ conversations }, { headers: getSecurityHeaders() });
  } catch (error) {
    console.error('Messages fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch messages' }, { status: 500, headers: getSecurityHeaders() });
  }
}

// POST - Send a message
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
    const rateLimitResponse = checkRateLimit(userId, 'messages', { maxRequests: 60 });
    if (rateLimitResponse) return rateLimitResponse;

    const body = await req.json();
    const { receiverId, content } = body;

    if (!receiverId || !content) {
      return NextResponse.json({ error: 'Receiver and content required' }, { status: 400, headers: getSecurityHeaders() });
    }

    // Check if they are friends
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
      return NextResponse.json({ error: 'You can only message friends' }, { status: 403, headers: getSecurityHeaders() });
    }

    const sanitizedContent = sanitizeInput(content).slice(0, 2000);
    if (!sanitizedContent) {
      return NextResponse.json({ error: 'Message cannot be empty' }, { status: 400, headers: getSecurityHeaders() });
    }

    const message = await prisma.message.create({
      data: {
        senderId: userId,
        receiverId,
        content: sanitizedContent,
      },
    });

    return NextResponse.json({ success: true, message }, { headers: getSecurityHeaders() });
  } catch (error) {
    console.error('Send message error:', error);
    return NextResponse.json({ error: 'Failed to send message' }, { status: 500, headers: getSecurityHeaders() });
  }
}

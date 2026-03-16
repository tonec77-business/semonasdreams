import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

// GET book settings
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = (session.user as { id?: string })?.id;
  const userRole = (session.user as { role?: string })?.role;

  try {
    const book = await prisma.book.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        title: true,
        userId: true,
        allowUserVideos: true,
        userVideoMessage: true,
        aestheticEngine: true,
        customLoraPrompt: true,
        masterVideoUrl: true,
        masterThumbnailUrl: true,
      },
    });

    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }

    // Check ownership or admin access
    const isOwner = book.userId === userId;
    const isAdmin = userRole === 'admin' || userRole === 'author';
    
    if (!isOwner && !isAdmin) {
      // For non-owners, only return public settings
      return NextResponse.json({
        settings: {
          allowUserVideos: book.allowUserVideos,
          userVideoMessage: book.userVideoMessage,
          aestheticEngine: book.aestheticEngine,
          hasMasterVideo: !!book.masterVideoUrl,
        },
      });
    }

    return NextResponse.json({
      settings: {
        ...book,
        isOwner,
      },
    });
  } catch (err) {
    console.error('Error fetching book settings:', err);
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 });
  }
}

// PATCH update book settings (authors/admins only)
export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = (session.user as { id?: string })?.id;
  const userRole = (session.user as { role?: string })?.role;

  try {
    const book = await prisma.book.findUnique({
      where: { id: params.id },
      select: { id: true, userId: true },
    });

    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }

    // Check ownership or admin access
    const isOwner = book.userId === userId;
    const isAdmin = userRole === 'admin' || userRole === 'author';
    
    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const {
      allowUserVideos,
      userVideoMessage,
      aestheticEngine,
      customLoraPrompt,
    } = body;

    const updateData: Record<string, unknown> = {};

    if (typeof allowUserVideos === 'boolean') {
      updateData.allowUserVideos = allowUserVideos;
    }
    if (userVideoMessage !== undefined) {
      updateData.userVideoMessage = userVideoMessage || null;
    }
    if (aestheticEngine !== undefined) {
      updateData.aestheticEngine = aestheticEngine || null;
    }
    if (customLoraPrompt !== undefined) {
      updateData.customLoraPrompt = customLoraPrompt || null;
    }

    const updated = await prisma.book.update({
      where: { id: params.id },
      data: updateData,
      select: {
        id: true,
        allowUserVideos: true,
        userVideoMessage: true,
        aestheticEngine: true,
        customLoraPrompt: true,
      },
    });

    return NextResponse.json({ settings: updated });
  } catch (err) {
    console.error('Error updating book settings:', err);
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 });
  }
}

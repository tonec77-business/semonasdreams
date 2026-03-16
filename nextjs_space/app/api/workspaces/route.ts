import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { randomBytes } from 'crypto';

// GET all workspaces for current user
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = (session.user as { id?: string })?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Get workspaces where user is owner or member
    const workspaces = await prisma.workspace.findMany({
      where: {
        OR: [
          { ownerId: userId },
          { members: { some: { userId } } },
        ],
      },
      include: {
        book: { select: { id: true, title: true, coverImageUrl: true } },
        owner: { select: { id: true, name: true, email: true, profileImageUrl: true } },
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, profileImageUrl: true } },
          },
        },
        _count: { select: { assets: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    // Add user's role in each workspace
    const workspacesWithRole = workspaces.map(w => {
      const membership = w.members.find(m => m.userId === userId);
      const isOwner = w.ownerId === userId;
      return {
        ...w,
        userRole: isOwner ? 'owner' : membership?.role || 'viewer',
        isOwner,
      };
    });

    return NextResponse.json({ workspaces: workspacesWithRole });
  } catch (err) {
    console.error('Error fetching workspaces:', err);
    return NextResponse.json({ error: 'Failed to fetch workspaces' }, { status: 500 });
  }
}

// POST create new workspace
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = (session.user as { id?: string })?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { name, description, bookId } = body;

    if (!name || !bookId) {
      return NextResponse.json({ error: 'Name and book ID are required' }, { status: 400 });
    }

    // Verify book exists and user owns it
    const book = await prisma.book.findUnique({
      where: { id: bookId },
      select: { id: true, userId: true, title: true },
    });

    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }

    if (book.userId !== userId) {
      return NextResponse.json({ error: 'You can only create workspaces for your own books' }, { status: 403 });
    }

    // Generate unique invite code
    const inviteCode = randomBytes(6).toString('hex').toUpperCase();

    const workspace = await prisma.workspace.create({
      data: {
        name,
        description: description || null,
        bookId,
        ownerId: userId,
        inviteCode,
      },
      include: {
        book: { select: { id: true, title: true, coverImageUrl: true } },
        owner: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({ workspace }, { status: 201 });
  } catch (err) {
    console.error('Error creating workspace:', err);
    return NextResponse.json({ error: 'Failed to create workspace' }, { status: 500 });
  }
}

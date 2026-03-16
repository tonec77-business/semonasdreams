export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

// GET /api/branches - Get user's branches or all branches for a plot point
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as { id?: string })?.id;

    const { searchParams } = new URL(request.url);
    const plotPointId = searchParams.get('plotPointId');
    const myBranches = searchParams.get('my') === 'true';

    const where: { plotPointId?: string; userId?: string } = {};
    if (plotPointId) where.plotPointId = plotPointId;
    if (myBranches && userId) where.userId = userId;

    const branches = await prisma.narrativeBranch.findMany({
      where,
      include: {
        plotPoint: {
          select: { id: true, title: true, bookId: true, chapterIndex: true },
        },
        user: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ branches });
  } catch (err) {
    console.error('Get branches error:', err);
    return NextResponse.json({ error: 'Failed to fetch branches' }, { status: 500 });
  }
}

// POST /api/branches - Create a new branch from a plot point
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { plotPointId, title, premise } = await request.json();

    if (!plotPointId || !title || !premise) {
      return NextResponse.json(
        { error: 'plotPointId, title, and premise are required' },
        { status: 400 }
      );
    }

    // Verify plot point exists
    const plotPoint = await prisma.plotPoint.findUnique({
      where: { id: plotPointId },
      include: { book: { select: { id: true, title: true } } },
    });

    if (!plotPoint) {
      return NextResponse.json({ error: 'Plot point not found' }, { status: 404 });
    }

    // Create the branch
    const branch = await prisma.narrativeBranch.create({
      data: {
        plotPointId,
        userId,
        title,
        premise,
        status: 'draft',
      },
    });

    return NextResponse.json({
      message: 'Branch created',
      branch,
    });
  } catch (err) {
    console.error('Create branch error:', err);
    return NextResponse.json({ error: 'Failed to create branch' }, { status: 500 });
  }
}

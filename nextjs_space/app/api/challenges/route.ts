export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

// GET - list challenges
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const now = new Date();
    const challenges = await prisma.authorChallenge.findMany({
      orderBy: { startsAt: 'desc' },
      include: {
        _count: { select: { submissions: true } },
      },
    });

    const enriched = challenges.map(c => ({
      ...c,
      submissionCount: c._count.submissions,
      isLive: c.isActive && new Date(c.startsAt) <= now && new Date(c.endsAt) > now,
      isUpcoming: new Date(c.startsAt) > now,
      isPast: new Date(c.endsAt) <= now,
    }));

    return NextResponse.json({ challenges: enriched });
  } catch (err) {
    console.error('Error fetching challenges:', err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

// POST - create challenge (admin only)
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = session.user as { id?: string; role?: string };
    if (user.role !== 'admin') return NextResponse.json({ error: 'Admin only' }, { status: 403 });

    const body = await request.json();
    const { title, description, bookGenre, difficulty, startsAt, endsAt, bannerImageUrl, prize } = body;

    if (!title || !description || !startsAt || !endsAt) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const challenge = await prisma.authorChallenge.create({
      data: {
        title,
        description,
        bookGenre: bookGenre || null,
        difficulty: difficulty || 'intermediate',
        startsAt: new Date(startsAt),
        endsAt: new Date(endsAt),
        bannerImageUrl: bannerImageUrl || null,
        prize: prize || null,
        isActive: true,
      },
    });

    return NextResponse.json({ challenge });
  } catch (err) {
    console.error('Error creating challenge:', err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

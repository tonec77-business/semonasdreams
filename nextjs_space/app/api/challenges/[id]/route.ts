export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;

    const challenge = await prisma.authorChallenge.findUnique({
      where: { id: params.id },
      include: {
        submissions: {
          orderBy: { likes: 'desc' },
          include: {
            user: { select: { id: true, name: true, profileImageUrl: true } },
            project: { select: { id: true, title: true, thumbnailUrl: true, scenes: { take: 1, select: { imageUrl: true } } } },
          },
        },
      },
    });
    if (!challenge) return NextResponse.json({ error: 'Challenge not found' }, { status: 404 });

    const now = new Date();
    const userSubmission = challenge.submissions.find(s => s.userId === userId) || null;

    return NextResponse.json({
      challenge: {
        ...challenge,
        submissionCount: challenge.submissions.length,
        isLive: challenge.isActive && new Date(challenge.startsAt) <= now && new Date(challenge.endsAt) > now,
        isUpcoming: new Date(challenge.startsAt) > now,
        isPast: new Date(challenge.endsAt) <= now,
        userSubmission,
      },
    });
  } catch (err) {
    console.error('Error fetching challenge:', err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

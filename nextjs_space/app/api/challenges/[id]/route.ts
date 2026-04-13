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
        winner: { select: { id: true, name: true, profileImageUrl: true } },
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

    // Check which submissions the current user has liked
    let likedSubmissionIds: string[] = [];
    if (userId) {
      const userLikes = await prisma.submissionLike.findMany({
        where: { userId, submissionId: { in: challenge.submissions.map(s => s.id) } },
        select: { submissionId: true },
      });
      likedSubmissionIds = userLikes.map(l => l.submissionId);
    }

    return NextResponse.json({
      challenge: {
        ...challenge,
        submissionCount: challenge.submissions.length,
        isLive: challenge.isActive && new Date(challenge.startsAt) <= now && new Date(challenge.endsAt) > now,
        isUpcoming: new Date(challenge.startsAt) > now,
        isPast: new Date(challenge.endsAt) <= now,
        userSubmission,
        likedSubmissionIds,
      },
    });
  } catch (err) {
    console.error('Error fetching challenge:', err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

// PATCH - admin edit challenge / pick winner
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = session.user as { id?: string; role?: string };
    if (user.role !== 'admin') return NextResponse.json({ error: 'Admin only' }, { status: 403 });

    const body = await request.json();
    const data: Record<string, unknown> = {};
    if (body.title !== undefined) data.title = body.title;
    if (body.description !== undefined) data.description = body.description;
    if (body.bookGenre !== undefined) data.bookGenre = body.bookGenre || null;
    if (body.difficulty !== undefined) data.difficulty = body.difficulty;
    if (body.startsAt !== undefined) data.startsAt = new Date(body.startsAt);
    if (body.endsAt !== undefined) data.endsAt = new Date(body.endsAt);
    if (body.isActive !== undefined) data.isActive = body.isActive;
    if (body.prize !== undefined) data.prize = body.prize;
    if (body.winnerId !== undefined) data.winnerId = body.winnerId || null;
    if (body.winnerNote !== undefined) data.winnerNote = body.winnerNote;

    const challenge = await prisma.authorChallenge.update({ where: { id: params.id }, data });
    return NextResponse.json({ challenge });
  } catch (err) {
    console.error('Error updating challenge:', err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

// DELETE - admin delete challenge
export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = session.user as { role?: string };
    if (user.role !== 'admin') return NextResponse.json({ error: 'Admin only' }, { status: 403 });

    await prisma.authorChallenge.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Error deleting challenge:', err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

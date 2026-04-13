export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

// POST - submit to a challenge
export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { projectId, comment } = body;

    // Verify challenge exists and is live
    const challenge = await prisma.authorChallenge.findUnique({ where: { id: params.id } });
    if (!challenge) return NextResponse.json({ error: 'Challenge not found' }, { status: 404 });

    const now = new Date();
    if (!challenge.isActive || new Date(challenge.startsAt) > now || new Date(challenge.endsAt) <= now) {
      return NextResponse.json({ error: 'Challenge is not currently active' }, { status: 400 });
    }

    // Verify project belongs to user if provided
    if (projectId) {
      const project = await prisma.project.findFirst({ where: { id: projectId, userId } });
      if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Check if already submitted
    const existing = await prisma.challengeSubmission.findUnique({
      where: { challengeId_userId: { challengeId: params.id, userId } },
    });
    if (existing) {
      return NextResponse.json({ error: 'You have already submitted to this challenge' }, { status: 400 });
    }

    const submission = await prisma.challengeSubmission.create({
      data: {
        challengeId: params.id,
        userId,
        projectId: projectId || null,
        comment: comment?.trim() || null,
      },
      include: {
        user: { select: { id: true, name: true, profileImageUrl: true } },
        project: { select: { id: true, title: true, thumbnailUrl: true, scenes: { take: 1, select: { imageUrl: true } } } },
      },
    });

    return NextResponse.json({ submission });
  } catch (err) {
    console.error('Error submitting to challenge:', err);
    return NextResponse.json({ error: 'Failed to submit' }, { status: 500 });
  }
}

// PATCH - like a submission (server-side deduplicated)
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { submissionId } = body;
    if (!submissionId) return NextResponse.json({ error: 'Missing submissionId' }, { status: 400 });

    // Check if already liked
    const existingLike = await prisma.submissionLike.findUnique({
      where: { submissionId_userId: { submissionId, userId } },
    });

    if (existingLike) {
      // Unlike: remove the like
      await prisma.submissionLike.delete({ where: { id: existingLike.id } });
      const submission = await prisma.challengeSubmission.update({
        where: { id: submissionId },
        data: { likes: { decrement: 1 } },
      });
      return NextResponse.json({ likes: submission.likes, liked: false });
    } else {
      // Like: add the like
      await prisma.submissionLike.create({ data: { submissionId, userId } });
      const submission = await prisma.challengeSubmission.update({
        where: { id: submissionId },
        data: { likes: { increment: 1 } },
      });
      return NextResponse.json({ likes: submission.likes, liked: true });
    }
  } catch (err) {
    console.error('Error liking submission:', err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

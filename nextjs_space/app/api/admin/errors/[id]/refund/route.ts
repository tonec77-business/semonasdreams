import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { addCredits } from '@/lib/usage-tracking';
import { deleteFile } from '@/lib/s3';

export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/errors/[id]/refund
 * Admin refunds credits for a failed project and deletes its video (anti-fraud).
 * Body: { type: 'project' | 'chapter', deleteVideo?: boolean }
 */
export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const role = (session.user as { role?: string })?.role;
    if (role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const { type = 'project', deleteVideo = true } = body;

    let userId: string;
    let refundAmount: number;
    let videoUrl: string | null = null;
    let videoPath: string | null = null;
    let itemTitle: string;

    if (type === 'chapter') {
      // Full Movie chapter refund
      const chapter = await prisma.fullMovieChapter.findUnique({
        where: { id: params.id },
        include: {
          fullMovie: {
            select: { userId: true, title: true },
          },
        },
      });
      if (!chapter) {
        return NextResponse.json({ error: 'Chapter not found' }, { status: 404 });
      }

      userId = chapter.fullMovie.userId;
      refundAmount = 50; // CREDIT_COSTS.video_generation
      videoUrl = chapter.videoUrl;
      itemTitle = `${chapter.fullMovie.title} - Ch.${chapter.chapterIndex}: ${chapter.chapterTitle}`;

      // Delete video reference from DB
      if (deleteVideo) {
        await prisma.fullMovieChapter.update({
          where: { id: params.id },
          data: { videoUrl: null, status: 'failed', errorMessage: 'Refunded by admin — video deleted' },
        });
      }
    } else {
      // Regular project refund
      const project = await prisma.project.findUnique({
        where: { id: params.id },
        select: {
          id: true,
          title: true,
          userId: true,
          videoUrl: true,
          videoPath: true,
          totalCost: true,
          status: true,
        },
      });
      if (!project) {
        return NextResponse.json({ error: 'Project not found' }, { status: 404 });
      }

      userId = project.userId;
      refundAmount = 50; // CREDIT_COSTS.video_generation
      videoUrl = project.videoUrl;
      videoPath = project.videoPath;
      itemTitle = project.title;

      // Delete video reference and mark as failed/refunded
      if (deleteVideo) {
        await prisma.project.update({
          where: { id: params.id },
          data: {
            videoUrl: null,
            videoPath: null,
            thumbnailUrl: null,
            status: 'failed',
            errorMessage: 'Refunded by admin — video deleted',
          },
        });
      }
    }

    // Delete actual video file from S3 if it's an S3 path
    const deletedFiles: string[] = [];
    if (deleteVideo) {
      // Try to delete S3 files
      if (videoPath) {
        try {
          await deleteFile(videoPath);
          deletedFiles.push(videoPath);
        } catch (e) {
          console.warn(`Failed to delete S3 file ${videoPath}:`, e);
        }
      }
      // Some videos are external URLs (ffmpeg API, etc), not S3
      // We can't delete those but we've already nulled the reference in DB
    }

    // Issue credit refund
    const { newBalance } = await addCredits(
      userId,
      refundAmount,
      'refund',
      `Admin refund for ${type}: ${itemTitle}`,
      { referenceType: type, referenceId: params.id }
    );

    console.log(`[AdminRefund] Refunded ${refundAmount} credits to user ${userId} for ${type} ${params.id}. Video deleted: ${deleteVideo}. Files deleted: ${deletedFiles.join(', ') || 'none'}`);

    return NextResponse.json({
      success: true,
      refundAmount,
      newBalance,
      deletedFiles,
      videoDeleted: deleteVideo,
    });
  } catch (error) {
    console.error('Admin refund error:', error);
    return NextResponse.json({ error: 'Failed to process refund' }, { status: 500 });
  }
}

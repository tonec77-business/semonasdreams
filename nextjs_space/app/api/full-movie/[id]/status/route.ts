export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

// GET: Poll movie generation status
export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;

    const movie = await prisma.fullMovie.findFirst({
      where: { id: params.id, userId },
      include: {
        chapterProjects: {
          orderBy: { orderIndex: 'asc' },
          include: {
            project: {
              select: { id: true, status: true, videoUrl: true, thumbnailUrl: true, errorMessage: true },
            },
          },
        },
      },
    });

    if (!movie) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // Calculate progress from individual chapter projects
    const total = movie.chapterProjects.length;
    const completed = movie.chapterProjects.filter(
      (cp) => cp.project?.status === 'completed' || cp.project?.videoUrl
    ).length;
    const failed = movie.chapterProjects.filter(
      (cp) => cp.project?.status === 'failed'
    ).length;
    const generating = movie.chapterProjects.filter(
      (cp) => cp.project?.status === 'generating' || cp.project?.status === 'assembling'
    ).length;

    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

    // Update movie progress
    let newStatus = movie.status;
    let currentStep = movie.currentStep;

    if (completed === total && total > 0) {
      newStatus = 'assembling';
      currentStep = 'All chapters complete. Ready for final assembly.';
    } else if (failed > 0 && completed + failed === total) {
      newStatus = 'failed';
      currentStep = `${failed} chapter(s) failed to generate.`;
    } else if (generating > 0) {
      newStatus = 'generating';
      currentStep = `Generating chapter ${completed + 1} of ${total}...`;
    }

    if (newStatus !== movie.status || progress !== movie.progress) {
      await prisma.fullMovie.update({
        where: { id: params.id },
        data: {
          status: newStatus,
          progress,
          completedChapters: completed,
          currentStep,
        },
      }).catch(() => {});
    }

    return NextResponse.json({
      status: newStatus,
      progress,
      completedChapters: completed,
      totalChapters: total,
      currentStep,
      videoUrl: movie.videoUrl,
      chapters: movie.chapterProjects.map((cp) => ({
        id: cp.id,
        chapterIndex: cp.chapterIndex,
        chapterTitle: cp.chapterTitle,
        projectId: cp.projectId,
        status: cp.project?.status || cp.status,
        videoUrl: cp.project?.videoUrl || cp.videoUrl,
        thumbnailUrl: cp.project?.thumbnailUrl,
        error: cp.project?.errorMessage,
      })),
    });
  } catch (err) {
    console.error('Error fetching movie status:', err);
    return NextResponse.json({ error: 'Failed to fetch status' }, { status: 500 });
  }
}

// POST: Update movie status after final assembly
export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;

    const body = await request.json();
    const { videoUrl, status, errorMessage } = body;

    await prisma.fullMovie.update({
      where: { id: params.id },
      data: {
        ...(videoUrl && { videoUrl }),
        ...(status && { status }),
        ...(errorMessage && { errorMessage }),
        ...(status === 'completed' && { progress: 100, currentStep: 'Movie complete!' }),
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Error updating movie status:', err);
    return NextResponse.json({ error: 'Failed to update' }, { status: 500 });
  }
}

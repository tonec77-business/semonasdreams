export const dynamic = 'force-dynamic';
export const maxDuration = 300;

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { getUserAccess } from '@/lib/access';
import { FULL_MOVIE_CONFIG } from '@/lib/usage-limits';
import { deductCredits } from '@/lib/usage-tracking';

/**
 * POST /api/full-movie/[id]/generate
 * 
 * Starts the full movie generation pipeline:
 * 1. Deducts the assembly fee in credits
 * 2. Creates individual Project records for each selected chapter
 * 3. Returns the movie with project IDs so the frontend can trigger
 *    generation for each chapter sequentially.
 * 
 * Each chapter's video generation uses the existing /api/projects/[id]/generate
 * endpoint (which deducts its own per-video credits and counts against quota).
 * The frontend orchestrates: create projects → generate each → assemble final.
 */
export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const access = await getUserAccess(userId);
    if (!access.isStudioTier && !access.hasFullAccess) {
      return NextResponse.json({ error: 'Studio tier required' }, { status: 403 });
    }

    const movie = await prisma.fullMovie.findFirst({
      where: { id: params.id, userId },
      include: {
        book: true,
        chapterProjects: { orderBy: { orderIndex: 'asc' } },
      },
    });
    if (!movie) return NextResponse.json({ error: 'Movie not found' }, { status: 404 });

    // Deduct assembly fee (credits) — only if not admin/VIP with full access
    if (!access.hasFullAccess) {
      try {
        await deductCredits(
          userId,
          FULL_MOVIE_CONFIG.assemblyFeeCreditCost,
          'full_movie_assembly',
          movie.id,
          `Full Movie assembly fee — "${movie.title}" (${movie.totalChapters} chapters)`
        );
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        if (msg.includes('Insufficient credits')) {
          return NextResponse.json({
            error: `Insufficient credits. Full Movie assembly requires ${FULL_MOVIE_CONFIG.assemblyFeeCreditCost} credits.`,
          }, { status: 403 });
        }
        throw err;
      }
    }

    // Parse book chapters
    let chapters: { title: string; text?: string; content?: string }[] = [];
    try { chapters = JSON.parse(movie.book.chapterData || '[]'); } catch { chapters = []; }

    // Update movie status
    await prisma.fullMovie.update({
      where: { id: params.id },
      data: { status: 'generating', progress: 0, currentStep: 'Creating chapter projects...' },
    });

    // Create Project records for each chapter that doesn't already have one
    for (const mc of movie.chapterProjects) {
      if (mc.projectId) continue;

      const chIdx = mc.chapterIndex;
      const chapterText = chapters[chIdx]?.text || chapters[chIdx]?.content || '';
      const chapterTitle = chapters[chIdx]?.title || `Chapter ${chIdx + 1}`;

      // Create a Project for this chapter (scene count enforced to Full Movie max)
      const project = await prisma.project.create({
        data: {
          title: `${movie.title} — ${chapterTitle}`,
          bookId: movie.bookId,
          userId,
          chapterIndex: chIdx,
          chapterTitle,
          chapterText,
          voiceStyle: movie.voiceStyle,
          pacing: movie.pacing,
          sceneCount: Math.min(movie.sceneCount, FULL_MOVIE_CONFIG.maxScenesPerChapter),
          aestheticEngine: movie.aestheticEngine,
          status: 'draft',
        },
      });

      // Link project to movie chapter
      await prisma.fullMovieChapter.update({
        where: { id: mc.id },
        data: { projectId: project.id },
      });
    }

    // Return the movie with project IDs
    const result = await prisma.fullMovie.findFirst({
      where: { id: params.id },
      include: {
        chapterProjects: {
          orderBy: { orderIndex: 'asc' },
          select: { id: true, chapterIndex: true, chapterTitle: true, projectId: true, status: true, orderIndex: true },
        },
      },
    });

    return NextResponse.json({ movie: result });
  } catch (err) {
    console.error('Error generating full movie:', err);
    return NextResponse.json({ error: 'Failed to start generation' }, { status: 500 });
  }
}

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { getUserAccess } from '@/lib/access';

/**
 * POST /api/full-movie/[id]/generate
 * 
 * Starts the full movie generation pipeline:
 * 1. Creates individual Project records for each selected chapter
 * 2. Returns the movie with project IDs so the frontend can trigger
 *    generation for each chapter sequentially or in parallel.
 * 
 * The actual video generation for each chapter uses the existing
 * /api/projects/[id]/generate endpoint, so we don't duplicate that logic.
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

    // Parse book chapters
    let chapters: { title: string; text: string }[] = [];
    try { chapters = JSON.parse(movie.book.chapterData || '[]'); } catch { chapters = []; }

    const chapterIndices: number[] = JSON.parse(movie.chapterIndices || '[]');

    // Update movie status
    await prisma.fullMovie.update({
      where: { id: params.id },
      data: { status: 'generating', progress: 0, currentStep: 'Creating chapter projects...' },
    });

    // Create Project records for each chapter that doesn't already have one
    const updatedChapters = [];
    for (const mc of movie.chapterProjects) {
      if (mc.projectId) {
        updatedChapters.push(mc);
        continue;
      }

      const chIdx = mc.chapterIndex;
      const chapterText = chapters[chIdx]?.text || '';
      const chapterTitle = chapters[chIdx]?.title || `Chapter ${chIdx + 1}`;

      // Create a Project for this chapter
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
          sceneCount: movie.sceneCount,
          aestheticEngine: movie.aestheticEngine,
          status: 'draft',
        },
      });

      // Link project to movie chapter
      await prisma.fullMovieChapter.update({
        where: { id: mc.id },
        data: { projectId: project.id },
      });

      updatedChapters.push({ ...mc, projectId: project.id });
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

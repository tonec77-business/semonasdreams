import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/errors
 * Returns failed projects, failed full-movie chapters, and recent error patterns.
 */
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const role = (session.user as { role?: string })?.role;
    if (role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const url = new URL(req.url);
    const days = parseInt(url.searchParams.get('days') || '7', 10);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Failed projects
    const failedProjects = await prisma.project.findMany({
      where: {
        status: 'failed',
        updatedAt: { gte: since },
      },
      orderBy: { updatedAt: 'desc' },
      take: 100,
      select: {
        id: true,
        title: true,
        status: true,
        errorMessage: true,
        videoUrl: true,
        videoQuality: true,
        createdAt: true,
        updatedAt: true,
        totalCost: true,
        user: { select: { id: true, name: true, email: true, subscriptionPlan: true } },
        book: { select: { id: true, title: true } },
      },
    });

    // Failed Full Movie chapters
    const failedChapters = await prisma.fullMovieChapter.findMany({
      where: {
        status: 'failed',
        createdAt: { gte: since },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        chapterIndex: true,
        chapterTitle: true,
        status: true,
        errorMessage: true,
        videoUrl: true,
        createdAt: true,
        fullMovie: {
          select: {
            id: true,
            title: true,
            status: true,
            user: { select: { id: true, name: true, email: true, subscriptionPlan: true } },
            book: { select: { id: true, title: true } },
          },
        },
      },
    });

    // Summary stats
    const [totalProjects, totalFailed, totalCompleted, totalGenerating] = await Promise.all([
      prisma.project.count({ where: { createdAt: { gte: since } } }),
      prisma.project.count({ where: { status: 'failed', updatedAt: { gte: since } } }),
      prisma.project.count({ where: { status: 'completed', updatedAt: { gte: since } } }),
      prisma.project.count({ where: { status: { in: ['generating', 'analyzing'] }, updatedAt: { gte: since } } }),
    ]);

    // Error pattern grouping
    const errorPatterns: Record<string, number> = {};
    for (const p of failedProjects) {
      const msg = p.errorMessage || 'Unknown error';
      // Truncate for grouping
      const key = msg.slice(0, 80);
      errorPatterns[key] = (errorPatterns[key] || 0) + 1;
    }
    for (const c of failedChapters) {
      const msg = c.errorMessage || 'Unknown error';
      const key = msg.slice(0, 80);
      errorPatterns[key] = (errorPatterns[key] || 0) + 1;
    }

    const topErrors = Object.entries(errorPatterns)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([message, count]) => ({ message, count }));

    // Recent refunds issued
    const recentRefunds = await prisma.creditTransaction.findMany({
      where: {
        type: 'refund',
        createdAt: { gte: since },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        id: true,
        amount: true,
        description: true,
        createdAt: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({
      stats: {
        totalProjects,
        totalFailed,
        totalCompleted,
        totalGenerating,
        failureRate: totalProjects > 0 ? ((totalFailed / totalProjects) * 100).toFixed(1) : '0',
      },
      failedProjects,
      failedChapters,
      topErrors,
      recentRefunds,
    });
  } catch (error) {
    console.error('Admin errors dashboard error:', error);
    return NextResponse.json({ error: 'Failed to load error dashboard' }, { status: 500 });
  }
}

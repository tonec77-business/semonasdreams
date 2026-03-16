export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { getProjectCostBreakdown } from '@/lib/usage-tracking';

// GET /api/usage/project/[id] - Get cost breakdown for a specific project
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const projectId = params.id;

    // Verify project ownership
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
      select: { id: true, title: true, totalCost: true, videoQuality: true, status: true },
    });

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const breakdown = await getProjectCostBreakdown(projectId);

    return NextResponse.json({
      project: {
        id: project.id,
        title: project.title,
        status: project.status,
        videoQuality: project.videoQuality,
      },
      costs: breakdown,
    });
  } catch (err) {
    console.error('Project cost fetch error:', err);
    return NextResponse.json({ error: 'Failed to fetch project costs' }, { status: 500 });
  }
}

export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    const project = await prisma.project.findFirst({ where: { id: params?.id, userId } });
    if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // Only reset if currently in a generating state
    const generatingStatuses = ['generating', 'analyzing', 'generating_images', 'generating_audio', 'assembling'];
    if (generatingStatuses.includes(project.status)) {
      // If we have scenes with images, mark as images_ready so user can retry from audio
      const scenesWithImages = await prisma.scene.count({ where: { projectId: params.id, imageUrl: { not: null } } });
      const newStatus = scenesWithImages > 0 ? 'draft' : 'draft';
      await prisma.project.update({
        where: { id: params.id },
        data: { status: newStatus, errorMessage: 'Generation cancelled by user' },
      });
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error('Cancel error:', err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

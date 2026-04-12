export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export async function PATCH(request: Request, { params }: { params: { id: string; sceneId: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    
    // Verify project belongs to user
    const project = await prisma.project.findFirst({ where: { id: params.id, userId } });
    if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    
    const scene = await prisma.scene.findFirst({ where: { id: params.sceneId, projectId: params.id } });
    if (!scene) return NextResponse.json({ error: 'Scene not found' }, { status: 404 });
    
    const body = await request.json();
    const updateData: Record<string, unknown> = {};
    if (typeof body.narrationText === 'string') updateData.narrationText = body.narrationText;
    if (typeof body.description === 'string') updateData.description = body.description;
    if (typeof body.title === 'string') updateData.title = body.title;
    if (typeof body.duration === 'number' && body.duration >= 1 && body.duration <= 30) updateData.duration = body.duration;
    if (typeof body.effect === 'string') {
      const validEffects = ['fade', 'dissolve', 'zoom-in', 'zoom-out', 'slide-left', 'slide-right', 'ken-burns', 'none'];
      if (validEffects.includes(body.effect)) updateData.effect = body.effect;
    }
    
    const updated = await prisma.scene.update({ where: { id: params.sceneId }, data: updateData });
    return NextResponse.json({ scene: updated });
  } catch (err: unknown) {
    console.error(err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

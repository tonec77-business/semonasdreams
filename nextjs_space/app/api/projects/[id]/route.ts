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
    const project = await prisma.project.findFirst({
      where: { id: params?.id, userId },
      include: {
        book: { select: { title: true, author: true, aestheticEngine: true } },
        scenes: { orderBy: { orderIndex: 'asc' } },
        voiceConfig: true,
      },
    });
    if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ project });
  } catch (err: unknown) {
    console.error(err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    const project = await prisma.project.findFirst({ where: { id: params?.id, userId } });
    if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    // Allow edits on draft, failed, and completed projects (completed = re-generation customization).
    // Only block while the pipeline is actively running.
    const inProgressStatuses = new Set(['analyzing', 'generating', 'generating_images', 'generating_audio', 'generating_video', 'assembling']);
    if (inProgressStatuses.has(project.status)) {
      return NextResponse.json({ error: 'Cannot modify a project while it is generating. Please wait for it to finish.' }, { status: 400 });
    }
    const body = await request.json();
    const allowedFields: Record<string, boolean> = { voiceStyle: true, voiceMode: true, sceneCount: true, pacing: true, aestheticEngine: true, videoQuality: true };
    const updateData: Record<string, unknown> = {};
    for (const key of Object.keys(body)) {
      if (allowedFields[key]) updateData[key] = body[key];
    }
    if (updateData.sceneCount) {
      // Honor the full UI range (3–20 scenes). Actual tier gating is enforced in the UI + generation logic.
      updateData.sceneCount = Math.max(3, Math.min(20, Number(updateData.sceneCount) || 6));
    }
    const updated = await prisma.project.update({ where: { id: params.id }, data: updateData });
    return NextResponse.json({ project: updated });
  } catch (err: unknown) {
    console.error(err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    const project = await prisma.project.findFirst({ where: { id: params?.id, userId } });
    if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    await prisma.project.delete({ where: { id: params?.id } });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error(err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

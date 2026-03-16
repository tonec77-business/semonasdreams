import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { getVoiceById } from '@/lib/voices';

export const dynamic = 'force-dynamic';

// GET - Get voice config for a project
export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const project = await prisma.project.findFirst({
      where: { id: params.id, userId },
      include: { voiceConfig: true },
    });

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    return NextResponse.json({ voiceConfig: project.voiceConfig });
  } catch (error) {
    console.error('Failed to fetch voice config:', error);
    return NextResponse.json({ error: 'Failed to fetch voice config' }, { status: 500 });
  }
}

// POST - Set or update voice config for a project
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const project = await prisma.project.findFirst({
      where: { id: params.id, userId },
    });

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const body = await req.json();
    const { voiceName, language, style, pitch, rate } = body;

    if (!voiceName) {
      return NextResponse.json({ error: 'voiceName is required' }, { status: 400 });
    }

    // Validate voice exists
    const voice = getVoiceById(voiceName);
    if (!voice) {
      return NextResponse.json({ error: 'Invalid voice ID' }, { status: 400 });
    }

    // Upsert voice config
    const voiceConfig = await prisma.voiceConfig.upsert({
      where: { projectId: params.id },
      update: {
        voiceName,
        language: language || voice.language,
        style,
        pitch,
        rate,
      },
      create: {
        projectId: params.id,
        voiceName,
        language: language || voice.language,
        style,
        pitch,
        rate,
      },
    });

    return NextResponse.json({ voiceConfig, voice });
  } catch (error) {
    console.error('Failed to set voice config:', error);
    return NextResponse.json({ error: 'Failed to set voice config' }, { status: 500 });
  }
}

// DELETE - Remove voice config (use default)
export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const project = await prisma.project.findFirst({
      where: { id: params.id, userId },
    });

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    await prisma.voiceConfig.deleteMany({
      where: { projectId: params.id },
    });

    return NextResponse.json({ success: true, message: 'Voice config removed. Project will use default voice.' });
  } catch (error) {
    console.error('Failed to delete voice config:', error);
    return NextResponse.json({ error: 'Failed to delete voice config' }, { status: 500 });
  }
}

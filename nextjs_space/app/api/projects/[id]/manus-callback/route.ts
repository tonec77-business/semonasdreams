/**
 * Manus AI Callback Endpoint
 *
 * Called by Manus AI when premium asset generation is complete.
 * Receives scene image/video URLs and triggers FFmpeg assembly.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma, withPrismaRetry } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface ManusResult {
  sceneId: string;
  imageUrl?: string;
  videoUrl?: string;
  audioUrl?: string;
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const body = await req.json();
    const { status, results, error } = body as {
      status: 'completed' | 'failed';
      results?: ManusResult[];
      error?: string;
    };

    console.log(`[ManusCallback] Project ${params.id}: status=${status}, results=${results?.length || 0}`);

    // Verify project exists and is awaiting Manus
    const project = await prisma.project.findUnique({
      where: { id: params.id },
      select: { id: true, status: true, userId: true },
    });
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }
    if (project.status !== 'awaiting_manus') {
      console.warn(`[ManusCallback] Project ${params.id} status is ${project.status}, not awaiting_manus`);
    }

    if (status !== 'completed' || !results?.length) {
      // Mark project as failed
      await withPrismaRetry(() =>
        prisma.project.update({
          where: { id: params.id },
          data: {
            status: 'error',
            errorMessage: `Manus AI generation failed: ${error || 'No results returned'}`,
          },
        }),
      );
      return NextResponse.json({ error: 'Generation failed' }, { status: 500 });
    }

    // Save the Manus-generated asset URLs to the database
    for (const result of results) {
      const updateData: Record<string, string> = {};
      if (result.imageUrl) updateData.imageUrl = result.imageUrl;
      if (result.videoUrl) updateData.videoUrl = result.videoUrl;
      if (result.audioUrl) updateData.audioUrl = result.audioUrl;

      if (Object.keys(updateData).length > 0) {
        await withPrismaRetry(() =>
          prisma.scene.update({
            where: { id: result.sceneId },
            data: updateData,
          }),
        );
      }
    }

    // Trigger the existing FFmpeg assembly step
    const assembleUrl = `${process.env.NEXTAUTH_URL}/api/projects/${params.id}/assemble-video`;
    console.log(`[ManusCallback] Triggering assembly at ${assembleUrl}`);

    // Fire-and-forget assembly trigger — don't block the callback response
    fetch(assembleUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ triggeredBy: 'manus_callback' }),
    }).catch((err) => {
      console.error(`[ManusCallback] Failed to trigger assembly for ${params.id}:`, err);
    });

    return NextResponse.json({ success: true, scenesUpdated: results.length });
  } catch (err) {
    console.error('[ManusCallback] Error:', err);
    return NextResponse.json(
      { error: 'Internal callback error' },
      { status: 500 },
    );
  }
}

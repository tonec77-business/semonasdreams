export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { generatePresignedUploadUrl, getFileUrl } from '@/lib/s3';
import { getAestheticEngine } from '@/lib/aesthetic-engines';
import { checkPaidAccess, CREDIT_COSTS } from '@/lib/usage-limits';
import { deductCredits } from '@/lib/usage-tracking';

const LLM_API_URL = 'https://routellm.abacus.ai/v1/chat/completions';

// GET - list remixes for a scene
export async function GET(request: Request, { params }: { params: { id: string; sceneId: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const remixes = await prisma.sceneRemix.findMany({
      where: { sceneId: params.sceneId, projectId: params.id },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, name: true, profileImageUrl: true } } },
    });

    // Also return original scene for comparison
    const scene = await prisma.scene.findFirst({
      where: { id: params.sceneId, projectId: params.id },
      select: { id: true, title: true, description: true, imageUrl: true },
    });

    return NextResponse.json({ remixes, originalScene: scene });
  } catch (err) {
    console.error('Error fetching remixes:', err);
    return NextResponse.json({ error: 'Failed to fetch remixes' }, { status: 500 });
  }
}

// POST - create a new remix
export async function POST(request: Request, { params }: { params: { id: string; sceneId: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Require paid subscription for remixes
    const accessCheck = await checkPaidAccess(userId);
    if (!accessCheck.allowed) {
      return NextResponse.json({ error: accessCheck.reason, limitReached: true }, { status: 403 });
    }

    // Deduct credits
    try {
      await deductCredits(userId, CREDIT_COSTS.scene_remix, 'scene_remix', params.sceneId, 'Scene remix');
    } catch { /* best-effort */ }

    const body = await request.json();
    const { remixPrompt } = body;
    if (!remixPrompt || typeof remixPrompt !== 'string' || remixPrompt.trim().length < 3) {
      return NextResponse.json({ error: 'Please describe what to change (at least 3 characters)' }, { status: 400 });
    }

    // Verify project ownership
    const project = await prisma.project.findFirst({
      where: { id: params.id, userId },
      include: { book: { include: { characters: true } } },
    });
    if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 });

    const scene = await prisma.scene.findFirst({ where: { id: params.sceneId, projectId: params.id } });
    if (!scene) return NextResponse.json({ error: 'Scene not found' }, { status: 404 });

    // Create remix record first (generating)
    const remix = await prisma.sceneRemix.create({
      data: {
        sceneId: params.sceneId,
        projectId: params.id,
        userId,
        remixPrompt: remixPrompt.trim(),
        status: 'generating',
      },
    });

    // Build remix prompt
    const aestheticId = project.aestheticEngine || project.book?.aestheticEngine;
    const aesthetic = aestheticId ? getAestheticEngine(aestheticId) : null;
    const lockedChars = project.book?.characters?.filter((c: { isLocked: boolean; visualPrompt: string | null }) => c.isLocked && c.visualPrompt) || [];

    let imagePrompt = `Cinematic scene remix: Based on the original scene "${scene.title}" - ${scene.description}. REMIX INSTRUCTION: ${remixPrompt.trim()}. Create a dramatic, high-quality cinematic illustration incorporating the requested changes while preserving the core scene mood.`;
    if (aesthetic?.stylePrompt) {
      imagePrompt += ` VISUAL STYLE: ${aesthetic.stylePrompt}.`;
      if (aesthetic.negativePrompt) imagePrompt += ` AVOID: ${aesthetic.negativePrompt}.`;
    } else {
      imagePrompt += ` Style: dramatic lighting, rich colors, film-like composition.`;
    }
    if (lockedChars.length > 0) {
      imagePrompt += `\n\nCHARACTER CONSISTENCY: ${lockedChars.map((c: { visualPrompt: string | null }) => `- ${c.visualPrompt}`).join('\n')}`;
    }

    try {
      const imgRes = await fetch(LLM_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
        body: JSON.stringify({
          model: 'gpt-5.1',
          modalities: ['image'],
          messages: [{ role: 'user', content: imagePrompt }],
          image_config: { size: '1792x1024', quality: 'hd' },
        }),
      });

      if (!imgRes.ok) {
        await prisma.sceneRemix.update({ where: { id: remix.id }, data: { status: 'failed' } });
        return NextResponse.json({ error: 'Image generation failed' }, { status: 500 });
      }

      const imgData = await imgRes.json();
      let imageUrl = imgData?.choices?.[0]?.message?.image_urls?.[0] ?? null;
      if (!imageUrl) imageUrl = imgData?.choices?.[0]?.message?.images?.[0]?.image_url?.url ?? null;

      if (!imageUrl) {
        await prisma.sceneRemix.update({ where: { id: remix.id }, data: { status: 'failed' } });
        return NextResponse.json({ error: 'No image generated' }, { status: 500 });
      }

      // Upload to S3 if base64
      let imagePath: string | null = null;
      if (imageUrl.startsWith('data:')) {
        const base64Data = imageUrl.split(',')[1] ?? '';
        const buffer = Buffer.from(base64Data, 'base64');
        const { uploadUrl, cloud_storage_path } = await generatePresignedUploadUrl(
          `remix_${remix.id}.png`, 'image/png', true
        );
        await fetch(uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': 'image/png', 'Content-Disposition': 'attachment' },
          body: buffer,
        });
        imagePath = cloud_storage_path;
        imageUrl = await getFileUrl(cloud_storage_path, true);
      }

      // Update remix with completed image
      const updated = await prisma.sceneRemix.update({
        where: { id: remix.id },
        data: { imageUrl, imagePath, status: 'completed' },
        include: { user: { select: { id: true, name: true, profileImageUrl: true } } },
      });

      return NextResponse.json({ remix: updated });
    } catch (genErr) {
      console.error('Remix generation error:', genErr);
      await prisma.sceneRemix.update({ where: { id: remix.id }, data: { status: 'failed' } });
      return NextResponse.json({ error: 'Generation failed' }, { status: 500 });
    }
  } catch (err) {
    console.error('Remix error:', err);
    return NextResponse.json({ error: 'Failed to create remix' }, { status: 500 });
  }
}

// DELETE - remove a remix
export async function DELETE(request: Request, { params }: { params: { id: string; sceneId: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const remixId = searchParams.get('remixId');
    if (!remixId) return NextResponse.json({ error: 'remixId required' }, { status: 400 });

    const remix = await prisma.sceneRemix.findFirst({ where: { id: remixId, userId, projectId: params.id } });
    if (!remix) return NextResponse.json({ error: 'Remix not found' }, { status: 404 });

    await prisma.sceneRemix.delete({ where: { id: remixId } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Delete remix error:', err);
    return NextResponse.json({ error: 'Failed to delete remix' }, { status: 500 });
  }
}

// PATCH - apply a remix as the main scene image
export async function PATCH(request: Request, { params }: { params: { id: string; sceneId: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { remixId } = body;
    if (!remixId) return NextResponse.json({ error: 'remixId required' }, { status: 400 });

    // Verify ownership
    const project = await prisma.project.findFirst({ where: { id: params.id, userId } });
    if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 });

    const remix = await prisma.sceneRemix.findFirst({ where: { id: remixId, sceneId: params.sceneId, status: 'completed' } });
    if (!remix || !remix.imageUrl) return NextResponse.json({ error: 'Remix not found or not ready' }, { status: 404 });

    // Swap: update the scene's main image to the remix image
    await prisma.scene.update({
      where: { id: params.sceneId },
      data: { imageUrl: remix.imageUrl, imagePath: remix.imagePath },
    });

    return NextResponse.json({ success: true, newImageUrl: remix.imageUrl });
  } catch (err) {
    console.error('Apply remix error:', err);
    return NextResponse.json({ error: 'Failed to apply remix' }, { status: 500 });
  }
}

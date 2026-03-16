export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { generatePresignedUploadUrl, getFileUrl } from '@/lib/s3';
import { getAestheticEngine } from '@/lib/aesthetic-engines';

const LLM_API_URL = 'https://routellm.abacus.ai/v1/chat/completions';

export async function POST(request: Request, { params }: { params: { id: string; sceneId: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    
    const project = await prisma.project.findFirst({
      where: { id: params.id, userId },
      include: { book: { include: { characters: true } } },
    });
    if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    
    const scene = await prisma.scene.findFirst({ where: { id: params.sceneId, projectId: params.id } });
    if (!scene) return NextResponse.json({ error: 'Scene not found' }, { status: 404 });
    
    // Build image prompt with aesthetic + character consistency
    const aestheticId = project.aestheticEngine || project.book?.aestheticEngine;
    const aesthetic = aestheticId ? getAestheticEngine(aestheticId) : null;
    const lockedChars = project.book?.characters?.filter(c => c.isLocked && c.visualPrompt) || [];
    
    let imagePrompt = `Cinematic, high-quality illustration: ${scene.description}.`;
    if (aesthetic?.stylePrompt) {
      imagePrompt += ` VISUAL STYLE: ${aesthetic.stylePrompt}.`;
      if (aesthetic.negativePrompt) imagePrompt += ` AVOID: ${aesthetic.negativePrompt}.`;
    } else {
      imagePrompt += ` Style: dramatic lighting, rich colors, film-like composition.`;
    }
    if (lockedChars.length > 0) {
      imagePrompt += `\n\nCHARACTER CONSISTENCY: ${lockedChars.map(c => `- ${c.visualPrompt}`).join('\n')}`;
    }
    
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
    
    if (!imgRes.ok) return NextResponse.json({ error: 'Image generation failed' }, { status: 500 });
    
    const imgData = await imgRes.json();
    let imageUrl = imgData?.choices?.[0]?.message?.image_urls?.[0] ?? null;
    if (!imageUrl) imageUrl = imgData?.choices?.[0]?.message?.images?.[0]?.image_url?.url ?? null;
    
    if (!imageUrl) return NextResponse.json({ error: 'No image generated' }, { status: 500 });
    
    // Upload to S3 if base64
    if (imageUrl.startsWith('data:')) {
      const base64Data = imageUrl.split(',')[1] ?? '';
      const buffer = Buffer.from(base64Data, 'base64');
      const { uploadUrl, cloud_storage_path } = await generatePresignedUploadUrl(
        `scene_regen_${params.id}_${params.sceneId}.png`, 'image/png', true
      );
      await fetch(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'image/png', 'Content-Disposition': 'attachment' },
        body: buffer,
      });
      imageUrl = await getFileUrl(cloud_storage_path, true);
    }
    
    await prisma.scene.update({ where: { id: params.sceneId }, data: { imageUrl } });
    return NextResponse.json({ imageUrl });
  } catch (err: unknown) {
    console.error(err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

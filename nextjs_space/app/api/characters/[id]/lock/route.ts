import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { generatePresignedUploadUrl, getFileUrl } from '@/lib/s3';

export const dynamic = 'force-dynamic';

const LLM_API_URL = 'https://routellm.abacus.ai/v1/chat/completions';

// POST - Lock a character and generate a base reference image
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

    const character = await prisma.character.findUnique({
      where: { id: params.id },
      include: { book: { select: { userId: true, title: true } } },
    });

    if (!character || character.book.userId !== userId) {
      return NextResponse.json({ error: 'Character not found' }, { status: 404 });
    }

    if (character.isLocked) {
      return NextResponse.json({ error: 'Character is already locked' }, { status: 400 });
    }

    // Generate a reference portrait image using the visual prompt
    const portraitPrompt = `Professional character portrait for a book/movie adaptation. 
Character details: ${character.visualPrompt}

Style: Cinematic lighting, detailed facial features, high quality, studio portrait, book illustration style.
Framing: Head and shoulders portrait, slight three-quarter view.
Background: Simple, elegant, blurred background.`;

    let baseImageUrl = character.referenceImageUrl; // Use existing if available

    try {
      const imgRes = await fetch(LLM_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-5.1',
          modalities: ['image'],
          messages: [{ role: 'user', content: portraitPrompt }],
          image_config: { size: '1024x1024', quality: 'hd' },
        }),
      });

      if (imgRes.ok) {
        const imgData = await imgRes.json();
        let imageUrl = imgData?.choices?.[0]?.message?.image_urls?.[0] ?? null;
        if (!imageUrl) {
          imageUrl = imgData?.choices?.[0]?.message?.images?.[0]?.image_url?.url ?? null;
        }

        if (imageUrl) {
          // If base64, upload to S3
          if (imageUrl.startsWith('data:')) {
            const base64Data = imageUrl.split(',')[1] ?? '';
            const buffer = Buffer.from(base64Data, 'base64');
            const { uploadUrl, cloud_storage_path } = await generatePresignedUploadUrl(
              `character_${params.id}_base.png`,
              'image/png',
              true
            );
            await fetch(uploadUrl, {
              method: 'PUT',
              headers: { 'Content-Type': 'image/png', 'Content-Disposition': 'attachment' },
              body: buffer,
            });
            baseImageUrl = await getFileUrl(cloud_storage_path, true);
          } else {
            baseImageUrl = imageUrl;
          }
        }
      }
    } catch (imgErr) {
      console.error('Failed to generate base image:', imgErr);
      // Continue without base image
    }

    // Lock the character
    const updatedCharacter = await prisma.character.update({
      where: { id: params.id },
      data: {
        isLocked: true,
        baseImageUrl,
      },
    });

    return NextResponse.json({
      character: updatedCharacter,
      message: 'Character locked successfully. Visual traits are now fixed for all future generations.',
    });
  } catch (error) {
    console.error('Failed to lock character:', error);
    return NextResponse.json({ error: 'Failed to lock character' }, { status: 500 });
  }
}

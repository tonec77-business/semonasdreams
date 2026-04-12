import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { generatePresignedUploadUrl, getFileUrl } from '@/lib/s3';

export const dynamic = 'force-dynamic';

interface SessionUser {
  id?: string;
  role?: string;
}

// POST - Upload a face cast reference photo for a character
export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as SessionUser)?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const characterId = params.id;
    const body = await request.json();
    const { fileName, contentType } = body;

    if (!fileName || !contentType) {
      return NextResponse.json(
        { error: 'fileName and contentType are required' },
        { status: 400 }
      );
    }

    // Verify character exists and user has access
    const character = await prisma.character.findUnique({
      where: { id: characterId },
      include: {
        book: {
          select: { userId: true },
        },
      },
    });

    if (!character) {
      return NextResponse.json(
        { error: 'Character not found' },
        { status: 404 }
      );
    }

    // Only book owner can upload face cast
    if (character.book.userId !== userId) {
      return NextResponse.json(
        { error: 'Only the book owner can upload face cast photos' },
        { status: 403 }
      );
    }

    // Generate presigned URL for upload
    const { uploadUrl, cloud_storage_path } = await generatePresignedUploadUrl(
      `face-cast-${characterId}-${fileName}`,
      contentType,
      true // public
    );

    return NextResponse.json({
      uploadUrl,
      cloud_storage_path,
      characterId,
    });
  } catch (error) {
    console.error('Error generating face cast upload URL:', error);
    return NextResponse.json(
      { error: 'Failed to generate upload URL' },
      { status: 500 }
    );
  }
}

// PATCH - Confirm face cast upload and analyze the photo
export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as SessionUser)?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const characterId = params.id;
    const body = await request.json();
    const { cloud_storage_path } = body;

    if (!cloud_storage_path) {
      return NextResponse.json(
        { error: 'cloud_storage_path is required' },
        { status: 400 }
      );
    }

    // Verify character exists and user has access
    const character = await prisma.character.findUnique({
      where: { id: characterId },
      include: {
        book: {
          select: { userId: true },
        },
      },
    });

    if (!character) {
      return NextResponse.json(
        { error: 'Character not found' },
        { status: 404 }
      );
    }

    if (character.book.userId !== userId) {
      return NextResponse.json(
        { error: 'Only the book owner can upload face cast photos' },
        { status: 403 }
      );
    }

    // Get the public URL
    const referenceImageUrl = await getFileUrl(cloud_storage_path, true);

    // Use LLM to analyze the face and generate a description
    let faceCastDescription = '';
    try {
      const apiKey = process.env.ABACUSAI_API_KEY;
      if (apiKey) {
        const response = await fetch('https://routellm.abacus.ai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'gpt-4.1-mini',
            messages: [
              {
                role: 'system',
                content: 'You are an expert at describing human faces for AI image generation. The photo may be in any orientation (portrait, landscape, or square) and may include other people or a busy background — focus ONLY on the most prominent/centered person. Provide a detailed, consistent description that can be used to generate similar images of this person. Focus on: face shape, eye color/shape, nose, mouth/lips, eyebrows, skin tone, hair color/style/length, approximate age range, and any distinctive features. Keep the description under 200 words and format it as a single paragraph suitable for image generation prompts.',
              },
              {
                role: 'user',
                content: [
                  {
                    type: 'text',
                    text: 'Analyze this face and provide a detailed description for consistent AI image generation:',
                  },
                  {
                    type: 'image_url',
                    image_url: {
                      url: referenceImageUrl,
                    },
                  },
                ],
              },
            ],
            max_tokens: 500,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          faceCastDescription = data.choices?.[0]?.message?.content || '';
        }
      }
    } catch (error) {
      console.error('Error analyzing face:', error);
      // Continue without AI description
    }

    // Update character with face cast info
    const updatedCharacter = await prisma.character.update({
      where: { id: characterId },
      data: {
        referenceImageUrl,
        referenceImagePath: cloud_storage_path,
        isUserFaceCast: true,
        faceCastDescription: faceCastDescription || null,
        // Update visual prompt to include face description if available
        visualPrompt: faceCastDescription 
          ? `${faceCastDescription}. ${character.visualPrompt || ''}`.trim()
          : character.visualPrompt,
      },
    });

    return NextResponse.json({
      message: 'Face cast uploaded successfully',
      character: updatedCharacter,
    });
  } catch (error) {
    console.error('Error saving face cast:', error);
    return NextResponse.json(
      { error: 'Failed to save face cast' },
      { status: 500 }
    );
  }
}

// DELETE - Remove face cast photo
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as SessionUser)?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const characterId = params.id;

    const character = await prisma.character.findUnique({
      where: { id: characterId },
      include: {
        book: {
          select: { userId: true },
        },
      },
    });

    if (!character) {
      return NextResponse.json(
        { error: 'Character not found' },
        { status: 404 }
      );
    }

    if (character.book.userId !== userId) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    // Remove face cast data
    const updatedCharacter = await prisma.character.update({
      where: { id: characterId },
      data: {
        referenceImageUrl: null,
        referenceImagePath: null,
        isUserFaceCast: false,
        faceCastDescription: null,
      },
    });

    return NextResponse.json({
      message: 'Face cast removed',
      character: updatedCharacter,
    });
  } catch (error) {
    console.error('Error removing face cast:', error);
    return NextResponse.json(
      { error: 'Failed to remove face cast' },
      { status: 500 }
    );
  }
}

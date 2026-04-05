export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { generatePresignedUploadUrl, getFileUrl } from '@/lib/s3';

/** Upload a base64 data-URI to S3 and return a public URL */
async function uploadBase64ToS3(dataUri: string, filenamePrefix: string): Promise<string> {
  const base64Data = dataUri.split(',')[1] ?? '';
  const buffer = Buffer.from(base64Data, 'base64');
  const ext = dataUri.includes('image/png') ? 'png' : 'jpg';
  const filename = `social_${filenamePrefix}_${Date.now()}.${ext}`;
  const contentType = ext === 'png' ? 'image/png' : 'image/jpeg';

  const { uploadUrl, cloud_storage_path } = await generatePresignedUploadUrl(filename, contentType, true);
  await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': contentType, 'Content-Disposition': 'attachment' },
    body: buffer,
  });
  return await getFileUrl(cloud_storage_path, true);
}

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return null;
  const user = await prisma.user.findUnique({ where: { email: session.user.email! } });
  if (!user || user.role !== 'admin') return null;
  return user;
}

async function generateImage(prompt: string, aspectRatio: string = '1:1'): Promise<string | null> {
  try {
    const response = await fetch('https://apps.abacus.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.ABACUSAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-5.1',
        messages: [{ role: 'user', content: prompt }],
        modalities: ['image'],
        image_config: { aspect_ratio: aspectRatio, quality: 'high', num_images: 1 },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Image generation API error:', response.status, errText);
      return null;
    }

    const data = await response.json();
    // Check for images in the response
    const images = data.choices?.[0]?.message?.images;
    if (images && images.length > 0) {
      const imageData = images[0];
      const rawUrl = imageData?.image_url?.url || imageData?.url;
      if (rawUrl) {
        // If base64 data URI, upload to S3 first
        if (rawUrl.startsWith('data:')) {
          return await uploadBase64ToS3(rawUrl, 'media');
        }
        return rawUrl;
      }
    }

    // Fallback: check content for URL
    const content = data.choices?.[0]?.message?.content || '';
    const urlMatch = content.match(/https:\/\/[^\s"'<>]+\.(png|jpg|jpeg|webp)/i);
    return urlMatch ? urlMatch[0] : null;
  } catch (err) {
    console.error('Image generation error:', err);
    return null;
  }
}

async function generateVideo(
  imageUrl: string,
  description: string
): Promise<string | null> {
  try {
    const API_KEY = process.env.ABACUSAI_API_KEY;
    if (!API_KEY) return null;

    // Generate 3 scene images for the reel
    const scenes = [
      `Close-up photograph of an open vintage book with warm golden candlelight, aged pages with visible serif text, shallow depth of field, cinematic lighting, dark background. For a social media reel about: ${description.slice(0, 200)}. Vertical 9:16 portrait format.`,
      `Dramatic AI transformation scene: book text dissolving into a vivid cinematic movie frame, golden light particles and digital sparkles bridging the transformation, dark luxury aesthetic with gold accents, magical and technological. For: ${description.slice(0, 200)}. Vertical 9:16 portrait format.`,
      `Stunning cinematic movie-quality wide shot scene inspired by: ${description.slice(0, 300)}. Rich cinematic color grading, film grain, ultra dramatic lighting, Hollywood blockbuster quality. Vertical 9:16 portrait format.`,
    ];

    const imageUrls: string[] = [];
    for (const scenePrompt of scenes) {
      const url = await generateImage(scenePrompt);
      if (url) imageUrls.push(url);
    }

    if (imageUrls.length < 2) return null;

    // Build FFmpeg command to assemble video
    const inputFiles: Record<string, string> = {};
    const inputArgs: string[] = [];
    imageUrls.forEach((url, i) => {
      const key = `in_${i + 1}`;
      inputFiles[key] = url;
      inputArgs.push(`-loop 1 -t 4 -i {{${key}}}`);
    });

    const scaleFilters = imageUrls.map((_, i) =>
      `[${i}:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,fps=30[v${i}]`
    ).join(';');

    let transitionFilter = '';
    if (imageUrls.length === 2) {
      transitionFilter = `[v0][v1]xfade=transition=wipeleft:duration=0.8:offset=3.2[base]`;
    } else {
      transitionFilter = `[v0][v1]xfade=transition=wipeleft:duration=0.8:offset=3.2[t1];[t1][v2]xfade=transition=wipeleft:duration=0.8:offset=6.4[base]`;
    }

    const totalDuration = imageUrls.length === 2 ? 7 : 10;

    const textOverlays = [
      `drawtext=text='From page...':fontsize=72:fontcolor=white:borderw=3:bordercolor=black:x=(w-text_w)/2:y=(h*0.75):enable='between(t,0.5,3.5)'`,
      `drawtext=text='to screen':fontsize=80:fontcolor=white:borderw=3:bordercolor=black:x=(w-text_w)/2:y=(h*0.72):enable='between(t,3.5,${totalDuration - 3})'`,
      `drawtext=text='All powered by AI':fontsize=64:fontcolor=gold:borderw=3:bordercolor=black:x=(w-text_w)/2:y=(h*0.75):enable='between(t,${totalDuration - 3},${totalDuration})'`,
      `drawtext=text='semonasdreams.com':fontsize=36:fontcolor=white@0.7:x=(w-text_w)/2:y=h-100:enable='between(t,0,${totalDuration})'`,
    ].join(',');

    const filterComplex = `${scaleFilters};${transitionFilter};[base]${textOverlays}[out]`;
    const ffmpegCommand = `${inputArgs.join(' ')} -filter_complex "${filterComplex}" -map "[out]" -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -t ${totalDuration} {{out_1}}`;

    // Create FFmpeg request
    const createResp = await fetch('https://apps.abacus.ai/api/createRunFfmpegCommandRequest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deployment_token: API_KEY,
        input_files: inputFiles,
        output_files: { out_1: 'reel_output.mp4' },
        ffmpeg_command: ffmpegCommand,
        max_command_run_seconds: 300,
        vcpu_count: 8,
      }),
    });

    const createResult = await createResp.json();
    if (!createResult.request_id) return null;

    // Poll for completion
    let attempts = 0;
    while (attempts < 180) {
      await new Promise(r => setTimeout(r, 2000));
      const statusResp = await fetch('https://apps.abacus.ai/api/getRunFfmpegCommandStatus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request_id: createResult.request_id, deployment_token: API_KEY }),
      });
      const statusResult = await statusResp.json();
      if (statusResult?.status === 'SUCCESS' && statusResult?.result?.result?.out_1) {
        return statusResult.result.result.out_1;
      } else if (statusResult?.status === 'FAILED') {
        console.error('FFmpeg failed:', statusResult.result);
        return null;
      }
      attempts++;
    }
    return null;
  } catch (err) {
    console.error('Video generation error:', err);
    return null;
  }
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  try {
    const { postId, mediaType } = await req.json();
    if (!postId) return NextResponse.json({ error: 'Missing postId' }, { status: 400 });

    const post = await prisma.socialPost.findUnique({ where: { id: postId } });
    if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });

    const prompt = post.imagePrompt || post.caption;
    const isReel = mediaType === 'video' || post.postType === 'reel';

    let resultUrl: string | null = null;
    let resultType: 'image' | 'video' = 'image';

    if (isReel) {
      resultType = 'video';
      // Generate video reel
      resultUrl = await generateVideo('', prompt);

      // If video fails, fall back to image
      if (!resultUrl) {
        resultType = 'image';
        const imagePrompt = `Create a stunning Instagram-ready image (1080x1080). Dark luxury aesthetic with gold accents (#D4AF37). Cinematic lighting, film quality. ${prompt.slice(0, 500)}. Professional social media content for Semona's Dreams brand (AI book-to-movie platform). Gold hummingbird watermark in corner.`;
        resultUrl = await generateImage(imagePrompt);
      }
    } else {
      // Generate image for feed/carousel post
      const imagePrompt = `Create a stunning Instagram-ready image (1080x1080). Dark luxury aesthetic with gold accents (#D4AF37). Cinematic lighting, film quality. ${prompt.slice(0, 500)}. Professional social media content for Semona's Dreams brand (AI book-to-movie platform). Gold hummingbird watermark in corner.`;
      resultUrl = await generateImage(imagePrompt);
    }

    if (!resultUrl) {
      return NextResponse.json({ error: 'Failed to generate media' }, { status: 500 });
    }

    // Update the post with the generated media URL
    const existingUrls = post.imageUrl ? post.imageUrl.split(',').filter(Boolean) : [];
    existingUrls.push(resultUrl);

    await prisma.socialPost.update({
      where: { id: postId },
      data: { imageUrl: existingUrls.join(',') },
    });

    return NextResponse.json({
      success: true,
      mediaUrl: resultUrl,
      mediaType: resultType,
      postId,
    });
  } catch (err) {
    console.error('Generate media error:', err);
    return NextResponse.json({ error: 'Failed to generate media' }, { status: 500 });
  }
}

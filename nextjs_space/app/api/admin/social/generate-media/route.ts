export const dynamic = 'force-dynamic';
export const maxDuration = 600; // 10 minutes — reel generation needs 4 images + FFmpeg assembly

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { generatePresignedUploadUrl, getFileUrl } from '@/lib/s3';

// ─── Background music for reels ───
const REEL_MUSIC_URL = 'https://cdn.abacus.ai/blobs/e509fda8-306a-4a63-a7a9-ac11a8410f38.wav';

/** Upload a base64 data-URI to S3 and return a public URL */
async function uploadBase64ToS3(dataUri: string, filenamePrefix: string): Promise<string> {
  const base64Data = dataUri.split(',')[1] ?? '';
  const buffer = Buffer.from(base64Data, 'base64');
  const ext = dataUri.includes('image/png') ? 'png' : 'jpg';
  const filename = `social_${filenamePrefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.${ext}`;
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

// ─── Cinematic image prompt builder ───
function buildImagePrompt(basePrompt: string, opts: { aspectRatio?: string; style?: 'feed' | 'reel' | 'carousel' } = {}): string {
  const style = opts.style || 'feed';
  const dimensions = style === 'reel' ? 'vertical 9:16 portrait composition' : style === 'feed' ? '4:5 portrait composition' : 'square 1:1 composition';

  return [
    basePrompt,
    '',
    `=== PHOTOGRAPHY & CINEMA DIRECTION ===`,
    `Composition: ${dimensions}. Rule of thirds. Strong focal point with intentional negative space.`,
    `Camera: Shot on Sony A7R V with Zeiss Batis 85mm f/1.4 — creamy bokeh, razor-sharp subject.`,
    `Lighting: Three-point cinematic setup — warm golden key light (3200K), cool blue fill (5600K), subtle rim light from behind creating edge separation. Volumetric light haze.`,
    `Color grading: Teal-and-orange Hollywood color grade. Deep shadows (#0a0a0a), gold highlights (#D4AF37), rich midtones. ACES tonemap with lifted blacks for cinematic feel.`,
    `Post-processing: Subtle film grain (ISO 800 texture). Micro-contrast enhancement. Gentle vignette drawing eye to center.`,
    `Quality: 8K photorealistic render, hyperdetailed textures, no artifacts, no watermarks, no text overlays unless explicitly requested.`,
    `Brand aesthetic: Dark luxury, gold accents, sophisticated cinema atmosphere. Semona's Dreams brand identity.`,
  ].join('\n');
}

async function generateImage(prompt: string, aspectRatio: string = '1:1'): Promise<string | null> {
  try {
    console.log('[ImageGen] Starting image generation, aspect:', aspectRatio, 'prompt length:', prompt.length);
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
      console.error('[ImageGen] API error:', response.status, errText.slice(0, 500));
      return null;
    }

    const data = await response.json();
    console.log('[ImageGen] Response keys:', JSON.stringify(Object.keys(data)));
    console.log('[ImageGen] choices count:', data.choices?.length);
    
    const images = data.choices?.[0]?.message?.images;
    if (images && images.length > 0) {
      console.log('[ImageGen] Found', images.length, 'images, type:', typeof images[0]);
      const imageData = images[0];
      const rawUrl = imageData?.image_url?.url || imageData?.url;
      if (rawUrl) {
        console.log('[ImageGen] Got image URL, starts with data:?', rawUrl.startsWith('data:'), 'length:', rawUrl.length);
        if (rawUrl.startsWith('data:')) {
          const s3Url = await uploadBase64ToS3(rawUrl, 'media');
          console.log('[ImageGen] Uploaded to S3:', s3Url?.slice(0, 100));
          return s3Url;
        }
        return rawUrl;
      }
      console.log('[ImageGen] Image data structure:', JSON.stringify(imageData).slice(0, 200));
    }

    const content = data.choices?.[0]?.message?.content || '';
    console.log('[ImageGen] No images array, content length:', content.length, 'preview:', content.slice(0, 200));
    const urlMatch = content.match(/https:\/\/[^\s"'<>]+\.(png|jpg|jpeg|webp)/i);
    if (urlMatch) {
      console.log('[ImageGen] Found URL in content:', urlMatch[0]);
    } else {
      console.log('[ImageGen] No image URL found in response');
    }
    return urlMatch ? urlMatch[0] : null;
  } catch (err) {
    console.error('[ImageGen] Error:', err);
    return null;
  }
}

async function generateReel(
  description: string,
  onProgress?: (step: string) => void
): Promise<string | null> {
  try {
    const API_KEY = process.env.ABACUSAI_API_KEY;
    if (!API_KEY) return null;

    // ─── Generate 4 cinematic scene images for the reel ───
    const scenes = [
      buildImagePrompt(
        `Extreme close-up of an old leather-bound book cracking open, dust particles dancing in a beam of warm golden light. Pages fanning with visible serif typography. Dark mahogany desk surface. Shallow depth of field, the text melting into soft bokeh. A single candle flame reflected in gold leaf on the book spine. Context: ${description.slice(0, 150)}`,
        { style: 'reel' }
      ),
      buildImagePrompt(
        `Magical transformation moment: printed book pages disintegrating into thousands of glowing golden particles that swirl upward and begin to form a cinematic movie frame. The particles trail golden light like fireflies. Dark void background with volumetric fog. The boundary between literature and cinema, captured mid-transition. Ethereal and powerful. Context: ${description.slice(0, 150)}`,
        { style: 'reel' }
      ),
      buildImagePrompt(
        `Breathtaking cinematic wide shot inspired by: ${description.slice(0, 250)}. Hollywood blockbuster production value. Dramatic god rays piercing through atmosphere. Rich Arri Alexa color science. Anamorphic lens flare in gold tones. Production still quality from a $200M film. Ultra detailed environment and atmosphere.`,
        { style: 'reel' }
      ),
      buildImagePrompt(
        `Elegant dark minimal composition: a gold (#D4AF37) hummingbird silhouette glowing against pure black (#0a0a0a) background with soft golden bokeh particles floating around it. Luxurious and iconic. The hummingbird is mid-flight, wings spread, trailing golden light particles. Clean and minimal — this is the final brand reveal shot.`,
        { style: 'reel' }
      ),
    ];

    const imageUrls: string[] = [];
    for (let si = 0; si < scenes.length; si++) {
      onProgress?.(`Generating scene ${si + 1}/${scenes.length}...`);
      const url = await generateImage(scenes[si], '9:16');
      if (url) imageUrls.push(url);
    }

    if (imageUrls.length < 3) return null;
    onProgress?.(`Assembling ${imageUrls.length} scenes into reel video...`);

    const numScenes = imageUrls.length;
    // Scene durations: book (3.5s), transform (3s), cinematic (4s), brand (2.5s)
    const sceneDurations = numScenes === 4 ? [3.5, 3.0, 4.0, 2.5] : [3.5, 3.5, 4.0];
    const transitionDur = 0.8;

    // ─── Build FFmpeg command with Ken Burns zoom/pan + smooth transitions + music ───
    const inputFiles: Record<string, string> = {};
    const inputArgs: string[] = [];
    imageUrls.forEach((url, i) => {
      const key = `in_${i + 1}`;
      inputFiles[key] = url;
      inputArgs.push(`-loop 1 -t ${sceneDurations[i]} -i {{${key}}}`);
    });
    // Add background music
    inputFiles['in_music'] = REEL_MUSIC_URL;
    inputArgs.push(`-i {{in_music}}`);

    // Ken Burns effect: zoom from 1.0→1.15 with slight pan for each scene
    const kenBurns = imageUrls.map((_, i) => {
      const dur = sceneDurations[i];
      // Alternate between zoom-in, pan-left, zoom-out-pan-right, static zoom
      const effects = [
        // Slow zoom in from center
        `[${i}:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,fps=30,zoompan=z='min(zoom+0.0008,1.15)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${Math.ceil(dur * 30)}:s=1080x1920:fps=30[v${i}]`,
        // Slow pan left to right
        `[${i}:v]scale=1296:1920:force_original_aspect_ratio=increase,crop=1296:1920,setsar=1,fps=30,zoompan=z='1.2':x='if(eq(on,1),0,min(x+0.5,(iw-iw/zoom)))':y='ih/2-(ih/zoom/2)':d=${Math.ceil(dur * 30)}:s=1080x1920:fps=30[v${i}]`,
        // Slow zoom out
        `[${i}:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,fps=30,zoompan=z='if(eq(on,1),1.15,max(zoom-0.0008,1.0))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${Math.ceil(dur * 30)}:s=1080x1920:fps=30[v${i}]`,
        // Slow pan down
        `[${i}:v]scale=1080:2304:force_original_aspect_ratio=increase,crop=1080:2304,setsar=1,fps=30,zoompan=z='1.2':x='iw/2-(iw/zoom/2)':y='if(eq(on,1),0,min(y+0.3,(ih-ih/zoom)))':d=${Math.ceil(dur * 30)}:s=1080x1920:fps=30[v${i}]`,
      ];
      return effects[i % effects.length];
    }).join(';');

    // Build xfade transitions between scenes
    const transitions = ['fade', 'fadeblack', 'dissolve', 'smoothleft'];
    let xfadeChain = '';
    let prevLabel = '[v0]';
    let cumulativeOffset = 0;

    for (let k = 0; k < numScenes - 1; k++) {
      cumulativeOffset += sceneDurations[k] - transitionDur;
      const nextLabel = k < numScenes - 2 ? `[xf${k}]` : '[outv]';
      const transition = transitions[k % transitions.length];
      xfadeChain += `${k > 0 ? ';' : ''}${prevLabel}[v${k + 1}]xfade=transition=${transition}:duration=${transitionDur}:offset=${cumulativeOffset.toFixed(2)}${nextLabel}`;
      prevLabel = nextLabel;
    }

    // Calculate total video duration
    const totalDur = sceneDurations.reduce((a, b) => a + b, 0) - (numScenes - 1) * transitionDur;

    // Animated text overlays with fade-in effect using alpha
    const textOverlays = [
      // "From page..." - elegant fade in/out
      `drawtext=text='From page...':fontsize=68:fontcolor=white@0.95:borderw=2:bordercolor=black@0.6:x=(w-text_w)/2:y=(h*0.78):enable='between(t,0.8,${sceneDurations[0] - 0.3})':alpha='if(lt(t-0.8,0.5),(t-0.8)/0.5,if(gt(t,${sceneDurations[0] - 0.8}),(${sceneDurations[0] - 0.3}-t)/0.5,1))'`,
      // "to screen." - bigger, bolder
      `drawtext=text='to screen.':fontsize=76:fontcolor=white@0.95:borderw=2:bordercolor=black@0.6:x=(w-text_w)/2:y=(h*0.74):enable='between(t,${sceneDurations[0]},${sceneDurations[0] + sceneDurations[1] - 0.3})':alpha='if(lt(t-${sceneDurations[0]},0.5),(t-${sceneDurations[0]})/0.5,1)'`,
      // "AI made it possible" on cinematic scene
      `drawtext=text='AI made it possible':fontsize=56:fontcolor=0xD4AF37@0.9:borderw=2:bordercolor=black@0.5:x=(w-text_w)/2:y=(h*0.82):enable='between(t,${totalDur - sceneDurations[numScenes - 1] - 0.5},${totalDur - sceneDurations[numScenes - 1] + 1.5})':alpha='if(lt(t-(${totalDur - sceneDurations[numScenes - 1] - 0.5}),0.4),(t-(${totalDur - sceneDurations[numScenes - 1] - 0.5}))/0.4,1)'`,
      // "semonasdreams.com" persistent watermark — subtle
      `drawtext=text='semonasdreams.com':fontsize=28:fontcolor=white@0.4:x=(w-text_w)/2:y=h-70:enable='between(t,0,${totalDur})'`,
    ].join(',');

    // Audio: fade in music, duck under text, fade out at end
    const musicIdx = numScenes; // audio input index
    const audioFilter = `[${musicIdx}:a]atrim=0:${totalDur.toFixed(2)},afade=t=in:st=0:d=1.5,afade=t=out:st=${(totalDur - 2).toFixed(2)}:d=2,volume=0.35[outa]`;

    const filterComplex = `${kenBurns};${xfadeChain};[outv]${textOverlays}[finalv];${audioFilter}`;
    const ffmpegCommand = `${inputArgs.join(' ')} -filter_complex "${filterComplex}" -map "[finalv]" -map "[outa]" -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -t ${totalDur.toFixed(2)} {{out_1}}`;

    console.log('[Reel] FFmpeg command built, submitting...');
    console.log('[Reel] Total duration:', totalDur.toFixed(2), 'seconds');

    // Create FFmpeg request
    const createResp = await fetch('https://apps.abacus.ai/api/createRunFfmpegCommandRequest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deployment_token: API_KEY,
        input_files: inputFiles,
        output_files: { out_1: 'reel_output.mp4' },
        ffmpeg_command: ffmpegCommand,
        max_command_run_seconds: 600,
        vcpu_count: 8,
      }),
    });

    const createResult = await createResp.json();
    console.log('[Reel] FFmpeg request result:', JSON.stringify(createResult).slice(0, 300));
    if (!createResult.request_id) {
      console.error('[Reel] No request_id returned:', createResult);
      return null;
    }

    // Poll for completion
    let attempts = 0;
    while (attempts < 180) {
      await new Promise(r => setTimeout(r, 3000));
      const statusResp = await fetch('https://apps.abacus.ai/api/getRunFfmpegCommandStatus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request_id: createResult.request_id, deployment_token: API_KEY }),
      });
      const statusResult = await statusResp.json();
      if (statusResult?.status === 'SUCCESS' && statusResult?.result?.result?.out_1) {
        console.log('[Reel] Video generated successfully!');
        return statusResult.result.result.out_1;
      } else if (statusResult?.status === 'FAILED') {
        console.error('[Reel] FFmpeg failed:', JSON.stringify(statusResult.result).slice(0, 500));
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

  let postId: string | undefined;
  let mediaType: string | undefined;
  try {
    const body = await req.json();
    postId = body.postId;
    mediaType = body.mediaType;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  if (!postId) return NextResponse.json({ error: 'Missing postId' }, { status: 400 });

  const post = await prisma.socialPost.findUnique({ where: { id: postId } });
  if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });

  // Use streaming to keep the connection alive during long generation
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: Record<string, unknown>) => {
        try { controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`)); } catch {}
      };

      // Keepalive ping every 12s to prevent reverse-proxy idle timeouts
      const keepalive = setInterval(() => {
        try { controller.enqueue(encoder.encode(`: keepalive\n\n`)); } catch {}
      }, 12000);

      try {
        const prompt = post.imagePrompt || post.caption;
        const isReel = mediaType === 'video' || post.postType === 'reel';

        let resultUrl: string | null = null;
        let resultType: 'image' | 'video' = 'image';

        if (isReel) {
          resultType = 'video';
          send({ status: 'progress', step: 'Generating reel (4 scenes + video assembly)...' });
          resultUrl = await generateReel(prompt, (step) => send({ status: 'progress', step }));

          if (!resultUrl) {
            send({ status: 'progress', step: 'Video failed, falling back to image...' });
            resultType = 'image';
            const imagePrompt = buildImagePrompt(
              `${prompt.slice(0, 500)}. Create this as a dramatic movie poster composition — a singular powerful hero image that stops the scroll.`,
              { style: 'reel' }
            );
            resultUrl = await generateImage(imagePrompt, '9:16');
          }
        } else {
          send({ status: 'progress', step: 'Generating feed image...' });
          const imagePrompt = buildImagePrompt(
            `${prompt.slice(0, 500)}. Compose as a single striking hero image for an Instagram feed post. Strong subject, dramatic lighting, scroll-stopping visual impact.`,
            { style: 'feed' }
          );
          resultUrl = await generateImage(imagePrompt, '4:5');
        }

        if (!resultUrl) {
          console.error('[GenerateMedia] Failed to generate media for post:', postId, 'type:', isReel ? 'reel' : 'image');
          send({ status: 'error', error: 'Failed to generate media' });
          controller.close();
          return;
        }

        // Update the post with the generated media URL
        // For reels, always replace (single video); for carousels, append
        let finalUrl: string;
        if (isReel) {
          finalUrl = resultUrl;
        } else {
          const existingUrls = post.imageUrl ? post.imageUrl.split(',').filter(Boolean) : [];
          existingUrls.push(resultUrl);
          finalUrl = existingUrls.join(',');
        }

        await prisma.socialPost.update({
          where: { id: postId },
          data: { imageUrl: finalUrl },
        });

        send({ status: 'done', success: true, mediaUrl: resultUrl, mediaType: resultType, postId });
      } catch (err) {
        console.error('Generate media stream error:', err);
        send({ status: 'error', error: 'Failed to generate media' });
      } finally {
        clearInterval(keepalive);
        try { controller.close(); } catch {}
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}

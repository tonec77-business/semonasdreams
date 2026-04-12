import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generatePresignedUploadUrl, getFileUrl } from '@/lib/s3';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const LLM_API_URL = 'https://routellm.abacus.ai/v1/chat/completions';
const LLM_API_KEY = process.env.ABACUSAI_API_KEY;
const FFMPEG_API_URL = process.env.FFMPEG_API_URL;
const FFMPEG_API_KEY = process.env.FFMPEG_API_KEY;

async function callLLM(messages: any[], maxTokens = 1000) {
  const res = await fetch(LLM_API_URL, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${LLM_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'gpt-4.1-mini', messages, max_tokens: maxTokens }),
  });
  if (!res.ok) throw new Error(`LLM API error: ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

async function generateImage(prompt: string): Promise<string> {
  const res = await fetch(LLM_API_URL, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${LLM_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'gpt-4.1-mini',
      messages: [{ role: 'user', content: prompt }],
      modalities: ['image'],
      image_config: { size: '1792x1024', quality: 'high' },
    }),
  });
  if (!res.ok) throw new Error(`Image generation error: ${res.status}`);
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content;
  if (Array.isArray(content)) {
    const imgPart = content.find((c: any) => c.type === 'image_url');
    return imgPart?.image_url?.url || '';
  }
  return '';
}

async function generateNarration(text: string): Promise<string> {
  const res = await fetch(LLM_API_URL, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${LLM_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'gpt-4.1-mini',
      messages: [{ role: 'user', content: text }],
      modalities: ['audio'],
      audio: { voice: 'sage', format: 'mp3' },
    }),
  });
  if (!res.ok) throw new Error(`Audio generation error: ${res.status}`);
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content;
  if (Array.isArray(content)) {
    const audioPart = content.find((c: any) => c.type === 'audio');
    return audioPart?.audio?.data || ''; // base64
  }
  // Check audio field  
  const audio = data.choices?.[0]?.message?.audio;
  if (audio?.data) return audio.data;
  return '';
}

export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const snap = await prisma.snapProject.findUnique({ where: { id: params.id } });
    if (!snap || !['paid', 'processing'].includes(snap.status)) {
      return NextResponse.json({ error: 'Invalid snap project' }, { status: 400 });
    }

    await prisma.snapProject.update({
      where: { id: snap.id },
      data: { status: 'processing' },
    });

    const sourceText = snap.sourceText;

    // Step 1: Analyze text and create 3-4 scene descriptions
    const sceneAnalysis = await callLLM([
      {
        role: 'system',
        content: `You are a cinematic director. Given a passage from a book, break it into 3-4 vivid visual scenes for a short cinematic video. For each scene, provide:
1. A detailed image generation prompt (cinematic, dramatic lighting, film grain, 16:9 widescreen)
2. A short narration line (1-2 sentences, dramatic)

Return ONLY valid JSON array like:
[{"imagePrompt": "...", "narration": "..."}]

Make prompts extremely visual and cinematic. Include lighting, camera angle, color palette, mood.`
      },
      { role: 'user', content: sourceText }
    ], 2000);

    let scenes;
    try {
      const jsonMatch = sceneAnalysis.match(/\[[\s\S]*\]/);
      scenes = JSON.parse(jsonMatch?.[0] || sceneAnalysis);
    } catch {
      console.error('Failed to parse scene analysis:', sceneAnalysis);
      throw new Error('Failed to analyze text into scenes');
    }

    if (!Array.isArray(scenes) || scenes.length === 0) {
      throw new Error('No scenes generated');
    }

    // Step 2: Generate images in parallel (3-4 images)
    console.log(`Generating ${scenes.length} images for snap ${snap.id}...`);
    const imagePromises = scenes.map((scene: any) =>
      generateImage(scene.imagePrompt + ' Cinematic film still, dramatic lighting, 16:9 widescreen composition, movie scene.')
        .catch(err => { console.error('Image gen error:', err); return ''; })
    );
    const imageUrls = await Promise.all(imagePromises);

    // Upload images to S3
    const s3ImageUrls: string[] = [];
    for (let i = 0; i < imageUrls.length; i++) {
      if (!imageUrls[i]) continue;
      try {
        const imgData = imageUrls[i];
        let imgBuffer: Buffer;
        if (imgData.startsWith('data:')) {
          imgBuffer = Buffer.from(imgData.split(',')[1], 'base64');
        } else if (imgData.startsWith('http')) {
          const imgRes = await fetch(imgData);
          imgBuffer = Buffer.from(await imgRes.arrayBuffer());
        } else {
          imgBuffer = Buffer.from(imgData, 'base64');
        }
        const { uploadUrl, cloud_storage_path } = await generatePresignedUploadUrl(
          `snap-${snap.id}-scene-${i}.png`, 'image/png', true
        );
        await fetch(uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': 'image/png' },
          body: imgBuffer,
        });
        const publicUrl = await getFileUrl(cloud_storage_path, true);
        s3ImageUrls.push(publicUrl);
      } catch (err) {
        console.error(`Failed to upload image ${i}:`, err);
      }
    }

    if (s3ImageUrls.length === 0) {
      throw new Error('No images were generated successfully');
    }

    // Step 3: Generate narration audio
    const fullNarration = scenes.map((s: any) => s.narration).join(' ');
    let audioUrl = '';
    try {
      const audioBase64 = await generateNarration(fullNarration);
      if (audioBase64) {
        const audioBuffer = Buffer.from(audioBase64, 'base64');
        const { uploadUrl, cloud_storage_path } = await generatePresignedUploadUrl(
          `snap-${snap.id}-narration.mp3`, 'audio/mpeg', true
        );
        await fetch(uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': 'audio/mpeg' },
          body: audioBuffer,
        });
        audioUrl = await getFileUrl(cloud_storage_path, true);
      }
    } catch (err) {
      console.error('Narration generation failed:', err);
      // Continue without audio
    }

    // Step 4: Assemble video with FFmpeg
    if (!FFMPEG_API_URL || !FFMPEG_API_KEY) {
      // Fallback: just use first image as thumbnail, no video
      await prisma.snapProject.update({
        where: { id: snap.id },
        data: {
          status: 'ready',
          thumbnailUrl: s3ImageUrls[0],
          videoUrl: s3ImageUrls[0], // Fallback to image slideshow view
        },
      });
      return NextResponse.json({ success: true, fallback: true });
    }

    // Build FFmpeg command for slideshow with audio
    const durationPerScene = audioUrl ? Math.ceil(30 / s3ImageUrls.length) : 8;
    const inputs: Record<string, string> = {};
    s3ImageUrls.forEach((url, i) => { inputs[`in_img${i}`] = url; });
    if (audioUrl) inputs['in_audio'] = audioUrl;

    // Add watermark text with FFmpeg
    const scaleFilters = s3ImageUrls.map((_, i) => 
      `[${i}:v]scale=1792:1024:force_original_aspect_ratio=decrease,pad=1792:1024:(ow-iw)/2:(oh-ih)/2,setsar=1,loop=loop=${durationPerScene * 25}:size=1:start=0,fps=25[v${i}]`
    ).join(';');
    
    const concatInputs = s3ImageUrls.map((_, i) => `[v${i}]`).join('');
    let filterComplex = `${scaleFilters};${concatInputs}concat=n=${s3ImageUrls.length}:v=1:a=0[vraw];[vraw]drawtext=text='semonasdreams.com':fontsize=28:fontcolor=white@0.3:x=w-tw-20:y=h-th-20[vout]`;
    
    let ffmpegCmd: string;
    if (audioUrl) {
      ffmpegCmd = s3ImageUrls.map((_, i) => `-loop 1 -t ${durationPerScene} -i {{in_img${i}}}`).join(' ') +
        ` -i {{in_audio}} -filter_complex "${filterComplex}" -map "[vout]" -map ${s3ImageUrls.length}:a -c:v libx264 -tune stillimage -c:a aac -b:a 192k -pix_fmt yuv420p -shortest -movflags +faststart {{out_video}}`;
    } else {
      ffmpegCmd = s3ImageUrls.map((_, i) => `-loop 1 -t ${durationPerScene} -i {{in_img${i}}}`).join(' ') +
        ` -filter_complex "${filterComplex}" -map "[vout]" -c:v libx264 -tune stillimage -pix_fmt yuv420p -movflags +faststart {{out_video}}`;
    }

    console.log('Submitting FFmpeg job for snap', snap.id);
    const ffmpegRes = await fetch(FFMPEG_API_URL, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${FFMPEG_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ffmpeg_command: ffmpegCmd,
        input_files: inputs,
        output_files: { out_video: 'snap_video.mp4' },
      }),
    });

    if (!ffmpegRes.ok) {
      const errText = await ffmpegRes.text();
      console.error('FFmpeg API error:', errText);
      // Fallback to images
      await prisma.snapProject.update({
        where: { id: snap.id },
        data: { status: 'ready', thumbnailUrl: s3ImageUrls[0], videoUrl: s3ImageUrls[0] },
      });
      return NextResponse.json({ success: true, fallback: true });
    }

    const ffmpegData = await ffmpegRes.json();
    const taskId = ffmpegData.task_id || ffmpegData.id;

    // Poll for completion
    let videoOutputUrl = '';
    for (let attempt = 0; attempt < 60; attempt++) {
      await new Promise(r => setTimeout(r, 5000));
      const statusRes = await fetch(`${FFMPEG_API_URL}/${taskId}`, {
        headers: { 'Authorization': `Bearer ${FFMPEG_API_KEY}` },
      });
      if (!statusRes.ok) continue;
      const statusData = await statusRes.json();
      
      if (statusData.status === 'completed' || statusData.status === 'done') {
        videoOutputUrl = statusData.output_files?.out_video || statusData.output_url || statusData.outputs?.out_video || '';
        break;
      }
      if (statusData.status === 'failed' || statusData.status === 'error') {
        console.error('FFmpeg task failed:', statusData);
        break;
      }
    }

    if (videoOutputUrl) {
      await prisma.snapProject.update({
        where: { id: snap.id },
        data: { status: 'ready', videoUrl: videoOutputUrl, thumbnailUrl: s3ImageUrls[0] },
      });
    } else {
      // Fallback to image
      await prisma.snapProject.update({
        where: { id: snap.id },
        data: { status: 'ready', thumbnailUrl: s3ImageUrls[0], videoUrl: s3ImageUrls[0] },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Snap generation error:', error);
    // Mark as failed
    try {
      await prisma.snapProject.update({
        where: { id: params.id },
        data: { status: 'pending' },
      });
    } catch { /* ignore */ }
    return NextResponse.json({ error: error.message || 'Generation failed' }, { status: 500 });
  }
}

/**
 * Flux 1.1 Pro Image Generation via Replicate API
 * 
 * Produces dramatically sharper, more realistic, and more cinematically
 * accurate images than general-purpose LLMs. Falls back to the default
 * Abacus AI image generation when REPLICATE_API_TOKEN is not set.
 */
import Replicate from 'replicate';
import { generatePresignedUploadUrl, getFileUrl } from './s3';

const LLM_API_URL = 'https://api.abacus.ai/v1/chat/completions';

/** Check whether Flux Pro is available (Replicate token configured) */
export function isFluxProAvailable(): boolean {
  return !!process.env.REPLICATE_API_TOKEN;
}

/**
 * Generate a cinematic image using Flux 1.1 Pro via Replicate.
 * Returns a publicly-accessible S3 URL of the generated image.
 */
export async function generateFluxProImage(
  prompt: string,
  projectId: string,
  sceneId: string,
): Promise<string> {
  const replicate = new Replicate({ auth: process.env.REPLICATE_API_TOKEN! });

  const output = await replicate.run('black-forest-labs/flux-1.1-pro', {
    input: {
      prompt,
      aspect_ratio: '16:9',
      output_format: 'webp',
      output_quality: 90,
      safety_tolerance: 2,
      prompt_upsampling: true,
    },
  });

  // Replicate returns a URL (or array of URLs)
  const imageUrl = Array.isArray(output) ? (output[0] as string) : (output as unknown as string);
  if (!imageUrl) throw new Error('Flux Pro returned no image URL');

  // Download and re-upload to our S3 bucket for persistence
  const res = await fetch(imageUrl);
  if (!res.ok) throw new Error(`Failed to download Flux image: ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());

  const { uploadUrl, cloud_storage_path } = await generatePresignedUploadUrl(
    `flux_${projectId}_${sceneId}.webp`,
    'image/webp',
    true,
  );

  await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': 'image/webp', 'Content-Disposition': 'attachment' },
    body: buffer,
  });

  return await getFileUrl(cloud_storage_path, true);
}

/**
 * Generate an image using the default Abacus AI LLM (gpt-5.1).
 * This is the existing behavior — extracted here for clean switching.
 */
export async function generateAbacusImage(
  prompt: string,
): Promise<{ imageUrl: string | null; base64?: boolean }> {
  const res = await fetch(LLM_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-5.1',
      modalities: ['image'],
      messages: [{ role: 'user', content: prompt }],
      image_config: { size: '1792x1024', quality: 'hd' },
    }),
  });

  if (!res.ok) throw new Error(`Image API ${res.status}`);
  const data = await res.json();

  let imageUrl = data?.choices?.[0]?.message?.image_urls?.[0] ?? null;
  if (!imageUrl) imageUrl = data?.choices?.[0]?.message?.images?.[0]?.image_url?.url ?? null;

  return { imageUrl, base64: imageUrl?.startsWith('data:') };
}

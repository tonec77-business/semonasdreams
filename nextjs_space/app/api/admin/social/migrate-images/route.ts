export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { generatePresignedUploadUrl, getFileUrl } from '@/lib/s3';

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return null;
  const user = await prisma.user.findUnique({ where: { email: session.user.email! } });
  if (!user || user.role !== 'admin') return null;
  return user;
}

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

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  try {
    const { postId } = await req.json();

    // If postId provided, migrate that specific post; otherwise migrate all
    const posts = postId
      ? await prisma.socialPost.findMany({ where: { id: postId, imageUrl: { not: null } } })
      : await prisma.socialPost.findMany({ where: { imageUrl: { not: null } } });

    let migratedCount = 0;

    for (const post of posts) {
      if (!post.imageUrl) continue;

      const urls = post.imageUrl.split(',');
      let changed = false;
      const newUrls: string[] = [];

      for (const url of urls) {
        const trimmed = url.trim();
        if (trimmed.startsWith('data:')) {
          try {
            const s3Url = await uploadBase64ToS3(trimmed, `migrate_${post.id}`);
            newUrls.push(s3Url);
            changed = true;
            migratedCount++;
          } catch (err) {
            console.error(`Failed to migrate image for post ${post.id}:`, err);
            newUrls.push(trimmed); // Keep original if migration fails
          }
        } else {
          newUrls.push(trimmed);
        }
      }

      if (changed) {
        await prisma.socialPost.update({
          where: { id: post.id },
          data: { imageUrl: newUrls.join(',') },
        });
      }
    }

    return NextResponse.json({
      success: true,
      postsProcessed: posts.length,
      imagesMigrated: migratedCount,
    });
  } catch (err) {
    console.error('Image migration error:', err);
    return NextResponse.json({ error: 'Migration failed' }, { status: 500 });
  }
}

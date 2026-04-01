export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return null;
  const user = await prisma.user.findUnique({ where: { email: session.user.email! } });
  if (!user || user.role !== 'admin') return null;
  return user;
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const posts = await prisma.socialPost.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  return NextResponse.json(posts);
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const body = await req.json();
  const post = await prisma.socialPost.create({
    data: {
      platform: body.platform || 'instagram',
      postType: body.postType || 'feed',
      caption: body.caption,
      hashtags: body.hashtags || null,
      imagePrompt: body.imagePrompt || null,
      imageUrl: body.imageUrl || null,
      status: body.status || 'draft',
      scheduledFor: body.scheduledFor ? new Date(body.scheduledFor) : null,
      notes: body.notes || null,
    },
  });
  return NextResponse.json(post);
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const body = await req.json();
  const { id, ...data } = body;
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  if (data.scheduledFor) data.scheduledFor = new Date(data.scheduledFor);
  if (data.postedAt) data.postedAt = new Date(data.postedAt);

  const post = await prisma.socialPost.update({ where: { id }, data });
  return NextResponse.json(post);
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  await prisma.socialPost.delete({ where: { id } });
  return NextResponse.json({ success: true });
}

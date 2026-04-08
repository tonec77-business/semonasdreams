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

export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');
  const platform = searchParams.get('platform');
  const audienceType = searchParams.get('audienceType');

  const where: Record<string, unknown> = {};
  if (status && status !== 'all') where.status = status;
  if (platform && platform !== 'all') where.platform = platform;
  if (audienceType && audienceType !== 'all') where.audienceType = audienceType;

  const contacts = await prisma.outreachContact.findMany({
    where,
    orderBy: { updatedAt: 'desc' },
  });

  // Stats
  const total = await prisma.outreachContact.count();
  const sent = await prisma.outreachContact.count({ where: { status: 'sent' } });
  const replied = await prisma.outreachContact.count({ where: { status: 'replied' } });
  const converted = await prisma.outreachContact.count({ where: { status: 'converted' } });
  const followUp = await prisma.outreachContact.count({ where: { status: 'follow_up' } });
  const noResponse = await prisma.outreachContact.count({ where: { status: 'no_response' } });

  return NextResponse.json({
    contacts,
    stats: { total, sent, replied, converted, followUp, noResponse },
  });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  try {
    const body = await req.json();
    const { name, handle, platform, audienceType, followerCount, notes, messageType, messageSent } = body;

    if (!name || !handle) {
      return NextResponse.json({ error: 'Name and handle are required' }, { status: 400 });
    }

    const contact = await prisma.outreachContact.create({
      data: {
        name,
        handle,
        platform: platform || 'instagram',
        audienceType: audienceType || 'book_lover',
        followerCount: followerCount ? parseInt(followerCount) : null,
        notes,
        messageType,
        messageSent,
        status: messageSent ? 'sent' : 'identified',
        sentAt: messageSent ? new Date() : null,
      },
    });

    return NextResponse.json({ contact });
  } catch (err) {
    console.error('Create outreach contact error:', err);
    return NextResponse.json({ error: 'Failed to create contact' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  try {
    const body = await req.json();
    const { id, ...updates } = body;

    if (!id) return NextResponse.json({ error: 'Missing contact id' }, { status: 400 });

    // Handle status transitions with timestamps
    if (updates.status === 'sent' && !updates.sentAt) updates.sentAt = new Date();
    if (updates.status === 'replied' && !updates.repliedAt) updates.repliedAt = new Date();
    if (updates.status === 'converted' && !updates.convertedAt) updates.convertedAt = new Date();
    if (updates.followerCount) updates.followerCount = parseInt(updates.followerCount);

    const contact = await prisma.outreachContact.update({
      where: { id },
      data: updates,
    });

    return NextResponse.json({ contact });
  } catch (err) {
    console.error('Update outreach contact error:', err);
    return NextResponse.json({ error: 'Failed to update contact' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  await prisma.outreachContact.delete({ where: { id } });
  return NextResponse.json({ success: true });
}

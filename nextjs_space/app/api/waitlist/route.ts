export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { sendNotificationEmail } from '@/lib/notifications';

export async function POST(req: NextRequest) {
  try {
    const { email, name, interest, source } = await req.json();

    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Check for duplicate
    const existing = await prisma.waitlist.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      // Silently succeed to avoid leaking info
      return NextResponse.json({ success: true, message: 'You are on the list!' });
    }

    await prisma.waitlist.create({
      data: {
        email: normalizedEmail,
        name: name?.trim() || null,
        interest: interest || 'author',
        source: source || 'early-access',
      },
    });

    // Notify admin
    const adminEmail = process.env.ADMIN_EMAIL || 'aclement@semonasdreams.com';
    const notifId = process.env.NOTIF_ID_EARLY_ACCESS_WAITLIST_SIGNUP;
    if (notifId) {
      sendNotificationEmail({
        notificationId: notifId,
        recipientEmail: adminEmail,
        subject: `New Waitlist Signup: ${normalizedEmail}`,
        htmlBody: `
          <div style="font-family: Georgia, serif; max-width: 500px;">
            <h2 style="color: #D4AF37;">New Early Access Request</h2>
            <p><strong>Email:</strong> ${normalizedEmail}</p>
            ${name ? `<p><strong>Name:</strong> ${name.trim()}</p>` : ''}
            <p><strong>Interest:</strong> ${interest || 'author'}</p>
            <p><strong>Source:</strong> ${source || 'early-access'}</p>
            <p style="color: #888; font-size: 12px;">From the Semona's Dreams waitlist</p>
          </div>
        `,
      }).catch(err => console.error('Waitlist notification failed:', err));
    }

    return NextResponse.json({ success: true, message: 'You are on the list!' });
  } catch (err) {
    console.error('Waitlist error:', err);
    return NextResponse.json({ error: 'Failed to join waitlist' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const detail = searchParams.get('detail') === 'true';
    
    if (detail) {
      // Return full list for admin
      const entries = await prisma.waitlist.findMany({
        orderBy: { createdAt: 'desc' },
        take: 500,
      });
      return NextResponse.json({ entries, count: entries.length });
    }
    
    const count = await prisma.waitlist.count();
    const bySource = await prisma.$queryRaw`
      SELECT source, COUNT(*)::int as count FROM "Waitlist" GROUP BY source
    ` as Array<{ source: string; count: number }>;
    return NextResponse.json({ count, bySource });
  } catch {
    return NextResponse.json({ count: 0, bySource: [] });
  }
}

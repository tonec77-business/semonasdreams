import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendNotificationEmail, onboardingDripEmail, reEngagementEmail } from '@/lib/notifications';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * POST /api/admin/drip-emails
 * Automated endpoint called by scheduled task to send:
 * 1. Onboarding drip emails (24h, 72h, 7d after signup) to users with 0 projects
 * 2. Re-engagement emails (14d+ inactive users with 0 projects)
 * 
 * Protected by CRON_SECRET header.
 */
export async function POST(req: Request) {
  try {
    // Verify authorization - accepts CRON_SECRET, ABACUSAI_API_KEY, or admin session
    const authHeader = req.headers.get('authorization');
    const validTokens = [process.env.CRON_SECRET, process.env.ABACUSAI_API_KEY].filter(Boolean);
    const tokenMatch = validTokens.some(token => authHeader === `Bearer ${token}`);
    if (!authHeader || !tokenMatch) {
      // Check if admin session as fallback
      const { getServerSession } = await import('next-auth');
      const { authOptions } = await import('@/lib/auth-options');
      const session = await getServerSession(authOptions);
      if (!session?.user || (session.user as any).role !== 'admin') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    }

    const now = new Date();
    const results = {
      drip24h: { sent: 0, users: [] as string[] },
      drip72h: { sent: 0, users: [] as string[] },
      drip7d: { sent: 0, users: [] as string[] },
      reEngagement: { sent: 0, users: [] as string[] },
    };

    const dripNotifId = process.env.NOTIF_ID_ONBOARDING_DRIP_EMAIL;
    const reEngageNotifId = process.env.NOTIF_ID_INACTIVE_USER_REENGAGEMENT;

    if (!dripNotifId && !reEngageNotifId) {
      return NextResponse.json({ error: 'No notification IDs configured' }, { status: 500 });
    }

    // Get all users with their project counts
    // We query users who signed up between specific windows
    const allUsers = await prisma.user.findMany({
      where: {
        role: { not: 'admin' },
        notifyEmail: true,
        email: { not: '' },
      },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        _count: { select: { projects: true } },
      },
    });

    for (const user of allUsers) {
      const hoursSinceSignup = (now.getTime() - user.createdAt.getTime()) / (1000 * 60 * 60);
      const hasProjects = user._count.projects > 0;
      const userName = user.name || 'there';

      // Skip users who already have projects — they're engaged
      if (hasProjects) continue;

      // 24-hour drip: users who signed up 22-26 hours ago
      if (dripNotifId && hoursSinceSignup >= 22 && hoursSinceSignup < 26) {
        const { subject, htmlBody } = onboardingDripEmail(userName, '24h');
        await sendNotificationEmail({
          notificationId: dripNotifId,
          recipientEmail: user.email,
          subject,
          htmlBody,
        });
        results.drip24h.sent++;
        results.drip24h.users.push(user.email);
      }

      // 72-hour drip: users who signed up 70-74 hours ago
      if (dripNotifId && hoursSinceSignup >= 70 && hoursSinceSignup < 74) {
        const { subject, htmlBody } = onboardingDripEmail(userName, '72h');
        await sendNotificationEmail({
          notificationId: dripNotifId,
          recipientEmail: user.email,
          subject,
          htmlBody,
        });
        results.drip72h.sent++;
        results.drip72h.users.push(user.email);
      }

      // 7-day drip: users who signed up 166-170 hours ago (~ 7 days)
      if (dripNotifId && hoursSinceSignup >= 166 && hoursSinceSignup < 170) {
        const { subject, htmlBody } = onboardingDripEmail(userName, '7d');
        await sendNotificationEmail({
          notificationId: dripNotifId,
          recipientEmail: user.email,
          subject,
          htmlBody,
        });
        results.drip7d.sent++;
        results.drip7d.users.push(user.email);
      }

      // Re-engagement: users who signed up 14-14.2 days ago (336-341 hours)
      // with 0 projects — send only once
      if (reEngageNotifId && hoursSinceSignup >= 336 && hoursSinceSignup < 341) {
        const { subject, htmlBody } = reEngagementEmail(userName);
        await sendNotificationEmail({
          notificationId: reEngageNotifId,
          recipientEmail: user.email,
          subject,
          htmlBody,
        });
        results.reEngagement.sent++;
        results.reEngagement.users.push(user.email);
      }
    }

    const totalSent = results.drip24h.sent + results.drip72h.sent + results.drip7d.sent + results.reEngagement.sent;

    console.log(`[Drip Emails] Processed ${allUsers.length} users, sent ${totalSent} emails:`, {
      '24h': results.drip24h.sent,
      '72h': results.drip72h.sent,
      '7d': results.drip7d.sent,
      'reEngagement': results.reEngagement.sent,
    });

    return NextResponse.json({
      success: true,
      totalProcessed: allUsers.length,
      totalSent,
      results,
    });
  } catch (error) {
    console.error('[Drip Emails] Error:', error);
    return NextResponse.json(
      { error: 'Failed to process drip emails' },
      { status: 500 }
    );
  }
}

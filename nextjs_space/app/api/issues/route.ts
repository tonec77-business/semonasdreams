import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { sendNotificationEmail } from '@/lib/notifications';

export const dynamic = 'force-dynamic';

const VALID_CATEGORIES = ['bug', 'feature', 'content', 'account', 'other'];
const CATEGORY_LABELS: Record<string, string> = {
  bug: '🐛 Bug / Error',
  feature: '💡 Feature Request',
  content: '📄 Content Issue',
  account: '👤 Account / Billing',
  other: '📝 Other',
};

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { category, subject, description, pageUrl, screenshotPath, browserInfo } = body;

    if (!subject?.trim() || !description?.trim()) {
      return NextResponse.json({ error: 'Subject and description are required' }, { status: 400 });
    }

    const safeCategory = VALID_CATEGORIES.includes(category) ? category : 'other';

    const report = await prisma.issueReport.create({
      data: {
        userId,
        category: safeCategory,
        subject: subject.trim().slice(0, 200),
        description: description.trim().slice(0, 5000),
        pageUrl: pageUrl?.slice(0, 500) || null,
        screenshotPath: screenshotPath || null,
        browserInfo: browserInfo?.slice(0, 1000) || null,
      },
    });

    console.log(`[IssueReport] New report ${report.id} from user ${userId}: ${subject}`);

    // Send admin notification (fire-and-forget)
    const notifId = process.env.NOTIF_ID_NEW_ISSUE_REPORT;
    if (notifId) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, email: true, subscriptionPlan: true },
      });
      const userName = user?.name || 'Unknown';
      const userEmail = user?.email || 'Unknown';
      const plan = user?.subscriptionPlan || 'dreamer';

      sendNotificationEmail({
        notificationId: notifId,
        recipientEmail: userEmail,
        subject: `🚨 New Issue Report: ${subject.trim().slice(0, 80)}`,
        htmlBody: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #1a1a2e, #0a0a0a); padding: 24px; border-radius: 12px; border: 1px solid #333;">
              <h2 style="color: #d4a853; margin: 0 0 16px;">🚨 New Issue Report</h2>
              <table style="width: 100%; border-collapse: collapse;">
                <tr><td style="color: #999; padding: 6px 12px 6px 0; vertical-align: top; white-space: nowrap;">From:</td><td style="color: #fff; padding: 6px 0;">${userName} (${userEmail})</td></tr>
                <tr><td style="color: #999; padding: 6px 12px 6px 0; vertical-align: top; white-space: nowrap;">Plan:</td><td style="color: #fff; padding: 6px 0;">${plan}</td></tr>
                <tr><td style="color: #999; padding: 6px 12px 6px 0; vertical-align: top; white-space: nowrap;">Category:</td><td style="color: #fff; padding: 6px 0;">${CATEGORY_LABELS[safeCategory] || safeCategory}</td></tr>
                <tr><td style="color: #999; padding: 6px 12px 6px 0; vertical-align: top; white-space: nowrap;">Subject:</td><td style="color: #fff; padding: 6px 0; font-weight: bold;">${subject.trim()}</td></tr>
                <tr><td style="color: #999; padding: 6px 12px 6px 0; vertical-align: top; white-space: nowrap;">Page:</td><td style="color: #fff; padding: 6px 0;">${pageUrl || 'N/A'}</td></tr>
                <tr><td style="color: #999; padding: 6px 12px 6px 0; vertical-align: top; white-space: nowrap;">Description:</td><td style="color: #fff; padding: 6px 0;">${description.trim().slice(0, 2000)}</td></tr>
                ${screenshotPath ? '<tr><td style="color: #999; padding: 6px 12px 6px 0;">Screenshot:</td><td style="color: #d4a853; padding: 6px 0;">📎 Attached (view in admin dashboard)</td></tr>' : ''}
              </table>
              <div style="margin-top: 16px; padding-top: 16px; border-top: 1px solid #333;">
                <a href="${process.env.NEXTAUTH_URL || 'https://semonasdreams.abacusai.app'}/admin/users" style="color: #d4a853; text-decoration: none;">→ View in Admin Dashboard</a>
              </div>
            </div>
          </div>
        `,
      }).catch(() => {});
    }

    return NextResponse.json({ success: true, id: report.id });
  } catch (error) {
    console.error('Issue report error:', error);
    return NextResponse.json({ error: 'Failed to submit report' }, { status: 500 });
  }
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const reports = await prisma.issueReport.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return NextResponse.json(reports);
  } catch (error) {
    console.error('Fetch issues error:', error);
    return NextResponse.json({ error: 'Failed to fetch reports' }, { status: 500 });
  }
}

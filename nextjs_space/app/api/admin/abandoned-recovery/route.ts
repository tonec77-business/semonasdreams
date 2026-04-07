import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendNotificationEmail } from '@/lib/notifications';

export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/abandoned-recovery
 * Finds projects that are still in 'draft' status, have no videoUrl,
 * and were created 24-72 hours ago. Sends a recovery email to each user.
 * Called by scheduled task.
 */
export async function POST(req: Request) {
  // Verify admin token or cron secret
  const authHeader = req.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET || process.env.ABACUSAI_API_KEY;
  if (!authHeader || !authHeader.includes(cronSecret || '__never__')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const notifId = process.env.NOTIF_ID_ABANDONED_PROJECT_RECOVERY;
  if (!notifId) {
    return NextResponse.json({ error: 'Notification ID not configured' }, { status: 500 });
  }

  const now = new Date();
  const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const seventyTwoHoursAgo = new Date(now.getTime() - 72 * 60 * 60 * 1000);

  try {
    // Find abandoned draft projects (created 24-72h ago, never generated)
    const abandonedProjects = await prisma.project.findMany({
      where: {
        status: 'draft',
        videoUrl: null,
        createdAt: {
          gte: seventyTwoHoursAgo,
          lte: twentyFourHoursAgo,
        },
      },
      include: {
        user: { select: { id: true, email: true, name: true } },
        book: { select: { title: true, author: true } },
      },
      take: 50, // Limit batch size
    });

    if (abandonedProjects.length === 0) {
      return NextResponse.json({ sent: 0, message: 'No abandoned projects found' });
    }

    // Group by user to avoid sending multiple emails
    const userProjects = new Map<string, {
      email: string;
      name: string;
      projects: { id: string; title: string; bookTitle: string; bookAuthor: string; chapterTitle: string }[];
    }>();

    for (const p of abandonedProjects) {
      if (!p.user?.email) continue;
      // Skip test/admin accounts
      if (['john@doe.com', 'author@semonasdreams.com'].includes(p.user.email)) continue;
      
      const existing = userProjects.get(p.user.id);
      const projInfo = {
        id: p.id,
        title: p.title,
        bookTitle: p.book?.title || 'Unknown',
        bookAuthor: p.book?.author || 'Unknown',
        chapterTitle: p.chapterTitle,
      };
      if (existing) {
        existing.projects.push(projInfo);
      } else {
        userProjects.set(p.user.id, {
          email: p.user.email,
          name: p.user.name || 'there',
          projects: [projInfo],
        });
      }
    }

    const siteUrl = process.env.NEXTAUTH_URL || 'https://semonasdreams.com';
    let sentCount = 0;

    for (const [, userData] of userProjects) {
      const projectCards = userData.projects.map(p => `
        <div style="background:#1a1a1a;border:1px solid #333;border-radius:12px;padding:20px;margin-bottom:12px;">
          <div style="font-size:16px;font-weight:bold;color:#fff;margin-bottom:4px;">🎬 ${escapeHtml(p.title)}</div>
          <div style="font-size:13px;color:#aaa;margin-bottom:12px;">${escapeHtml(p.bookTitle)} by ${escapeHtml(p.bookAuthor)} · ${escapeHtml(p.chapterTitle)}</div>
          <a href="${siteUrl}/projects/${p.id}" style="display:inline-block;padding:10px 24px;background:linear-gradient(135deg,#D4AF37,#b8941f);color:#000;font-weight:bold;text-decoration:none;border-radius:8px;font-size:14px;">Continue Creating →</a>
        </div>
      `).join('');

      const htmlBody = `
        <div style="font-family:'Georgia',serif;max-width:600px;margin:0 auto;background:#0a0a0a;color:#f5f5f5;border-radius:12px;overflow:hidden;">
          <div style="background:linear-gradient(135deg,#D4AF37,#b8941f);padding:24px 32px;text-align:center;">
            <h1 style="margin:0;color:#000;font-size:22px;letter-spacing:1px;">✨ Your Movie Awaits</h1>
          </div>
          <div style="padding:32px;">
            <p style="font-size:16px;color:#f5f5f5;margin-bottom:8px;">Hi ${escapeHtml(userData.name)},</p>
            <p style="font-size:14px;color:#ccc;line-height:1.6;margin-bottom:24px;">
              You started creating ${userData.projects.length > 1 ? 'some amazing movies' : 'an amazing movie'} on Semona's Dreams but didn't finish generating ${userData.projects.length > 1 ? 'them' : 'it'} yet. Your creative vision is just one click away from becoming reality!
            </p>
            ${projectCards}
            <div style="margin-top:24px;padding:16px;background:linear-gradient(135deg,#1a1020,#0a1a0a);border:1px solid #D4AF37;border-radius:8px;text-align:center;">
              <p style="color:#D4AF37;font-size:13px;margin:0;font-weight:bold;">💡 Did you know?</p>
              <p style="color:#ccc;font-size:12px;margin:4px 0 0;">Most videos generate in under 3 minutes. Your story deserves to be seen!</p>
            </div>
            <div style="margin-top:32px;padding-top:16px;border-top:1px solid #222;text-align:center;">
              <p style="color:#666;font-size:11px;margin:0;">Semona's Dreams · Turn Books into Movies with AI</p>
            </div>
          </div>
        </div>
      `;

      await sendNotificationEmail({
        notificationId: notifId,
        recipientEmail: userData.email,
        subject: `🎬 Your movie is waiting — finish creating "${userData.projects[0].bookTitle}"`,
        htmlBody,
      });
      sentCount++;
    }

    return NextResponse.json({ sent: sentCount, abandoned: abandonedProjects.length });
  } catch (err) {
    console.error('[Abandoned Recovery] Error:', err);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

function escapeHtml(str: string) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

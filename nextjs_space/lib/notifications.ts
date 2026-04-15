/**
 * Email notification helper for Semona's Dreams
 */

const NOTIFICATION_API = 'https://apps.abacus.ai/api/sendNotificationEmail';

function getSenderInfo() {
  const appUrl = process.env.NEXTAUTH_URL || '';
  let hostname = 'semonasdreams.abacusai.app';
  try {
    hostname = new URL(appUrl).hostname;
  } catch {}
  return {
    sender_email: `noreply@${hostname}`,
    sender_alias: "Semona's Dreams",
  };
}

export async function sendNotificationEmail(opts: {
  notificationId: string;
  recipientEmail: string;
  subject: string;
  htmlBody: string;
}) {
  try {
    const { sender_email, sender_alias } = getSenderInfo();
    const res = await fetch(NOTIFICATION_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deployment_token: process.env.ABACUSAI_API_KEY,
        app_id: process.env.WEB_APP_ID,
        notification_id: opts.notificationId,
        subject: opts.subject,
        body: opts.htmlBody,
        is_html: true,
        recipient_email: opts.recipientEmail,
        sender_email,
        sender_alias,
      }),
    });
    const result = await res.json();
    if (!result.success && !result.notification_disabled) {
      console.error('[Notification] Send failed:', result.message);
    }
  } catch (err) {
    console.error('[Notification] Error sending email:', err);
  }
}

// ── Styled email templates ──────────────────────────────

const BRAND_GOLD = '#D4AF37';
const BRAND_BLACK = '#0a0a0a';

function emailWrapper(content: string) {
  return `
    <div style="font-family: 'Georgia', serif; max-width: 600px; margin: 0 auto; background: ${BRAND_BLACK}; color: #f5f5f5; border-radius: 12px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, ${BRAND_GOLD}, #b8941f); padding: 24px 32px; text-align: center;">
        <h1 style="margin: 0; color: ${BRAND_BLACK}; font-size: 24px; letter-spacing: 1px;">✨ Semona's Dreams</h1>
      </div>
      <div style="padding: 32px;">
        ${content}
      </div>
      <div style="padding: 16px 32px; text-align: center; border-top: 1px solid #333; color: #888; font-size: 12px;">
        Semona's Dreams — Where Stories Become Cinema
      </div>
    </div>
  `;
}

export function videoCompleteEmail(projectTitle: string, videoUrl: string) {
  return {
    subject: `🎬 Your video is ready: ${projectTitle}`,
    htmlBody: emailWrapper(`
      <h2 style="color: ${BRAND_GOLD}; margin-top: 0;">Your Video is Ready!</h2>
      <p style="line-height: 1.6;">Great news — your book-to-movie video for <strong style="color: ${BRAND_GOLD};">${projectTitle}</strong> has finished generating.</p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="${process.env.NEXTAUTH_URL || 'https://semonasdreams.abacusai.app'}/dashboard" style="display: inline-block; background: linear-gradient(135deg, ${BRAND_GOLD}, #b8941f); color: ${BRAND_BLACK}; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px;">View Your Video →</a>
      </div>
      <p style="color: #aaa; font-size: 14px;">Log in to your dashboard to watch, download, or share your creation.</p>
    `),
  };
}

export function videoFailedEmail(projectTitle: string, errorMessage: string) {
  return {
    subject: `⚠️ Video generation issue: ${projectTitle}`,
    htmlBody: emailWrapper(`
      <h2 style="color: ${BRAND_GOLD}; margin-top: 0;">Generation Encountered an Issue</h2>
      <p style="line-height: 1.6;">We ran into a problem while generating the video for <strong style="color: ${BRAND_GOLD};">${projectTitle}</strong>.</p>
      <div style="background: #1a1a1a; border-left: 4px solid #e74c3c; padding: 12px 16px; border-radius: 4px; margin: 16px 0;">
        <p style="margin: 0; color: #ccc; font-size: 14px;">${errorMessage}</p>
      </div>
      <p style="line-height: 1.6;">Don't worry — you can try regenerating from your dashboard. If the issue persists, our team is here to help.</p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="${process.env.NEXTAUTH_URL || 'https://semonasdreams.abacusai.app'}/dashboard" style="display: inline-block; background: linear-gradient(135deg, ${BRAND_GOLD}, #b8941f); color: ${BRAND_BLACK}; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px;">Go to Dashboard →</a>
      </div>
    `),
  };
}

// ── SMS via Twilio ──────────────────────────────

function getTwilioCredentials() {
  return {
    accountSid: process.env.TWILIO_ACCOUNT_SID || '',
    authToken: process.env.TWILIO_AUTH_TOKEN || '',
    fromPhone: process.env.TWILIO_PHONE_NUMBER || '',
  };
}

export async function sendSms(toPhone: string, message: string) {
  try {
    const { accountSid, authToken, fromPhone } = getTwilioCredentials();
    if (!accountSid || !authToken || !fromPhone) {
      console.error('[SMS] Twilio credentials not configured');
      return;
    }
    // Format phone numbers
    const from = fromPhone.startsWith('+') ? fromPhone : `+1${fromPhone}`;
    const to = toPhone.startsWith('+') ? toPhone : `+1${toPhone.replace(/\D/g, '')}`;

    const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
    const body = new URLSearchParams({ To: to, From: from, Body: message });
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': 'Basic ' + Buffer.from(`${accountSid}:${authToken}`).toString('base64'),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });
    const result = await res.json();
    if (result.error_code) {
      console.error('[SMS] Twilio error:', result.message);
    }
  } catch (err) {
    console.error('[SMS] Error sending:', err);
  }
}

// ── Unified notification dispatcher ─────────────────

export async function notifyUserProjectComplete(opts: {
  userId: string;
  projectTitle: string;
  videoUrl?: string;
}) {
  const { prisma: db } = await import('@/lib/prisma');
  const user = await db.user.findUnique({
    where: { id: opts.userId },
    select: { email: true, phoneNumber: true, notifyEmail: true, notifySms: true, name: true },
  });
  if (!user) return;

  // Email notification
  if (user.notifyEmail && user.email) {
    const { subject, htmlBody } = videoCompleteEmail(opts.projectTitle, opts.videoUrl || '');
    await sendNotificationEmail({
      notificationId: process.env.NOTIF_ID_MOVIE_PROJECT_COMPLETE || '',
      recipientEmail: user.email,
      subject,
      htmlBody,
    });
  }

  // SMS notification
  if (user.notifySms && user.phoneNumber) {
    const siteUrl = process.env.NEXTAUTH_URL || 'https://semonasdreams.abacusai.app';
    await sendSms(
      user.phoneNumber,
      `🎬 Semona's Dreams: Your movie "${opts.projectTitle}" is ready! View it at ${siteUrl}/dashboard`
    );
  }
}

export function newSignupEmail(userName: string, userEmail: string) {
  return {
    subject: `🎉 New signup: ${userName}`,
    htmlBody: emailWrapper(`
      <h2 style="color: ${BRAND_GOLD}; margin-top: 0;">New User Signup!</h2>
      <div style="background: #1a1a1a; padding: 16px 20px; border-radius: 8px; margin: 16px 0;">
        <p style="margin: 8px 0;"><strong style="color: ${BRAND_GOLD};">Name:</strong> ${userName}</p>
        <p style="margin: 8px 0;"><strong style="color: ${BRAND_GOLD};">Email:</strong> <a href="mailto:${userEmail}" style="color: #7cb3ff;">${userEmail}</a></p>
        <p style="margin: 8px 0;"><strong style="color: ${BRAND_GOLD};">Time:</strong> ${new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles' })}</p>
      </div>
    `),
  };
}

export function newAuthorSignupEmail(authorName: string, authorEmail: string) {
  return {
    subject: `✍️ New Author Signup: ${authorName}`,
    htmlBody: emailWrapper(`
      <h2 style="color: ${BRAND_GOLD}; margin-top: 0;">New Author Joined!</h2>
      <p style="line-height: 1.6;">A new author has signed up on Semona's Dreams.</p>
      <div style="background: #1a1a1a; padding: 16px 20px; border-radius: 8px; margin: 16px 0;">
        <p style="margin: 8px 0;"><strong style="color: ${BRAND_GOLD};">Name:</strong> ${authorName}</p>
        <p style="margin: 8px 0;"><strong style="color: ${BRAND_GOLD};">Email:</strong> <a href="mailto:${authorEmail}" style="color: #7cb3ff;">${authorEmail}</a></p>
        <p style="margin: 8px 0;"><strong style="color: ${BRAND_GOLD};">Signed Up:</strong> ${new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles' })}</p>
      </div>
      <p style="color: #aaa; font-size: 14px;">Head to the admin panel to review and manage this author's account.</p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="${process.env.NEXTAUTH_URL || 'https://semonasdreams.abacusai.app'}/admin/users" style="display: inline-block; background: linear-gradient(135deg, ${BRAND_GOLD}, #b8941f); color: ${BRAND_BLACK}; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px;">View Authors →</a>
      </div>
    `),
  };
}

export function authorBookUploadEmail(authorName: string, authorEmail: string, bookTitle: string, genre?: string, totalChapters?: number) {
  return {
    subject: `📚 New Book Upload: "${bookTitle}" by ${authorName}`,
    htmlBody: emailWrapper(`
      <h2 style="color: ${BRAND_GOLD}; margin-top: 0;">New Book Uploaded!</h2>
      <p style="line-height: 1.6;">An author has uploaded a new book to Semona's Dreams.</p>
      <div style="background: #1a1a1a; padding: 16px 20px; border-radius: 8px; margin: 16px 0;">
        <p style="margin: 8px 0;"><strong style="color: ${BRAND_GOLD};">Book Title:</strong> ${bookTitle}</p>
        <p style="margin: 8px 0;"><strong style="color: ${BRAND_GOLD};">Author:</strong> ${authorName} (<a href="mailto:${authorEmail}" style="color: #7cb3ff;">${authorEmail}</a>)</p>
        ${genre ? `<p style="margin: 8px 0;"><strong style="color: ${BRAND_GOLD};">Genre:</strong> ${genre}</p>` : ''}
        ${totalChapters ? `<p style="margin: 8px 0;"><strong style="color: ${BRAND_GOLD};">Chapters:</strong> ${totalChapters}</p>` : ''}
        <p style="margin: 8px 0;"><strong style="color: ${BRAND_GOLD};">Uploaded:</strong> ${new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles' })}</p>
      </div>
      <p style="color: #aaa; font-size: 14px;">This book is now available for readers to create cinematic videos from.</p>
    `),
  };
}

/**
 * Welcome email sent to new users immediately after signup
 */
export function welcomeEmail(userName: string) {
  const siteUrl = process.env.NEXTAUTH_URL || 'https://semonasdreams.com';
  const firstName = userName.split(' ')[0] || 'there';
  return {
    subject: `Welcome to Semona's Dreams, ${firstName}! 🎬`,
    htmlBody: emailWrapper(`
      <h2 style="color: ${BRAND_GOLD}; margin-top: 0;">Welcome, ${firstName}!</h2>
      <p style="line-height: 1.8; font-size: 16px;">You just joined something special — a place where your favorite books become cinematic movies, powered by AI.</p>
      
      <div style="background: linear-gradient(135deg, rgba(212,175,55,0.1), rgba(212,175,55,0.05)); border: 1px solid rgba(212,175,55,0.2); border-radius: 12px; padding: 24px; margin: 24px 0;">
        <h3 style="color: ${BRAND_GOLD}; margin-top: 0; font-size: 18px;">Here's how to create your first movie:</h3>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 12px 0; vertical-align: top; width: 40px;">
              <span style="background: ${BRAND_GOLD}; color: ${BRAND_BLACK}; font-weight: bold; width: 28px; height: 28px; border-radius: 50%; display: inline-block; text-align: center; line-height: 28px; font-size: 14px;">1</span>
            </td>
            <td style="padding: 12px 0; padding-left: 12px;">
              <strong style="color: white;">Pick a Book</strong><br/>
              <span style="color: #aaa; font-size: 14px;">Browse our free Site Library of classic literature, or upload your own.</span>
            </td>
          </tr>
          <tr>
            <td style="padding: 12px 0; vertical-align: top;">
              <span style="background: ${BRAND_GOLD}; color: ${BRAND_BLACK}; font-weight: bold; width: 28px; height: 28px; border-radius: 50%; display: inline-block; text-align: center; line-height: 28px; font-size: 14px;">2</span>
            </td>
            <td style="padding: 12px 0; padding-left: 12px;">
              <strong style="color: white;">Customize Your Scene</strong><br/>
              <span style="color: #aaa; font-size: 14px;">Choose a chapter, pick a voice style, and select your visual aesthetic.</span>
            </td>
          </tr>
          <tr>
            <td style="padding: 12px 0; vertical-align: top;">
              <span style="background: ${BRAND_GOLD}; color: ${BRAND_BLACK}; font-weight: bold; width: 28px; height: 28px; border-radius: 50%; display: inline-block; text-align: center; line-height: 28px; font-size: 14px;">3</span>
            </td>
            <td style="padding: 12px 0; padding-left: 12px;">
              <strong style="color: white;">Watch the Magic</strong><br/>
              <span style="color: #aaa; font-size: 14px;">Our AI generates cinematic illustrations, narration, and motion — transforming pages into cinema.</span>
            </td>
          </tr>
        </table>
      </div>

      <div style="text-align: center; margin: 32px 0;">
        <a href="${siteUrl}/site-library" style="display: inline-block; background: linear-gradient(135deg, ${BRAND_GOLD}, #b8941f); color: ${BRAND_BLACK}; padding: 16px 40px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px; letter-spacing: 0.5px;">Browse Free Books →</a>
      </div>

      <p style="color: #888; font-size: 14px; line-height: 1.6; text-align: center;">
        Want to see what others have created? <a href="${siteUrl}/showcase" style="color: ${BRAND_GOLD}; text-decoration: none;">Check out the Showcase</a>
      </p>
    `),
  };
}

/**
 * Send welcome email to new users
 */
export async function sendWelcomeEmail(userName: string, userEmail: string) {
  const notifId = process.env.NOTIF_ID_WELCOME_EMAIL;
  if (!notifId) return;
  const { subject, htmlBody } = welcomeEmail(userName);
  await sendNotificationEmail({
    notificationId: notifId,
    recipientEmail: userEmail,
    subject,
    htmlBody,
  });
}

/**
 * Send admin notification when a new author signs up
 */
export async function notifyAdminNewAuthor(authorName: string, authorEmail: string) {
  const notifId = process.env.NOTIF_ID_NEW_AUTHOR_SIGNUP;
  if (!notifId) return;
  const { subject, htmlBody } = newAuthorSignupEmail(authorName, authorEmail);
  await sendNotificationEmail({
    notificationId: notifId,
    recipientEmail: 'aclement@semonasdreams.com',
    subject,
    htmlBody,
  });
}

/**
 * Send admin notification when an author uploads a book
 */
export async function notifyAdminBookUpload(authorName: string, authorEmail: string, bookTitle: string, genre?: string, totalChapters?: number) {
  const notifId = process.env.NOTIF_ID_AUTHOR_BOOK_UPLOAD;
  if (!notifId) return;
  const { subject, htmlBody } = authorBookUploadEmail(authorName, authorEmail, bookTitle, genre, totalChapters);
  await sendNotificationEmail({
    notificationId: notifId,
    recipientEmail: 'aclement@semonasdreams.com',
    subject,
    htmlBody,
  });
}


/**
 * Send daily social media tasks email to admin
 */
export async function sendDailySocialEmail(tasks: Array<{ title: string; description: string; category: string; priority: string }>, posts: Array<{ caption: string; postType: string; hashtags?: string; platform?: string }>) {
  const notifId = process.env.NOTIF_ID_DAILY_SOCIAL_MEDIA_TASKS;
  if (!notifId) return;

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const priorityEmoji: Record<string, string> = { high: '🔴', medium: '🟡', low: '🟢' };
  const categoryEmoji: Record<string, string> = { engagement: '💬', posting: '📤', growth: '📈', analytics: '📊' };

  const taskRows = tasks.map(t =>
    `<tr>
      <td style="padding:10px 12px;border-bottom:1px solid #222;color:#e0e0e0;font-size:14px;">
        ${priorityEmoji[t.priority] || '🟡'} ${categoryEmoji[t.category] || '📋'} <strong>${t.title}</strong>
        <br/><span style="color:#999;font-size:12px;">${t.description}</span>
      </td>
    </tr>`
  ).join('');

  const platformEmoji: Record<string, string> = { instagram: '📸', tiktok: '🎵', linkedin: '💼' };
  const platformLabel: Record<string, string> = { instagram: 'Instagram', tiktok: 'TikTok', linkedin: 'LinkedIn' };
  const postCards = posts.slice(0, 5).map(p => {
    const pf = p.platform || 'instagram';
    const pfColor = pf === 'tiktok' ? '#00f2ea' : '#d4a574';
    return `<div style="background:#1a1a1a;border:1px solid #333;border-radius:8px;padding:16px;margin-bottom:12px;">
      <div style="font-size:11px;text-transform:uppercase;margin-bottom:6px;">
        <span style="color:${pfColor};">${platformEmoji[pf] || '📸'} ${platformLabel[pf] || pf}</span>
        <span style="color:#888;"> · ${p.postType}</span>
      </div>
      <p style="color:#e0e0e0;font-size:13px;line-height:1.5;margin:0 0 8px;">${p.caption.slice(0, 300)}${p.caption.length > 300 ? '...' : ''}</p>
      ${p.hashtags ? `<p style="color:#6b8afd;font-size:11px;margin:0;">${p.hashtags.slice(0, 200)}</p>` : ''}
    </div>`;
  }).join('');

  const htmlBody = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#0a0a0a;color:#fff;padding:32px;max-width:600px;margin:0 auto;">
      <div style="text-align:center;margin-bottom:24px;">
        <h1 style="color:#d4a574;font-size:22px;margin:0;">📱 Daily Social Media Playbook</h1>
        <p style="color:#888;font-size:13px;margin:4px 0 0;">${today}</p>
      </div>

      <h2 style="color:#d4a574;font-size:16px;border-bottom:1px solid #333;padding-bottom:8px;">✅ Today's To-Do List</h2>
      <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
        ${taskRows || '<tr><td style="padding:12px;color:#666;">No tasks today</td></tr>'}
      </table>

      ${posts.length > 0 ? `
        <h2 style="color:#d4a574;font-size:16px;border-bottom:1px solid #333;padding-bottom:8px;">📝 Ready-to-Post Content</h2>
        ${postCards}
        <p style="color:#888;font-size:12px;text-align:center;">Full posts available in your <a href="https://semonasdreams.com/admin/social" style="color:#d4a574;">Social Media Hub</a></p>
      ` : ''}

      <div style="margin-top:32px;padding-top:16px;border-top:1px solid #222;text-align:center;">
        <p style="color:#666;font-size:11px;margin:0;">Semona's Dreams \u2022 Social Media Autopilot</p>
      </div>
    </div>
  `;

  // Send to both Antonio and Semona
  const socialRecipients = ['aclement@semonasdreams.com', 'semomo31@yahoo.com'];
  await Promise.all(
    socialRecipients.map(email =>
      sendNotificationEmail({
        notificationId: notifId,
        recipientEmail: email,
        subject: `📱 Your Daily Social Playbook \u2013 ${today}`,
        htmlBody,
      })
    )
  );
}


// ── Onboarding Drip Emails ────────────────────────────

export function onboardingDripEmail(userName: string, stage: '24h' | '72h' | '7d') {
  const siteUrl = process.env.NEXTAUTH_URL || 'https://semonasdreams.com';
  const firstName = userName.split(' ')[0] || 'there';

  const emails = {
    '24h': {
      subject: `${firstName}, your first movie is waiting 🎬`,
      htmlBody: emailWrapper(`
        <h2 style="color: ${BRAND_GOLD}; margin-top: 0;">Your Story Deserves a Cinematic Debut</h2>
        <p style="line-height: 1.8; font-size: 16px;">Hey ${firstName} — you signed up yesterday, and we're excited to have you here.</p>
        <p style="line-height: 1.8; font-size: 16px;">Did you know you can turn a classic book into a movie in just a few clicks? Here are some favorites our users love:</p>
        
        <div style="margin: 24px 0;">
          <div style="display: flex; margin-bottom: 12px;">
            <div style="background: #1a1a1a; border: 1px solid #333; border-radius: 8px; padding: 14px 18px; flex: 1;">
              <strong style="color: ${BRAND_GOLD};">🏰 Dracula</strong> — <span style="color: #ccc;">Dark, atmospheric, gothic cinema</span>
            </div>
          </div>
          <div style="display: flex; margin-bottom: 12px;">
            <div style="background: #1a1a1a; border: 1px solid #333; border-radius: 8px; padding: 14px 18px; flex: 1;">
              <strong style="color: ${BRAND_GOLD};">💛 Pride & Prejudice</strong> — <span style="color: #ccc;">Elegant period drama visuals</span>
            </div>
          </div>
          <div style="display: flex;">
            <div style="background: #1a1a1a; border: 1px solid #333; border-radius: 8px; padding: 14px 18px; flex: 1;">
              <strong style="color: ${BRAND_GOLD};">🧪 Frankenstein</strong> — <span style="color: #ccc;">Moody, haunting masterpiece</span>
            </div>
          </div>
        </div>

        <div style="text-align: center; margin: 32px 0;">
          <a href="${siteUrl}/site-library" style="display: inline-block; background: linear-gradient(135deg, ${BRAND_GOLD}, #b8941f); color: ${BRAND_BLACK}; padding: 16px 40px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px;">Browse the Library →</a>
        </div>

        <p style="color: #888; font-size: 14px; text-align: center;">Pick any book. Your AI movie director takes it from there.</p>
      `),
    },
    '72h': {
      subject: `See what others created on Semona's Dreams 👀`,
      htmlBody: emailWrapper(`
        <h2 style="color: ${BRAND_GOLD}; margin-top: 0;">The Showcase is Live</h2>
        <p style="line-height: 1.8; font-size: 16px;">Hey ${firstName} — want to see what's possible?</p>
        <p style="line-height: 1.8; font-size: 16px;">Our <strong style="color: ${BRAND_GOLD};">Showcase</strong> features cinematic book adaptations created by real users. Watch AI-generated movies from Edgar Allan Poe, Washington Irving, and more.</p>

        <div style="background: linear-gradient(135deg, rgba(212,175,55,0.1), rgba(212,175,55,0.05)); border: 1px solid rgba(212,175,55,0.2); border-radius: 12px; padding: 24px; margin: 24px 0; text-align: center;">
          <p style="color: ${BRAND_GOLD}; font-size: 18px; font-weight: bold; margin: 0 0 8px;">🎥 Featured: "The Fall of the House of Usher"</p>
          <p style="color: #ccc; font-size: 14px; margin: 0;">A haunting visual journey through Poe's gothic masterpiece — every scene generated by AI.</p>
        </div>

        <div style="text-align: center; margin: 32px 0;">
          <a href="${siteUrl}/showcase" style="display: inline-block; background: linear-gradient(135deg, ${BRAND_GOLD}, #b8941f); color: ${BRAND_BLACK}; padding: 16px 40px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px;">Watch the Showcase →</a>
        </div>

        <p style="color: #888; font-size: 14px; text-align: center;">Inspired? Create your own — it only takes a few minutes.</p>
      `),
    },
    '7d': {
      subject: `Your free movie is still waiting, ${firstName} ✨`,
      htmlBody: emailWrapper(`
        <h2 style="color: ${BRAND_GOLD}; margin-top: 0;">One Week In — Time to Dream</h2>
        <p style="line-height: 1.8; font-size: 16px;">Hey ${firstName}, it's been a week since you joined Semona's Dreams, and we haven't seen your first creation yet.</p>
        <p style="line-height: 1.8; font-size: 16px;">We get it — life gets busy. But here's the thing: creating your first movie takes <strong style="color: ${BRAND_GOLD};">less than 5 minutes</strong>.</p>

        <div style="background: #1a1a1a; border-radius: 12px; padding: 24px; margin: 24px 0;">
          <h3 style="color: ${BRAND_GOLD}; margin-top: 0; font-size: 16px;">The quickest path to your first movie:</h3>
          <p style="color: #ccc; font-size: 14px; line-height: 1.8; margin: 0;">
            1️⃣ Go to <a href="${siteUrl}/site-library" style="color: ${BRAND_GOLD}; text-decoration: none;">Site Library</a><br/>
            2️⃣ Pick any book (we recommend starting with a short story)<br/>
            3️⃣ Add it to your library, then hit "Create Project"<br/>
            4️⃣ Select a chapter and click Generate — that's it!
          </p>
        </div>

        <div style="text-align: center; margin: 32px 0;">
          <a href="${siteUrl}/dashboard" style="display: inline-block; background: linear-gradient(135deg, ${BRAND_GOLD}, #b8941f); color: ${BRAND_BLACK}; padding: 16px 40px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px;">Go to My Dashboard →</a>
        </div>

        <p style="color: #888; font-size: 14px; text-align: center;">Your cinematic dreams are just a few clicks away. We'll be here when you're ready. ✨</p>
      `),
    },
  };

  return emails[stage];
}

export function reEngagementEmail(userName: string) {
  const siteUrl = process.env.NEXTAUTH_URL || 'https://semonasdreams.com';
  const firstName = userName.split(' ')[0] || 'there';

  return {
    subject: `We miss you, ${firstName} — your books are waiting 📚`,
    htmlBody: emailWrapper(`
      <h2 style="color: ${BRAND_GOLD}; margin-top: 0;">Your Books Miss You</h2>
      <p style="line-height: 1.8; font-size: 16px;">Hey ${firstName}, it's been a while since you visited Semona's Dreams.</p>
      <p style="line-height: 1.8; font-size: 16px;">While you were away, we've been busy. Here's what's new:</p>
      
      <div style="margin: 24px 0;">
        <div style="background: #1a1a1a; border-left: 3px solid ${BRAND_GOLD}; padding: 14px 18px; border-radius: 0 8px 8px 0; margin-bottom: 12px;">
          <strong style="color: white;">🎬 Full Motion Video</strong><br/>
          <span style="color: #aaa; font-size: 14px;">AI-powered cinematic scenes with real movement — not just slideshows</span>
        </div>
        <div style="background: #1a1a1a; border-left: 3px solid ${BRAND_GOLD}; padding: 14px 18px; border-radius: 0 8px 8px 0; margin-bottom: 12px;">
          <strong style="color: white;">📚 400+ Classic Books</strong><br/>
          <span style="color: #aaa; font-size: 14px;">Our free library keeps growing — Dracula, Jane Eyre, Gatsby & more</span>
        </div>
        <div style="background: #1a1a1a; border-left: 3px solid ${BRAND_GOLD}; padding: 14px 18px; border-radius: 0 8px 8px 0;">
          <strong style="color: white;">🎙️ Premium Voices</strong><br/>
          <span style="color: #aaa; font-size: 14px;">New narration styles for deeper, more immersive storytelling</span>
        </div>
      </div>

      <div style="text-align: center; margin: 32px 0;">
        <a href="${siteUrl}/site-library" style="display: inline-block; background: linear-gradient(135deg, ${BRAND_GOLD}, #b8941f); color: ${BRAND_BLACK}; padding: 16px 40px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px;">Come Back & Explore →</a>
      </div>

      <p style="color: #888; font-size: 14px; text-align: center;">
        We'll keep your account safe and sound. No rush — dream when you're ready.
      </p>
    `),
  };
}

export async function sendLinkedInSocialEmail(
  post: { caption: string; postType: string; hashtags?: string; imagePrompt?: string; notes?: string },
  dayOfWeek: string
) {
  const notifId = process.env.NOTIF_ID_LINKEDIN_CONTENT_READY;
  if (!notifId) return;

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  const themeLabels: Record<string, string> = {
    Tuesday: '💡 Thought Leadership',
    Thursday: '🎬 Platform Showcase',
    Saturday: '🧡 Founder Story',
  };
  const todayTheme = themeLabels[dayOfWeek] || '📝 General Post';

  // Escape HTML in caption for display
  const escapedCaption = post.caption
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br/>');

  const htmlBody = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#0a0a0a;color:#fff;padding:32px;max-width:600px;margin:0 auto;">
      <div style="text-align:center;margin-bottom:24px;">
        <h1 style="color:#0077B5;font-size:22px;margin:0;">💼 LinkedIn Post Ready</h1>
        <p style="color:#888;font-size:13px;margin:4px 0 0;">${today} • ${todayTheme}</p>
      </div>

      <div style="background:#1a1a1a;border:1px solid #333;border-radius:8px;padding:20px;margin-bottom:16px;">
        <div style="color:#0077B5;font-size:11px;text-transform:uppercase;margin-bottom:10px;font-weight:bold;">📋 Post Caption (Ready to Copy & Paste)</div>
        <p style="color:#e0e0e0;font-size:14px;line-height:1.6;margin:0;white-space:pre-line;">${escapedCaption}</p>
      </div>

      ${post.hashtags ? `
        <div style="background:#1a1a1a;border:1px solid #333;border-radius:8px;padding:16px;margin-bottom:16px;">
          <div style="color:#0077B5;font-size:11px;text-transform:uppercase;margin-bottom:6px;font-weight:bold;"># Hashtags</div>
          <p style="color:#6b8afd;font-size:13px;margin:0;">${post.hashtags}</p>
        </div>
      ` : ''}

      ${post.imagePrompt ? `
        <div style="background:#1a1a1a;border:1px solid #333;border-radius:8px;padding:16px;margin-bottom:16px;">
          <div style="color:#D4AF37;font-size:11px;text-transform:uppercase;margin-bottom:6px;font-weight:bold;">🎨 Image / Visual Guide</div>
          <p style="color:#ccc;font-size:13px;line-height:1.5;margin:0;">${post.imagePrompt}</p>
        </div>
      ` : ''}

      ${post.notes ? `
        <div style="background:#1a1a1a;border:1px solid #333;border-radius:8px;padding:16px;margin-bottom:16px;">
          <div style="color:#D4AF37;font-size:11px;text-transform:uppercase;margin-bottom:6px;font-weight:bold;">📌 Posting Strategy</div>
          <p style="color:#ccc;font-size:13px;line-height:1.5;margin:0;">${post.notes}</p>
        </div>
      ` : ''}

      <div style="margin-top:24px;padding:16px;background:linear-gradient(135deg,#0a1628,#1a1a2e);border:1px solid #0077B5;border-radius:8px;text-align:center;">
        <p style="color:#0077B5;font-size:13px;margin:0;font-weight:bold;">Pro Tip: Post between 8-10 AM or 12-1 PM for best LinkedIn engagement</p>
        <p style="color:#888;font-size:11px;margin:4px 0 0;">Reply to every comment within the first hour to boost visibility</p>
      </div>

      <div style="margin-top:32px;padding-top:16px;border-top:1px solid #222;text-align:center;">
        <p style="color:#666;font-size:11px;margin:0;">Semona's Dreams • LinkedIn Content Autopilot</p>
      </div>
    </div>
  `;

  // Send to both Antonio and Semona
  const linkedinRecipients = ['aclement@semonasdreams.com', 'semomo31@yahoo.com'];
  await Promise.all(
    linkedinRecipients.map(email =>
      sendNotificationEmail({
        notificationId: notifId,
        recipientEmail: email,
        subject: `💼 LinkedIn Post Ready – ${todayTheme} – ${today}`,
        htmlBody,
      })
    )
  );
}
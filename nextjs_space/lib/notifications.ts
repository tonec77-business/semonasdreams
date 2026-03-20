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

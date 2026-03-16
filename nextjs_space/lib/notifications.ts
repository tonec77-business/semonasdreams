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

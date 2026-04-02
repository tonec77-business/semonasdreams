import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { sendNotificationEmail } from '@/lib/notifications';

export const dynamic = 'force-dynamic';

interface SessionUser {
  id?: string;
  role?: string;
}

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'FF-';
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// GET - List all F&F invites
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const sessionUser = session?.user as SessionUser;
    if (!sessionUser?.id || sessionUser?.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get('status');

    const where: Record<string, unknown> = {};
    if (statusFilter && statusFilter !== 'all') {
      where.status = statusFilter;
    }

    const invites = await prisma.familyInvite.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return NextResponse.json({ invites });
  } catch (error) {
    console.error('Error fetching invites:', error);
    return NextResponse.json({ error: 'Failed to fetch invites' }, { status: 500 });
  }
}

// POST - Send a new F&F invite
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const sessionUser = session?.user as SessionUser;
    if (!sessionUser?.id || sessionUser?.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { email, phone, tier, discountPercent, message, expiresInDays, deliveryMethod } = body;
    const method = deliveryMethod || 'email';

    if (!tier) {
      return NextResponse.json({ error: 'Tier is required' }, { status: 400 });
    }

    // Validate that at least one contact method is provided
    if (method === 'email' && !email) {
      return NextResponse.json({ error: 'Email is required for email delivery' }, { status: 400 });
    }
    if (method === 'text' && !phone) {
      return NextResponse.json({ error: 'Phone number is required for text delivery' }, { status: 400 });
    }
    if (method === 'both' && (!email || !phone)) {
      return NextResponse.json({ error: 'Both email and phone are required' }, { status: 400 });
    }

    const validTiers = ['storyteller', 'visionary', 'studio', 'vip_limited', 'vip_forever'];
    if (!validTiers.includes(tier)) {
      return NextResponse.json({ error: 'Invalid tier' }, { status: 400 });
    }

    // Check if there's already a pending invite for this email or phone
    if (email) {
      const existingEmail = await prisma.familyInvite.findFirst({
        where: { email: email.toLowerCase(), status: 'pending' },
      });
      if (existingEmail) {
        return NextResponse.json(
          { error: 'A pending invite already exists for this email' },
          { status: 409 }
        );
      }
    }
    if (phone) {
      const cleanPhone = phone.replace(/\D/g, '');
      const existingPhone = await prisma.familyInvite.findFirst({
        where: { phone: cleanPhone, status: 'pending' },
      });
      if (existingPhone) {
        return NextResponse.json(
          { error: 'A pending invite already exists for this phone number' },
          { status: 409 }
        );
      }
    }

    const code = generateInviteCode();
    let expiresAt: Date | null = null;
    if (expiresInDays && expiresInDays > 0) {
      expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + expiresInDays);
    }

    const invite = await prisma.familyInvite.create({
      data: {
        email: email ? email.toLowerCase() : '',
        phone: phone ? phone.replace(/\D/g, '') : null,
        tier,
        discountPercent: discountPercent || 0,
        message: message || null,
        code,
        deliveryMethod: method,
        expiresAt,
        sentById: sessionUser.id,
      },
    });

    const appUrl = process.env.NEXTAUTH_URL || 'https://semonasdreams.abacusai.app';
    const redeemUrl = `${appUrl}/signup?invite=${code}`;

    const tierLabels: Record<string, string> = {
      storyteller: 'Storyteller ($12.99/mo)',
      visionary: 'Visionary ($29.99/mo)',
      studio: 'Studio ($59.99/mo)',
      vip_limited: 'VIP All-Access (Limited Time)',
      vip_forever: 'VIP All-Access (Lifetime)',
    };

    const tierLabel = tierLabels[tier] || tier;
    const discount = discountPercent || 0;

    // Build the SMS text message body
    const discountSmsText = discount === 100
      ? '🎁 Completely FREE — no payment required!'
      : discount > 0
        ? `🎁 ${discount}% OFF — a special discount just for you!`
        : '';

    const personalSmsNote = message ? `\n\n"${message}"` : '';

    const smsBody = `Hey! ✨ It's Tone!\n\nI'm personally inviting you to join Semona's Dreams 🎬 — an amazing AI platform that turns your favorite books into cinematic movie experiences.\n\nYour exclusive access: ${tierLabel}${discountSmsText ? `\n${discountSmsText}` : ''}${personalSmsNote}\n\nTap here to join: ${redeemUrl}\n\nYour invite code: ${code}\n\nWelcome to the family! 🤗\n— Tone`;

    // Send invite email if method includes email
    let emailSent = false;
    if ((method === 'email' || method === 'both') && email) {
      const discountText = discount === 100
        ? '🎁 <strong>Completely FREE</strong> — no payment required!'
        : discount > 0
          ? `🎁 <strong>${discount}% OFF</strong> — a special discount just for you!`
          : '';

      const personalMessage = message
        ? `<div style="background: #1a1a1a; padding: 16px 20px; border-radius: 8px; margin: 16px 0; border-left: 4px solid #D4AF37;"><p style="margin: 0; color: #f5f5f5; font-style: italic;">&ldquo;${message}&rdquo;</p></div>`
        : '';

      const BRAND_GOLD = '#D4AF37';
      const BRAND_BLACK = '#0a0a0a';

      const htmlBody = `
        <div style="font-family: 'Georgia', serif; max-width: 600px; margin: 0 auto; background: ${BRAND_BLACK}; color: #f5f5f5; border-radius: 12px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, ${BRAND_GOLD}, #b8941f); padding: 24px 32px; text-align: center;">
            <h1 style="margin: 0; color: ${BRAND_BLACK}; font-size: 24px; letter-spacing: 1px;">✨ Semona's Dreams</h1>
            <p style="margin: 8px 0 0; color: ${BRAND_BLACK}; font-size: 14px; opacity: 0.8;">Friends & Family Exclusive Invite from Tone</p>
          </div>
          <div style="padding: 32px;">
            <h2 style="color: ${BRAND_GOLD}; margin-top: 0;">You're Invited! 🎬</h2>
            <p style="line-height: 1.6;">You've been personally selected by <strong style="color: ${BRAND_GOLD};">Tone</strong> to join <strong style="color: ${BRAND_GOLD};">Semona's Dreams</strong> — an AI-powered platform that transforms your favorite books into cinematic movie experiences.</p>
            ${personalMessage}
            <div style="background: linear-gradient(135deg, rgba(212,175,55,0.15), rgba(212,175,55,0.05)); border: 1px solid rgba(212,175,55,0.3); padding: 20px; border-radius: 12px; margin: 20px 0; text-align: center;">
              <p style="margin: 0 0 8px; font-size: 14px; color: #aaa;">Your exclusive access tier:</p>
              <p style="margin: 0; font-size: 20px; font-weight: bold; color: ${BRAND_GOLD};">${tierLabel}</p>
              ${discountText ? `<p style="margin: 12px 0 0; font-size: 16px;">${discountText}</p>` : ''}
            </div>
            <div style="text-align: center; margin: 28px 0;">
              <a href="${redeemUrl}" style="display: inline-block; background: linear-gradient(135deg, ${BRAND_GOLD}, #b8941f); color: ${BRAND_BLACK}; padding: 16px 40px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 18px;">Accept Your Invite →</a>
            </div>
            <div style="background: #1a1a1a; padding: 12px 16px; border-radius: 8px; text-align: center;">
              <p style="margin: 0; color: #888; font-size: 13px;">Your invite code: <strong style="color: ${BRAND_GOLD}; letter-spacing: 2px;">${code}</strong></p>
              ${expiresAt ? `<p style="margin: 4px 0 0; color: #666; font-size: 12px;">Expires: ${expiresAt.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>` : ''}
            </div>
            <p style="margin-top: 20px; color: #aaa; font-style: italic; text-align: center;">Welcome to the family! 🤗<br/>— Tone</p>
          </div>
          <div style="padding: 16px 32px; text-align: center; border-top: 1px solid #333; color: #888; font-size: 12px;">
            Semona's Dreams — Where Stories Become Cinema
          </div>
        </div>
      `;

      const notifId = process.env.NOTIF_ID_FRIENDS_FAMILY_INVITE;
      if (notifId) {
        await sendNotificationEmail({
          notificationId: notifId,
          recipientEmail: email.toLowerCase(),
          subject: `🎬 Tone invites you to Semona's Dreams — ${tierLabel}`,
          htmlBody,
        });
        emailSent = true;
      } else {
        console.warn('[FamilyInvite] NOTIF_ID_FRIENDS_FAMILY_INVITE not set, email not sent');
      }
    }

    return NextResponse.json({
      message: method === 'text'
        ? 'Invite created! Use the text message to send it.'
        : method === 'both'
          ? `Invite sent via email${emailSent ? '' : ' (email config missing)'}. Text message ready to send.`
          : 'Invite sent successfully',
      invite,
      smsBody: (method === 'text' || method === 'both') ? smsBody : undefined,
      redeemUrl,
    });
  } catch (error) {
    console.error('Error sending invite:', error);
    return NextResponse.json({ error: 'Failed to send invite' }, { status: 500 });
  }
}

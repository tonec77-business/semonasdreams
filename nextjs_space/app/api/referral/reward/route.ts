import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSecurityHeaders } from '@/lib/security';

export const dynamic = 'force-dynamic';

const REFERRAL_DISCOUNT_PERCENT = 10;
const MAX_REFERRAL_DISCOUNT = 50;

// POST - Called when a referred user becomes a paid member (from Stripe webhook)
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { userId, newPlan } = body;

    if (!userId || !newPlan) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400, headers: getSecurityHeaders() });
    }

    // Check if this is a paid plan
    if (['dreamer', 'free'].includes(newPlan.toLowerCase())) {
      return NextResponse.json({ message: 'Not a paid plan' }, { headers: getSecurityHeaders() });
    }

    // Get user and their referrer
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { referredById: true },
    });

    if (!user?.referredById) {
      return NextResponse.json({ message: 'No referrer found' }, { headers: getSecurityHeaders() });
    }

    // Get referrer's current discount
    const referrer = await prisma.user.findUnique({
      where: { id: user.referredById },
      select: { referralDiscount: true },
    });

    if (!referrer) {
      return NextResponse.json({ message: 'Referrer not found' }, { headers: getSecurityHeaders() });
    }

    // Calculate new discount (cap at max)
    const newDiscount = Math.min(
      referrer.referralDiscount + REFERRAL_DISCOUNT_PERCENT,
      MAX_REFERRAL_DISCOUNT
    );

    // Update referrer's discount
    await prisma.user.update({
      where: { id: user.referredById },
      data: { referralDiscount: newDiscount },
    });

    // Create friendship between referrer and new user
    await prisma.friendship.upsert({
      where: {
        userId_friendId: {
          userId: user.referredById,
          friendId: userId,
        },
      },
      create: {
        userId: user.referredById,
        friendId: userId,
        status: 'accepted',
      },
      update: {
        status: 'accepted',
      },
    });

    return NextResponse.json({
      success: true,
      referrerId: user.referredById,
      newDiscount,
      message: `Referrer discount updated to ${newDiscount}%`,
    }, { headers: getSecurityHeaders() });
  } catch (error) {
    console.error('Referral reward error:', error);
    return NextResponse.json({ error: 'Failed to process referral reward' }, { status: 500, headers: getSecurityHeaders() });
  }
}

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSecurityHeaders } from '@/lib/security';

export const dynamic = 'force-dynamic';

const FREE_MONTHS_PER_REFERRAL = 1;
const AMBASSADOR_TIERS = {
  bronze: { threshold: 3, badge: 'bronze', freeMonths: 1 },
  silver: { threshold: 10, badge: 'silver', freeMonths: 3 },
  gold: { threshold: 25, badge: 'gold', freeMonths: 12 },
};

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
      select: { referredById: true, referralBonusApplied: true },
    });

    if (!user?.referredById) {
      return NextResponse.json({ message: 'No referrer found' }, { headers: getSecurityHeaders() });
    }

    // Get referrer's current stats
    const referrer = await prisma.user.findUnique({
      where: { id: user.referredById },
      select: { 
        freeMonthsEarned: true, 
        ambassadorBadge: true,
        referrals: {
          select: { subscriptionPlan: true },
        },
      },
    });

    if (!referrer) {
      return NextResponse.json({ message: 'Referrer not found' }, { headers: getSecurityHeaders() });
    }

    // Count paid referrals including this new one
    const paidReferrals = referrer.referrals.filter(r => 
      !['dreamer', 'free'].includes(r.subscriptionPlan.toLowerCase())
    ).length + 1; // +1 for this new conversion

    // Calculate new free months (1 per referral)
    const newFreeMonths = referrer.freeMonthsEarned + FREE_MONTHS_PER_REFERRAL;

    // Check for ambassador tier upgrades
    let newBadge = referrer.ambassadorBadge;
    let bonusMonths = 0;
    
    if (paidReferrals >= AMBASSADOR_TIERS.gold.threshold && referrer.ambassadorBadge !== 'gold') {
      newBadge = 'gold';
      bonusMonths = AMBASSADOR_TIERS.gold.freeMonths;
    } else if (paidReferrals >= AMBASSADOR_TIERS.silver.threshold && !['silver', 'gold'].includes(referrer.ambassadorBadge || '')) {
      newBadge = 'silver';
      bonusMonths = AMBASSADOR_TIERS.silver.freeMonths;
    } else if (paidReferrals >= AMBASSADOR_TIERS.bronze.threshold && !referrer.ambassadorBadge) {
      newBadge = 'bronze';
      bonusMonths = AMBASSADOR_TIERS.bronze.freeMonths;
    }

    // Update referrer's rewards
    await prisma.user.update({
      where: { id: user.referredById },
      data: { 
        freeMonthsEarned: newFreeMonths + bonusMonths,
        ambassadorBadge: newBadge,
      },
    });

    // Create friendship between referrer and new user (auto-accept)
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

    // Create reverse friendship too
    await prisma.friendship.upsert({
      where: {
        userId_friendId: {
          userId: userId,
          friendId: user.referredById,
        },
      },
      create: {
        userId: userId,
        friendId: user.referredById,
        status: 'accepted',
      },
      update: {
        status: 'accepted',
      },
    });

    return NextResponse.json({
      success: true,
      referrerId: user.referredById,
      rewards: {
        freeMonthsAdded: FREE_MONTHS_PER_REFERRAL + bonusMonths,
        totalFreeMonths: newFreeMonths + bonusMonths,
        badgeEarned: bonusMonths > 0 ? newBadge : null,
      },
      message: bonusMonths > 0 
        ? `🎉 Referrer earned ${FREE_MONTHS_PER_REFERRAL + bonusMonths} free months and ${newBadge} Ambassador badge!`
        : `Referrer earned ${FREE_MONTHS_PER_REFERRAL} free month!`,
    }, { headers: getSecurityHeaders() });
  } catch (error) {
    console.error('Referral reward error:', error);
    return NextResponse.json({ error: 'Failed to process referral reward' }, { status: 500, headers: getSecurityHeaders() });
  }
}

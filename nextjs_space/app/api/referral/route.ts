import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { getSecurityHeaders, checkRateLimit, generateReferralCode } from '@/lib/security';

export const dynamic = 'force-dynamic';

// Referral system constants
const FREE_MONTHS_PER_REFERRAL = 1;
const CASH_PER_REFERRAL = 1000; // $10.00 in cents
const AMBASSADOR_TIERS = {
  bronze: { threshold: 3, badge: 'bronze', freeMonths: 1, cashBonus: 500 },
  silver: { threshold: 10, badge: 'silver', freeMonths: 3, cashBonus: 2500 },
  gold: { threshold: 25, badge: 'gold', freeMonths: 12, cashBonus: 10000 },
};
const CODE_EXPIRY_DAYS = 30;

// POST - Apply referral code during signup
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { referralCode, userId } = body;

    if (!referralCode || !userId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400, headers: getSecurityHeaders() });
    }

    // Rate limit
    const rateLimitResponse = checkRateLimit(userId, 'referral', { maxRequests: 5 });
    if (rateLimitResponse) return rateLimitResponse;

    // Find referrer by code
    const referrer = await prisma.user.findUnique({
      where: { referralCode: referralCode.toUpperCase() },
    });

    if (!referrer) {
      return NextResponse.json({ error: 'Invalid referral code' }, { status: 400, headers: getSecurityHeaders() });
    }

    // Check if code has expired
    if (referrer.referralCodeExpiresAt && new Date() > referrer.referralCodeExpiresAt) {
      return NextResponse.json({ error: 'This referral code has expired' }, { status: 400, headers: getSecurityHeaders() });
    }

    if (referrer.id === userId) {
      return NextResponse.json({ error: 'Cannot use your own referral code' }, { status: 400, headers: getSecurityHeaders() });
    }

    // Check if user already has a referrer
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { referredById: true },
    });

    if (user?.referredById) {
      return NextResponse.json({ error: 'Referral already applied' }, { status: 400, headers: getSecurityHeaders() });
    }

    // Link the referral and give new user their welcome bonus
    await prisma.user.update({
      where: { id: userId },
      data: { 
        referredById: referrer.id,
        referralBonusApplied: true,
        freeMonthsEarned: 1, // New user gets 1 free month too!
      },
    });

    return NextResponse.json({
      success: true,
      message: `🎉 Welcome bonus applied! You both get 1 free month when you subscribe. ${referrer.name || 'Your friend'} referred you!`,
      newUserBonus: '1 free month of Storyteller tier',
    }, { headers: getSecurityHeaders() });
  } catch (error) {
    console.error('Referral apply error:', error);
    return NextResponse.json({ error: 'Failed to apply referral' }, { status: 500, headers: getSecurityHeaders() });
  }
}

// GET - Get referral stats for current user
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: getSecurityHeaders() });
    }

    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401, headers: getSecurityHeaders() });
    }

    let user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        referralCode: true,
        referralCodeExpiresAt: true,
        referralDiscount: true,
        freeMonthsEarned: true,
        freeMonthsUsed: true,
        ambassadorBadge: true,
        cashEarned: true,
        cashPaidOut: true,
        payoutRequested: true,
        paypalEmail: true,
        referrals: {
          select: {
            id: true,
            name: true,
            createdAt: true,
            subscriptionPlan: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404, headers: getSecurityHeaders() });
    }

    // Generate referral code if not exists
    if (!user.referralCode) {
      const newCode = generateReferralCode(userId);
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + CODE_EXPIRY_DAYS);
      
      await prisma.user.update({
        where: { id: userId },
        data: { 
          referralCode: newCode,
          referralCodeExpiresAt: expiresAt,
        },
      });
      user = { ...user, referralCode: newCode, referralCodeExpiresAt: expiresAt };
    }

    // Count paid referrals
    const paidReferrals = user.referrals.filter(r => 
      !['dreamer', 'free'].includes(r.subscriptionPlan.toLowerCase())
    );

    // Calculate ambassador progress
    const paidCount = paidReferrals.length;
    let currentTier: { threshold: number; badge: string; freeMonths: number } | null = null;
    let nextTier: { threshold: number; badge: string; freeMonths: number } | null = AMBASSADOR_TIERS.bronze;
    
    if (paidCount >= AMBASSADOR_TIERS.gold.threshold) {
      currentTier = AMBASSADOR_TIERS.gold;
      nextTier = null;
    } else if (paidCount >= AMBASSADOR_TIERS.silver.threshold) {
      currentTier = AMBASSADOR_TIERS.silver;
      nextTier = AMBASSADOR_TIERS.gold;
    } else if (paidCount >= AMBASSADOR_TIERS.bronze.threshold) {
      currentTier = AMBASSADOR_TIERS.bronze;
      nextTier = AMBASSADOR_TIERS.silver;
    }

    // Cash balance
    const cashBalance = (user.cashEarned || 0) - (user.cashPaidOut || 0);

    return NextResponse.json({
      referralCode: user.referralCode,
      codeExpiresAt: user.referralCodeExpiresAt,
      freeMonthsEarned: user.freeMonthsEarned,
      freeMonthsAvailable: user.freeMonthsEarned - user.freeMonthsUsed,
      ambassadorBadge: user.ambassadorBadge,
      totalReferrals: user.referrals.length,
      paidReferrals: paidReferrals.length,
      // Cash reward stats
      cashEarned: user.cashEarned || 0,
      cashPaidOut: user.cashPaidOut || 0,
      cashBalance,
      payoutRequested: user.payoutRequested || false,
      paypalEmail: user.paypalEmail || null,
      currentTier: currentTier?.badge || null,
      nextTier: nextTier ? {
        badge: nextTier.badge,
        threshold: nextTier.threshold,
        remaining: nextTier.threshold - paidCount,
        reward: `$${((nextTier as any).cashBonus / 100).toFixed(0)} bonus + ${nextTier.freeMonths} free months`,
      } : null,
      referrals: user.referrals.map(r => ({
        id: r.id,
        name: r.name || 'Anonymous',
        joinedAt: r.createdAt,
        isPaid: !['dreamer', 'free'].includes(r.subscriptionPlan.toLowerCase()),
      })),
      howItWorks: {
        forYou: `Get $${(CASH_PER_REFERRAL / 100).toFixed(0)} + ${FREE_MONTHS_PER_REFERRAL} free month for each friend who subscribes`,
        forFriend: '1 free month when they sign up with your code',
        ambassadorTiers: [
          { badge: '🥉 Bronze', threshold: 3, reward: '+$5 bonus + 1 free month' },
          { badge: '🥈 Silver', threshold: 10, reward: '+$25 bonus + 3 free months' },
          { badge: '🥇 Gold', threshold: 25, reward: '+$100 bonus + 12 months + Studio forever' },
        ],
      },
    }, { headers: getSecurityHeaders() });
  } catch (error) {
    console.error('Referral stats error:', error);
    return NextResponse.json({ error: 'Failed to fetch referral stats' }, { status: 500, headers: getSecurityHeaders() });
  }
}

// PATCH - Regenerate referral code
export async function PATCH() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: getSecurityHeaders() });
    }

    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401, headers: getSecurityHeaders() });
    }

    const newCode = generateReferralCode(userId);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + CODE_EXPIRY_DAYS);

    await prisma.user.update({
      where: { id: userId },
      data: { 
        referralCode: newCode,
        referralCodeExpiresAt: expiresAt,
      },
    });

    return NextResponse.json({
      success: true,
      referralCode: newCode,
      expiresAt,
      message: `New code generated! Valid for ${CODE_EXPIRY_DAYS} days.`,
    }, { headers: getSecurityHeaders() });
  } catch (error) {
    console.error('Regenerate code error:', error);
    return NextResponse.json({ error: 'Failed to regenerate code' }, { status: 500, headers: getSecurityHeaders() });
  }
}

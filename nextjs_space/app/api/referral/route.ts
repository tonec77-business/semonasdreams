import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { getSecurityHeaders, checkRateLimit } from '@/lib/security';

export const dynamic = 'force-dynamic';

const REFERRAL_DISCOUNT_PERCENT = 10;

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

    // Link the referral
    await prisma.user.update({
      where: { id: userId },
      data: { referredById: referrer.id },
    });

    return NextResponse.json({
      success: true,
      message: `Referral linked! When you become a paid member, ${referrer.name || 'your referrer'} will earn a ${REFERRAL_DISCOUNT_PERCENT}% discount.`,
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

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        referralCode: true,
        referralDiscount: true,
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

    // Count paid referrals
    const paidReferrals = user.referrals.filter(r => 
      !['dreamer', 'free'].includes(r.subscriptionPlan.toLowerCase())
    );

    return NextResponse.json({
      referralCode: user.referralCode,
      currentDiscount: user.referralDiscount,
      totalReferrals: user.referrals.length,
      paidReferrals: paidReferrals.length,
      referrals: user.referrals.map(r => ({
        id: r.id,
        name: r.name || 'Anonymous',
        joinedAt: r.createdAt,
        isPaid: !['dreamer', 'free'].includes(r.subscriptionPlan.toLowerCase()),
      })),
    }, { headers: getSecurityHeaders() });
  } catch (error) {
    console.error('Referral stats error:', error);
    return NextResponse.json({ error: 'Failed to fetch referral stats' }, { status: 500, headers: getSecurityHeaders() });
  }
}

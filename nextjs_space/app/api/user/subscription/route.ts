import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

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

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        subscriptionPlan: true,
        subscriptionStatus: true,
        billingInterval: true,
        credits: true,
        stripeCustomerId: true,
        role: true,
        isVIP: true,
        vipType: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const isAdmin = user.role?.toLowerCase() === 'admin';
    const isVIP = user.isVIP === true;

    return NextResponse.json({
      plan: user.subscriptionPlan,
      status: user.subscriptionStatus,
      billingInterval: user.billingInterval || 'monthly',
      credits: user.credits,
      hasStripeAccount: !!user.stripeCustomerId,
      isAdmin,
      isVIP,
      hasFullAccess: isAdmin || isVIP,
    });
  } catch (error) {
    console.error('Subscription check error:', error);
    return NextResponse.json({ error: 'Failed to check subscription' }, { status: 500 });
  }
}

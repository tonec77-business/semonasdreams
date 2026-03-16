import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { getSecurityHeaders } from '@/lib/security';

export const dynamic = 'force-dynamic';

const MIN_PAYOUT = 2000; // $20 minimum payout

// POST - Request a payout
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: getSecurityHeaders() });
    }

    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401, headers: getSecurityHeaders() });
    }

    const body = await req.json();
    const { paypalEmail } = body;

    if (!paypalEmail || !paypalEmail.includes('@')) {
      return NextResponse.json({ error: 'Valid PayPal email required' }, { status: 400, headers: getSecurityHeaders() });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { cashEarned: true, cashPaidOut: true, payoutRequested: true },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404, headers: getSecurityHeaders() });
    }

    const balance = (user.cashEarned || 0) - (user.cashPaidOut || 0);

    if (balance < MIN_PAYOUT) {
      return NextResponse.json(
        { error: `Minimum payout is $${(MIN_PAYOUT / 100).toFixed(2)}. Your balance is $${(balance / 100).toFixed(2)}.` },
        { status: 400, headers: getSecurityHeaders() }
      );
    }

    if (user.payoutRequested) {
      return NextResponse.json(
        { error: 'You already have a pending payout request. We\'ll process it within 3-5 business days.' },
        { status: 400, headers: getSecurityHeaders() }
      );
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        payoutRequested: true,
        payoutRequestedAt: new Date(),
        paypalEmail,
      },
    });

    return NextResponse.json({
      success: true,
      amount: balance,
      message: `Payout request for $${(balance / 100).toFixed(2)} submitted! We'll send it to ${paypalEmail} within 3-5 business days.`,
    }, { headers: getSecurityHeaders() });
  } catch (error) {
    console.error('Payout request error:', error);
    return NextResponse.json({ error: 'Failed to request payout' }, { status: 500, headers: getSecurityHeaders() });
  }
}

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface SessionUser {
  id?: string;
  email?: string;
}

// POST - Redeem an invite code (called during/after signup)
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const sessionUser = session?.user as SessionUser;
    if (!sessionUser?.id) {
      return NextResponse.json({ error: 'Must be logged in' }, { status: 401 });
    }

    const body = await request.json();
    const { code } = body;

    if (!code) {
      return NextResponse.json({ error: 'Invite code is required' }, { status: 400 });
    }

    const invite = await prisma.familyInvite.findUnique({ where: { code: code.toUpperCase() } });
    if (!invite) {
      return NextResponse.json({ error: 'Invalid invite code' }, { status: 404 });
    }

    if (invite.status !== 'pending') {
      return NextResponse.json({ error: `This invite has already been ${invite.status}` }, { status: 400 });
    }

    if (invite.expiresAt && new Date() > invite.expiresAt) {
      await prisma.familyInvite.update({ where: { id: invite.id }, data: { status: 'expired' } });
      return NextResponse.json({ error: 'This invite has expired' }, { status: 400 });
    }

    // Apply the tier to the user
    const updateData: Record<string, unknown> = {};

    if (invite.tier === 'vip_forever') {
      updateData.isVIP = true;
      updateData.vipType = 'forever';
      updateData.vipReason = 'Friends & Family invite';
      updateData.vipGrantedBy = invite.sentById;
    } else if (invite.tier === 'vip_limited') {
      updateData.isVIP = true;
      updateData.vipType = 'limited';
      updateData.vipReason = 'Friends & Family invite';
      updateData.vipGrantedBy = invite.sentById;
      // Default to 365 days for VIP limited from invite
      const exp = new Date();
      exp.setDate(exp.getDate() + 365);
      updateData.vipExpiresAt = exp;
    } else {
      // Regular subscription tier: storyteller, visionary, studio
      updateData.subscriptionPlan = invite.tier;
      updateData.subscriptionStatus = invite.discountPercent === 100 ? 'comp' : 'active';
    }

    await prisma.user.update({
      where: { id: sessionUser.id },
      data: updateData,
    });

    // Mark invite as redeemed
    await prisma.familyInvite.update({
      where: { id: invite.id },
      data: {
        status: 'redeemed',
        redeemedAt: new Date(),
        redeemedById: sessionUser.id,
      },
    });

    return NextResponse.json({
      message: 'Invite redeemed successfully!',
      tier: invite.tier,
      discount: invite.discountPercent,
    });
  } catch (error) {
    console.error('Error redeeming invite:', error);
    return NextResponse.json({ error: 'Failed to redeem invite' }, { status: 500 });
  }
}

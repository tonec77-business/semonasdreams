import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface SessionUser {
  id?: string;
  role?: string;
}

// PATCH - Update a user's subscription tier, role, credits, VIP
export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const sessionUser = session?.user as SessionUser;
    if (!sessionUser?.id || sessionUser?.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { subscriptionPlan, role, credits, isVIP, vipType, vipExpiresAt, vipReason } = body;

    const existingUser = await prisma.user.findUnique({ where: { id: params.id } });
    if (!existingUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Build update data - only include fields that were provided
    const updateData: Record<string, unknown> = {};

    if (subscriptionPlan !== undefined) {
      const validPlans = ['dreamer', 'storyteller', 'visionary', 'studio'];
      if (!validPlans.includes(subscriptionPlan)) {
        return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
      }
      updateData.subscriptionPlan = subscriptionPlan;
    }

    if (role !== undefined) {
      const validRoles = ['user', 'author', 'admin'];
      if (!validRoles.includes(role)) {
        return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
      }
      updateData.role = role;
    }

    if (credits !== undefined) {
      updateData.credits = Math.max(0, parseInt(credits) || 0);
    }

    if (isVIP !== undefined) {
      updateData.isVIP = Boolean(isVIP);
      if (isVIP) {
        updateData.vipType = vipType || 'limited';
        updateData.vipGrantedBy = sessionUser.id;
        updateData.vipReason = vipReason || 'Admin granted';
        if (vipType === 'limited' && vipExpiresAt) {
          updateData.vipExpiresAt = new Date(vipExpiresAt);
        } else if (vipType === 'forever') {
          updateData.vipExpiresAt = null;
        }
        // Auto-upgrade subscription plan when VIP is enabled
        // Only upgrade if no explicit plan was provided or current plan is lower tier
        const planHierarchy = ['dreamer', 'storyteller', 'visionary', 'studio'];
        const currentPlan = (updateData.subscriptionPlan as string) || existingUser.subscriptionPlan || 'dreamer';
        const currentIdx = planHierarchy.indexOf(currentPlan);
        const visionaryIdx = planHierarchy.indexOf('visionary');
        if (currentIdx < visionaryIdx && !subscriptionPlan) {
          updateData.subscriptionPlan = 'visionary';
        }
      } else {
        updateData.vipType = null;
        updateData.vipExpiresAt = null;
        updateData.vipGrantedBy = null;
        updateData.vipReason = null;
      }
    }

    const user = await prisma.user.update({
      where: { id: params.id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        subscriptionPlan: true,
        credits: true,
        isVIP: true,
        vipType: true,
        vipExpiresAt: true,
        vipReason: true,
      },
    });

    return NextResponse.json({ message: 'User updated', user });
  } catch (error) {
    console.error('Error updating user tier:', error);
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
  }
}

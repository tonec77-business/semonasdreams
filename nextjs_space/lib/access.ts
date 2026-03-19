import { prisma } from '@/lib/prisma';

// All paid subscription plans
export const PAID_PLANS = ['storyteller', 'visionary', 'studio', 'creator', 'pro', 'premium', 'enterprise'];

// Premium plans (higher tier)
export const PREMIUM_PLANS = ['visionary', 'studio', 'creator', 'pro', 'premium', 'enterprise'];

// Studio+ plans - get AI motion video (Luma)
export const STUDIO_PLANS = ['studio', 'premium', 'enterprise'];

export interface UserAccess {
  isPaidUser: boolean;
  isPremiumUser: boolean;
  isStudioTier: boolean; // studio+ plans — get AI motion video
  isVIP: boolean;
  isAdmin: boolean;
  hasFullAccess: boolean; // admin or VIP — gets everything
  subscriptionPlan: string;
  role: string;
}

/**
 * Check a user's access level. Admins and VIPs get full access to everything.
 * @param userId - The user's ID
 * @returns UserAccess object
 */
export async function getUserAccess(userId: string): Promise<UserAccess> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      subscriptionPlan: true,
      subscriptionStatus: true,
      isVIP: true,
      vipType: true,
      role: true,
      authorTrialEndsAt: true,
      authorTrialUsed: true,
    },
  });

  if (!user) {
    return {
      isPaidUser: false,
      isPremiumUser: false,
      isStudioTier: false,
      isVIP: false,
      isAdmin: false,
      hasFullAccess: false,
      subscriptionPlan: 'dreamer',
      role: 'user',
    };
  }

  let plan = user.subscriptionPlan?.toLowerCase() || 'dreamer';

  // Check if author trial has expired — revert to dreamer
  if (user.authorTrialUsed && user.authorTrialEndsAt && user.subscriptionStatus === 'trialing') {
    if (new Date(user.authorTrialEndsAt) <= new Date()) {
      // Trial expired — downgrade silently
      plan = 'dreamer';
      // Fire-and-forget: update the DB record
      prisma.user.update({
        where: { id: userId },
        data: { subscriptionPlan: 'dreamer', subscriptionStatus: null },
      }).catch(() => {});
    }
  }

  const isAdmin = user.role?.toLowerCase() === 'admin';
  const isVIP = user.isVIP === true;
  const hasPaidPlan = PAID_PLANS.includes(plan);
  const hasPremiumPlan = PREMIUM_PLANS.includes(plan);
  const hasStudioPlan = STUDIO_PLANS.includes(plan);

  // Admin and VIP both get full access — admin is the highest tier
  const hasFullAccess = isAdmin || isVIP;

  return {
    isPaidUser: hasPaidPlan || hasFullAccess,
    isPremiumUser: hasPremiumPlan || hasFullAccess,
    isStudioTier: hasStudioPlan || hasFullAccess, // admin & VIP always get studio features
    isVIP,
    isAdmin,
    hasFullAccess,
    subscriptionPlan: plan,
    role: user.role || 'user',
  };
}

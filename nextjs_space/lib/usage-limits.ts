import { prisma } from './prisma';
import { getUserAccess, UserAccess } from './access';

/**
 * Monthly generation limits per plan.
 * These are the margin-safe caps from the cost analysis.
 * Dreamer = 0 (preview only), Storyteller = 4, Visionary = 10, Studio = 20.
 * VIP/Admin = unlimited.
 */
export const MONTHLY_VIDEO_LIMITS: Record<string, number> = {
  dreamer: 0,
  storyteller: 4,
  visionary: 10,
  studio: 20,
  // Legacy plan names
  creator: 10,
  pro: 10,
  premium: 20,
  enterprise: -1, // unlimited
};

/**
 * Re-roll limits per scene (image regeneration / remix).
 * Prevents users from burning through image generation budget.
 */
export const REROLL_LIMITS: Record<string, number> = {
  dreamer: 0,
  storyteller: 3,
  visionary: 5,
  studio: 10,
  creator: 5,
  pro: 5,
  premium: 10,
  enterprise: -1,
};

/**
 * AI Book creation limits per month.
 */
export const AI_BOOK_LIMITS: Record<string, number> = {
  dreamer: 0,
  storyteller: 0, // AI books require Visionary+
  visionary: 3,
  studio: 10,
  creator: 3,
  pro: 3,
  premium: 10,
  enterprise: -1,
};

/**
 * Cost in credits for each operation type.
 * These represent what the USER pays (not our cost).
 */
export const CREDIT_COSTS = {
  video_generation: 50,     // 50 credits per chapter video ($0.50)
  image_reroll: 15,         // 15 credits per image re-roll ($0.15)
  scene_remix: 15,          // 15 credits per scene remix ($0.15)
  dream_poster: 20,         // 20 credits per dream poster ($0.20)
  ai_book_creation: 100,    // 100 credits per AI book ($1.00)
  animated_story: 30,       // 30 credits per animated story ($0.30)
  branch_video: 50,         // 50 credits per branch video ($0.50)
  full_movie_assembly: 100, // 100 credits flat fee to assemble chapters into a full movie
};

/**
 * Full Movie Mode configuration.
 * 
 * Hybrid pricing model:
 * - Each chapter counts as 1 video against the user's monthly subscription quota
 * - A flat assembly fee (in credits) is charged to stitch chapters into a movie
 * - This makes Full Movie ~$50/mo subscription + $100 assembly = ~$150 total
 *   vs. Creatorwood's $600–$2,000 for the same output
 * 
 * Guardrails:
 * - Max 12 chapters per movie (cost ceiling)
 * - Max 6 scenes per chapter in Full Movie (vs 20 in regular mode)
 * - Min 2 chapters (already enforced)
 */
export const FULL_MOVIE_CONFIG = {
  maxChaptersPerMovie: 12,
  maxScenesPerChapter: 6,
  minChapters: 2,
  assemblyFeeCreditCost: CREDIT_COSTS.full_movie_assembly,
};

/**
 * Count completed video generations for a user this calendar month.
 */
export async function getMonthlyVideoCount(userId: string): Promise<number> {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const count = await prisma.project.count({
    where: {
      userId,
      status: 'completed',
      updatedAt: { gte: startOfMonth },
      videoUrl: { not: null },
    },
  });

  return count;
}

/**
 * Count AI books created this month.
 */
export async function getMonthlyAIBookCount(userId: string): Promise<number> {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const count = await prisma.book.count({
    where: {
      userId,
      createdAt: { gte: startOfMonth },
      isAIGenerated: true,
    },
  });

  return count;
}

/**
 * Count image re-rolls for a specific scene.
 */
export async function getSceneRerollCount(sceneId: string): Promise<number> {
  const count = await prisma.usageRecord.count({
    where: {
      operationType: 'image_generation',
      metadata: { contains: sceneId },
    },
  });

  // Subtract 1 for the initial generation
  return Math.max(0, count - 1);
}

/**
 * Count remixes for a specific scene by a user.
 */
export async function getSceneRemixCount(sceneId: string, userId: string): Promise<number> {
  return prisma.sceneRemix.count({
    where: { sceneId, userId },
  });
}

export interface UsageLimitCheck {
  allowed: boolean;
  reason?: string;
  currentCount?: number;
  limit?: number;
  plan?: string;
}

/**
 * Check if user can generate a video (monthly cap check).
 */
export async function checkVideoGenerationLimit(userId: string): Promise<UsageLimitCheck> {
  const access = await getUserAccess(userId);

  // Admin and VIP get unlimited
  if (access.hasFullAccess) {
    return { allowed: true, plan: access.subscriptionPlan };
  }

  const plan = access.subscriptionPlan.toLowerCase();
  const limit = MONTHLY_VIDEO_LIMITS[plan] ?? 0;

  // Dreamer can't generate at all
  if (limit === 0) {
    return {
      allowed: false,
      reason: 'Video generation requires a paid subscription. Upgrade to Storyteller or above to create cinematic videos.',
      currentCount: 0,
      limit: 0,
      plan,
    };
  }

  // Unlimited plan
  if (limit === -1) {
    return { allowed: true, plan };
  }

  const currentCount = await getMonthlyVideoCount(userId);

  if (currentCount >= limit) {
    return {
      allowed: false,
      reason: `You've reached your monthly limit of ${limit} video${limit === 1 ? '' : 's'} on the ${access.subscriptionPlan} plan. Upgrade your plan for more, or wait until next month.`,
      currentCount,
      limit,
      plan,
    };
  }

  return {
    allowed: true,
    currentCount,
    limit,
    plan,
  };
}

/**
 * Check if user can re-roll/regenerate a scene image.
 */
export async function checkRerollLimit(userId: string, sceneId: string): Promise<UsageLimitCheck> {
  const access = await getUserAccess(userId);

  if (access.hasFullAccess) {
    return { allowed: true, plan: access.subscriptionPlan };
  }

  const plan = access.subscriptionPlan.toLowerCase();
  const limit = REROLL_LIMITS[plan] ?? 0;

  if (limit === 0) {
    return {
      allowed: false,
      reason: 'Image re-generation requires a paid subscription.',
      limit: 0,
      plan,
    };
  }

  if (limit === -1) {
    return { allowed: true, plan };
  }

  const currentCount = await getSceneRerollCount(sceneId);

  if (currentCount >= limit) {
    return {
      allowed: false,
      reason: `You've used all ${limit} re-rolls for this scene on the ${access.subscriptionPlan} plan. Upgrade for more re-rolls.`,
      currentCount,
      limit,
      plan,
    };
  }

  return { allowed: true, currentCount, limit, plan };
}

/**
 * Check if user can create an AI book.
 */
export async function checkAIBookLimit(userId: string): Promise<UsageLimitCheck> {
  const access = await getUserAccess(userId);

  if (access.hasFullAccess) {
    return { allowed: true, plan: access.subscriptionPlan };
  }

  const plan = access.subscriptionPlan.toLowerCase();
  const limit = AI_BOOK_LIMITS[plan] ?? 0;

  if (limit === 0) {
    return {
      allowed: false,
      reason: 'AI Book Creation requires Visionary or Studio plan.',
      limit: 0,
      plan,
    };
  }

  if (limit === -1) {
    return { allowed: true, plan };
  }

  const currentCount = await getMonthlyAIBookCount(userId);

  if (currentCount >= limit) {
    return {
      allowed: false,
      reason: `You've reached your monthly limit of ${limit} AI book${limit === 1 ? '' : 's'} on the ${access.subscriptionPlan} plan.`,
      currentCount,
      limit,
      plan,
    };
  }

  return { allowed: true, currentCount, limit, plan };
}

/**
 * Check if user can perform any paid generation operation.
 * Generic gate for paid-only features.
 */
export async function checkPaidAccess(userId: string): Promise<UsageLimitCheck> {
  const access = await getUserAccess(userId);

  if (access.hasFullAccess || access.isPaidUser) {
    return { allowed: true, plan: access.subscriptionPlan };
  }

  return {
    allowed: false,
    reason: 'This feature requires a paid subscription. Upgrade to Storyteller or above.',
    plan: access.subscriptionPlan,
  };
}

/**
 * Get user's remaining generation quota for display purposes.
 */
export async function getUserQuota(userId: string) {
  const access = await getUserAccess(userId);
  const plan = access.subscriptionPlan.toLowerCase();
  const isUnlimited = access.hasFullAccess;

  const videoLimit = isUnlimited ? -1 : (MONTHLY_VIDEO_LIMITS[plan] ?? 0);
  const rerollLimit = isUnlimited ? -1 : (REROLL_LIMITS[plan] ?? 0);
  const aiBookLimit = isUnlimited ? -1 : (AI_BOOK_LIMITS[plan] ?? 0);

  const videosUsed = isUnlimited ? 0 : await getMonthlyVideoCount(userId);
  const aiBooksUsed = isUnlimited ? 0 : await getMonthlyAIBookCount(userId);

  return {
    plan: access.subscriptionPlan,
    isUnlimited,
    videos: {
      used: videosUsed,
      limit: videoLimit,
      remaining: videoLimit === -1 ? -1 : Math.max(0, videoLimit - videosUsed),
    },
    rerollsPerScene: rerollLimit,
    aiBooks: {
      used: aiBooksUsed,
      limit: aiBookLimit,
      remaining: aiBookLimit === -1 ? -1 : Math.max(0, aiBookLimit - aiBooksUsed),
    },
  };
}

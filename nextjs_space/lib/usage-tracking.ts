import { prisma } from './prisma';

// Cost estimates in cents per unit
export const COST_RATES = {
  // LLM costs
  scene_analysis: {
    model: 'gpt-4.1-mini',
    costPerCall: 2, // ~$0.02 per analysis
  },
  
  // Image generation
  image_generation: {
    model: 'gpt-5.1',
    costPerImage: 8, // ~$0.08 per HD image
  },
  
  // TTS (free via Edge TTS)
  tts: {
    model: 'msedge-tts',
    costPerMinute: 0, // FREE
  },
  
  // Video assembly (included in Abacus)
  video_assembly: {
    model: 'ffmpeg-api',
    costPerVideo: 0, // Included
  },

  // Luma AI motion video
  luma_motion_video: {
    model: 'ray-flash-2',
    costPerClip: 24, // ~$0.24 per 5-sec clip
  },
};

// Credit pricing (what users pay)
export const CREDIT_PRICING = {
  // 1 credit = $0.01 (1 cent)
  scene_analysis: 5,     // 5 credits ($0.05)
  image_per_scene: 15,   // 15 credits per image ($0.15)
  chapter_slideshow: 50, // 50 credits for full chapter slideshow ($0.50)
  chapter_cinematic: 100, // 100 credits for cinematic version ($1.00)
};

export interface UsageLogParams {
  userId: string;
  projectId?: string;
  operationType: 'scene_analysis' | 'image_generation' | 'tts' | 'video_assembly' | 'luma_motion_video';
  model?: string;
  inputTokens?: number;
  outputTokens?: number;
  imageCount?: number;
  audioDuration?: number;
  metadata?: Record<string, unknown>;
  status?: 'pending' | 'completed' | 'failed';
  errorMessage?: string;
}

/**
 * Log a usage record and calculate estimated cost
 */
export async function logUsage(params: UsageLogParams) {
  const {
    userId,
    projectId,
    operationType,
    model,
    inputTokens = 0,
    outputTokens = 0,
    imageCount = 0,
    audioDuration = 0,
    metadata,
    status = 'completed',
    errorMessage,
  } = params;

  // Calculate estimated cost based on operation type
  let estimatedCost = 0;
  
  switch (operationType) {
    case 'scene_analysis':
      estimatedCost = COST_RATES.scene_analysis.costPerCall;
      break;
    case 'image_generation':
      estimatedCost = COST_RATES.image_generation.costPerImage * imageCount;
      break;
    case 'tts':
      estimatedCost = 0; // Free via Edge TTS
      break;
    case 'video_assembly':
      estimatedCost = 0; // Included in Abacus
      break;
    case 'luma_motion_video':
      estimatedCost = 24; // ~$0.24 per 5-sec clip (Ray Flash 2)
      break;
  }

  const record = await prisma.usageRecord.create({
    data: {
      userId,
      projectId,
      operationType,
      model: model || (COST_RATES as Record<string, { model?: string }>)[operationType]?.model || 'unknown',
      inputTokens,
      outputTokens,
      imageCount,
      audioDuration,
      estimatedCost,
      metadata: metadata ? JSON.stringify(metadata) : null,
      status,
      errorMessage,
    },
  });

  // Update project total cost if projectId provided
  if (projectId && status === 'completed') {
    await prisma.project.update({
      where: { id: projectId },
      data: {
        totalCost: { increment: estimatedCost },
      },
    });
  }

  return record;
}

/**
 * Get usage summary for a user
 */
export async function getUserUsageSummary(userId: string, days = 30) {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const records = await prisma.usageRecord.findMany({
    where: {
      userId,
      createdAt: { gte: since },
      status: 'completed',
    },
    select: {
      operationType: true,
      estimatedCost: true,
      imageCount: true,
      audioDuration: true,
    },
  });

  const summary = {
    totalCostCents: 0,
    totalImages: 0,
    totalAudioMinutes: 0,
    byOperation: {} as Record<string, { count: number; costCents: number }>,
  };

  for (const record of records) {
    summary.totalCostCents += record.estimatedCost;
    summary.totalImages += record.imageCount;
    summary.totalAudioMinutes += record.audioDuration / 60;

    if (!summary.byOperation[record.operationType]) {
      summary.byOperation[record.operationType] = { count: 0, costCents: 0 };
    }
    summary.byOperation[record.operationType].count++;
    summary.byOperation[record.operationType].costCents += record.estimatedCost;
  }

  return {
    ...summary,
    totalCostDollars: (summary.totalCostCents / 100).toFixed(2),
    totalAudioMinutes: Math.round(summary.totalAudioMinutes * 10) / 10,
  };
}

/**
 * Get project cost breakdown
 */
export async function getProjectCostBreakdown(projectId: string) {
  const records = await prisma.usageRecord.findMany({
    where: { projectId, status: 'completed' },
    orderBy: { createdAt: 'asc' },
  });

  const breakdown = {
    sceneAnalysis: { count: 0, costCents: 0 },
    imageGeneration: { count: 0, images: 0, costCents: 0 },
    tts: { count: 0, durationSeconds: 0, costCents: 0 },
    videoAssembly: { count: 0, costCents: 0 },
    lumaMotionVideo: { count: 0, costCents: 0 },
    totalCostCents: 0,
  };

  for (const record of records) {
    breakdown.totalCostCents += record.estimatedCost;

    switch (record.operationType) {
      case 'scene_analysis':
        breakdown.sceneAnalysis.count++;
        breakdown.sceneAnalysis.costCents += record.estimatedCost;
        break;
      case 'image_generation':
        breakdown.imageGeneration.count++;
        breakdown.imageGeneration.images += record.imageCount;
        breakdown.imageGeneration.costCents += record.estimatedCost;
        break;
      case 'tts':
        breakdown.tts.count++;
        breakdown.tts.durationSeconds += record.audioDuration;
        breakdown.tts.costCents += record.estimatedCost;
        break;
      case 'video_assembly':
        breakdown.videoAssembly.count++;
        breakdown.videoAssembly.costCents += record.estimatedCost;
        break;
      case 'luma_motion_video':
        breakdown.lumaMotionVideo.count++;
        breakdown.lumaMotionVideo.costCents += record.estimatedCost;
        break;
    }
  }

  return {
    ...breakdown,
    totalCostDollars: (breakdown.totalCostCents / 100).toFixed(2),
  };
}

/**
 * Deduct credits from user and log transaction
 */
export async function deductCredits(
  userId: string,
  amount: number,
  referenceType: string,
  referenceId: string,
  description: string
) {
  // Get current balance
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { credits: true },
  });

  if (!user) throw new Error('User not found');

  const newBalance = user.credits - amount;
  if (newBalance < 0) throw new Error('Insufficient credits');

  // Update user credits and log transaction
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { credits: newBalance },
    }),
    prisma.creditTransaction.create({
      data: {
        userId,
        type: 'usage',
        amount: -amount,
        balanceAfter: newBalance,
        referenceType,
        referenceId,
        description,
      },
    }),
  ]);

  return { newBalance, deducted: amount };
}

/**
 * Add credits to user (purchase, bonus, etc.)
 */
export async function addCredits(
  userId: string,
  amount: number,
  type: 'purchase' | 'bonus' | 'refund' | 'subscription',
  description: string,
  options?: {
    stripePaymentId?: string;
    pricePaid?: number;
    referenceType?: string;
    referenceId?: string;
  }
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { credits: true },
  });

  if (!user) throw new Error('User not found');

  const newBalance = user.credits + amount;

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { credits: newBalance },
    }),
    prisma.creditTransaction.create({
      data: {
        userId,
        type,
        amount,
        balanceAfter: newBalance,
        description,
        stripePaymentId: options?.stripePaymentId,
        pricePaid: options?.pricePaid,
        referenceType: options?.referenceType,
        referenceId: options?.referenceId,
      },
    }),
  ]);

  return { newBalance, added: amount };
}

/**
 * Get credit transaction history
 */
export async function getCreditHistory(userId: string, limit = 50) {
  return prisma.creditTransaction.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
}

/**
 * Estimate cost for generating a chapter video
 */
export function estimateChapterCost(sceneCount: number, quality: 'slideshow' | 'cinematic') {
  const analysisCount = 1;
  const imageCount = sceneCount;
  
  const analysisCost = COST_RATES.scene_analysis.costPerCall * analysisCount;
  const imageCost = COST_RATES.image_generation.costPerImage * imageCount;
  const ttsCost = 0; // Free
  const assemblyCost = 0; // Included
  
  const totalCostCents = analysisCost + imageCost + ttsCost + assemblyCost;
  
  // Suggested retail price (with margin)
  const suggestedPriceCents = quality === 'cinematic' 
    ? CREDIT_PRICING.chapter_cinematic 
    : CREDIT_PRICING.chapter_slideshow;
  
  return {
    breakdown: {
      analysis: analysisCost,
      images: imageCost,
      tts: ttsCost,
      assembly: assemblyCost,
    },
    totalCostCents,
    totalCostDollars: (totalCostCents / 100).toFixed(2),
    suggestedPriceCents,
    suggestedPriceDollars: (suggestedPriceCents / 100).toFixed(2),
    marginCents: suggestedPriceCents - totalCostCents,
    marginPercent: Math.round(((suggestedPriceCents - totalCostCents) / suggestedPriceCents) * 100),
  };
}

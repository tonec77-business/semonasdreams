import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { AESTHETIC_ENGINES, AestheticEngine } from '@/lib/aesthetic-engines';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = (session.user as { id?: string })?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Get user subscription to determine premium access
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { subscriptionPlan: true },
  });

  const PAID_PLANS = ['visionary', 'creator', 'pro', 'premium', 'enterprise'];
  const isPaidUser = user && PAID_PLANS.includes(user.subscriptionPlan?.toLowerCase() || '');

  // Try to get engines from database first, fall back to static library
  let engines: AestheticEngine[] = [];
  try {
    const dbEngines = await prisma.aestheticEngine.findMany({
      where: { isActive: true },
      orderBy: { displayName: 'asc' },
    });

    if (dbEngines.length > 0) {
      engines = dbEngines.map(e => ({
        id: e.id,
        name: e.name,
        displayName: e.displayName,
        description: e.description || '',
        category: e.category as 'standard' | 'premium' | 'custom',
        stylePrompt: e.stylePrompt,
        negativePrompt: e.negativePrompt || '',
        colorPalette: e.colorPalette ? JSON.parse(e.colorPalette) : { primary: '#000', secondary: '#fff', accent: '#gold' },
        previewImageUrl: e.previewImageUrl || undefined,
        isPremium: e.isPremium,
      }));
    } else {
      engines = AESTHETIC_ENGINES;
    }
  } catch {
    engines = AESTHETIC_ENGINES;
  }

  // Filter based on subscription
  const accessibleEngines = engines.map(e => ({
    ...e,
    isLocked: e.isPremium && !isPaidUser,
  }));

  return NextResponse.json({
    engines: accessibleEngines,
    isPaidUser,
  });
}

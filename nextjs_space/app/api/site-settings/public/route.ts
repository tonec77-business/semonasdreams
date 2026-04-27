import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

/* All feature flag keys with their default boolean values */
const FEATURE_FLAGS: Record<string, boolean> = {
  pricing_page_enabled: false,
  feature_snap: true,
  feature_full_movie: true,
  feature_animated: true,
  feature_showcase: true,
  feature_what_if: true,
  feature_challenges: true,
  feature_book_club: true,
  feature_collab: true,
  feature_friends: true,
  feature_blog: true,
  feature_faq: true,
  feature_compare: true,
};

// Public endpoint to check feature flags (no auth required)
export async function GET() {
  try {
    const settings = await prisma.siteSetting.findMany({
      where: { key: { in: Object.keys(FEATURE_FLAGS) } },
    });
    const result: Record<string, boolean> = { ...FEATURE_FLAGS };
    for (const s of settings) {
      result[s.key] = s.value === 'true';
    }
    return NextResponse.json(result);
  } catch (e) {
    console.error('Public site-settings error', e);
    return NextResponse.json(FEATURE_FLAGS);
  }
}

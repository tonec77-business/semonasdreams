export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { getUserUsageSummary, getCreditHistory, estimateChapterCost } from '@/lib/usage-tracking';
import { getUserQuota } from '@/lib/usage-limits';

// GET /api/usage - Get user's usage summary and credit history
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '30', 10);

    const [usageSummary, creditHistory, quota] = await Promise.all([
      getUserUsageSummary(userId, days),
      getCreditHistory(userId, 20),
      getUserQuota(userId),
    ]);

    // Add pricing estimates for display
    const pricing = {
      chapterSlideshow: estimateChapterCost(6, 'slideshow'),
      chapterCinematic: estimateChapterCost(6, 'cinematic'),
    };

    return NextResponse.json({
      usage: usageSummary,
      transactions: creditHistory,
      pricing,
      quota,
    });
  } catch (err) {
    console.error('Usage fetch error:', err);
    return NextResponse.json({ error: 'Failed to fetch usage' }, { status: 500 });
  }
}

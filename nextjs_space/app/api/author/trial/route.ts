export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

/**
 * POST /api/author/trial
 * Grant the author their first-month-free Storyteller trial
 * after they upload their first full book.
 */
export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = session.user as { id?: string; role?: string; email?: string };
    if (!user.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Fetch user data
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        role: true,
        authorTrialUsed: true,
        authorTrialEndsAt: true,
        subscriptionPlan: true,
        subscriptionStatus: true,
      },
    });

    if (!dbUser) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    // Only authors can use this
    if (dbUser.role !== 'author' && dbUser.role !== 'admin') {
      return NextResponse.json({ error: 'Only authors can claim the free trial' }, { status: 403 });
    }

    // Check if already used
    if (dbUser.authorTrialUsed) {
      return NextResponse.json({ error: 'You have already used your first-month-free trial' }, { status: 400 });
    }

    // Check if already on a paid plan
    const paidPlans = ['storyteller', 'visionary', 'studio', 'creator', 'pro', 'premium', 'enterprise'];
    if (paidPlans.includes(dbUser.subscriptionPlan?.toLowerCase() || '') && dbUser.subscriptionStatus === 'active') {
      return NextResponse.json({ error: 'You are already on a paid plan' }, { status: 400 });
    }

    // Verify the author has at least one book with chapters
    const bookCount = await prisma.book.count({
      where: {
        userId: user.id,
        totalChapters: { gt: 0 },
        status: 'active',
      },
    });

    if (bookCount === 0) {
      return NextResponse.json({
        error: 'Upload your first full book to unlock the free trial',
      }, { status: 400 });
    }

    // Grant the trial: Storyteller plan for 30 days
    const trialEndsAt = new Date();
    trialEndsAt.setDate(trialEndsAt.getDate() + 30);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        authorTrialUsed: true,
        authorTrialEndsAt: trialEndsAt,
        authorTrialPlan: 'storyteller',
        subscriptionPlan: 'storyteller',
        subscriptionStatus: 'trialing',
      },
    });

    return NextResponse.json({
      message: 'Congratulations! Your free month of Storyteller has been activated.',
      trialEndsAt: trialEndsAt.toISOString(),
      plan: 'storyteller',
    });
  } catch (err: unknown) {
    console.error('Author trial error:', err);
    return NextResponse.json({ error: 'Failed to activate trial' }, { status: 500 });
  }
}

/**
 * GET /api/author/trial
 * Check author trial status.
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = session.user as { id?: string };
    if (!user.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        authorTrialUsed: true,
        authorTrialEndsAt: true,
        authorTrialPlan: true,
        subscriptionPlan: true,
        subscriptionStatus: true,
        role: true,
      },
    });

    if (!dbUser) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const bookCount = await prisma.book.count({
      where: { userId: user.id, totalChapters: { gt: 0 }, status: 'active' },
    });

    const isTrialActive = dbUser.authorTrialEndsAt && new Date(dbUser.authorTrialEndsAt) > new Date();

    return NextResponse.json({
      trialUsed: dbUser.authorTrialUsed,
      trialActive: isTrialActive,
      trialEndsAt: dbUser.authorTrialEndsAt,
      trialPlan: dbUser.authorTrialPlan,
      currentPlan: dbUser.subscriptionPlan,
      subscriptionStatus: dbUser.subscriptionStatus,
      hasUploadedBook: bookCount > 0,
      isAuthor: dbUser.role === 'author' || dbUser.role === 'admin',
    });
  } catch (err: unknown) {
    console.error('Author trial status error:', err);
    return NextResponse.json({ error: 'Failed to check trial status' }, { status: 500 });
  }
}

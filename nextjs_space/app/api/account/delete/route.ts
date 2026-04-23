export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

/**
 * POST /api/account/delete
 *
 * Permanently deletes the currently authenticated user's account and all
 * associated data. Required by Google Play Store policy (July 2024+):
 * users must be able to initiate account deletion from a web URL
 * without contacting support.
 *
 * Body: { confirmation: 'DELETE' }
 *
 * Returns: { success: true } on success, or an error.
 *
 * NOTE: Prisma's onDelete cascade relations on the User model will
 * automatically delete related records (projects, books, scenes, etc.)
 * when the user row is deleted. Any relations that are configured
 * as SetNull or Restrict must be handled explicitly here; we use a
 * best-effort approach to remove everything we know about.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    if (body?.confirmation !== 'DELETE') {
      return NextResponse.json({ error: 'Confirmation text mismatch' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true, email: true, role: true },
    });

    if (!user) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    // Guardrail: never let an admin delete themselves via this endpoint
    // (they'd lock themselves out of the admin panel by accident).
    if (user.role === 'admin') {
      return NextResponse.json(
        {
          error:
            'Admin accounts cannot self-delete. Please demote the account first or contact support@semonasdreams.com.',
        },
        { status: 403 }
      );
    }

    // Anonymize the email so the row can be safely removed even if some
    // downstream dependency blocks a hard delete. We use a timestamped
    // suffix so the email constraint (unique) doesn't trip.
    const anonymizedEmail = `deleted-${user.id}-${Date.now()}@deleted.semonasdreams.com`;

    // Best-effort deletion. We rely on Prisma cascade relations defined
    // in schema.prisma to sweep children (projects, books, scenes,
    // generated content records, etc.). If an unforeseen relation
    // prevents the hard delete, we fall back to anonymization so the
    // user still has a complete privacy-compliant record.
    try {
      await prisma.user.delete({ where: { id: user.id } });
    } catch (deleteErr: any) {
      console.warn('[account/delete] hard delete blocked, falling back to anonymization', {
        userId: user.id,
        err: deleteErr?.message,
      });
      await prisma.user.update({
        where: { id: user.id },
        data: {
          email: anonymizedEmail,
          name: 'Deleted User',
          password: '__deleted__',
          bio: null,
          profileImagePath: null,
          profileImageUrl: null,
          phoneNumber: null,
          paypalEmail: null,
          isPublicProfile: false,
          isVIP: false,
          vipType: null,
          vipReason: null,
          referralCode: null,
          stripeCustomerId: null,
          stripeSubscriptionId: null,
          subscriptionStatus: 'deleted',
          notifyEmail: false,
          notifySms: false,
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('[account/delete] unexpected error', err);
    return NextResponse.json(
      { error: 'Deletion failed. Please email support@semonasdreams.com and we will process your request within 30 days.' },
      { status: 500 }
    );
  }
}

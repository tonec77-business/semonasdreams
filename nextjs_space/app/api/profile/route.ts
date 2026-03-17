import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { sanitizeInput, generateReferralCode, getSecurityHeaders } from '@/lib/security';

export const dynamic = 'force-dynamic';

// GET - Fetch current user's profile
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: getSecurityHeaders() });
    }

    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401, headers: getSecurityHeaders() });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        bio: true,
        profileImageUrl: true,
        isPublicProfile: true,
        referralCode: true,
        referralDiscount: true,
        subscriptionPlan: true,
        credits: true,
        createdAt: true,
        phoneNumber: true,
        notifyEmail: true,
        notifySms: true,
        _count: {
          select: {
            books: true,
            projects: true,
            referrals: true,
            friendsInitiated: { where: { status: 'accepted' } },
            friendsReceived: { where: { status: 'accepted' } },
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404, headers: getSecurityHeaders() });
    }

    // Generate referral code if doesn't exist
    let referralCode = user.referralCode;
    if (!referralCode) {
      referralCode = generateReferralCode(userId);
      await prisma.user.update({
        where: { id: userId },
        data: { referralCode },
      });
    }

    return NextResponse.json({
      ...user,
      referralCode,
      friendCount: user._count.friendsInitiated + user._count.friendsReceived,
    }, { headers: getSecurityHeaders() });
  } catch (error) {
    console.error('Profile fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch profile' }, { status: 500, headers: getSecurityHeaders() });
  }
}

// PATCH - Update profile
export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: getSecurityHeaders() });
    }

    const userId = (session.user as { id?: string })?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401, headers: getSecurityHeaders() });
    }

    const body = await req.json();
    const { name, bio, profileImageUrl, profileImagePath, isPublicProfile, phoneNumber, notifyEmail, notifySms } = body;

    const updateData: Record<string, unknown> = {};

    if (name !== undefined) {
      updateData.name = sanitizeInput(name).slice(0, 100);
    }
    if (bio !== undefined) {
      updateData.bio = sanitizeInput(bio).slice(0, 1000);
    }
    if (profileImageUrl !== undefined) {
      updateData.profileImageUrl = profileImageUrl;
    }
    if (profileImagePath !== undefined) {
      updateData.profileImagePath = profileImagePath;
    }
    if (isPublicProfile !== undefined) {
      updateData.isPublicProfile = Boolean(isPublicProfile);
    }
    if (phoneNumber !== undefined) {
      updateData.phoneNumber = phoneNumber ? sanitizeInput(phoneNumber).slice(0, 20) : null;
    }
    if (notifyEmail !== undefined) {
      updateData.notifyEmail = Boolean(notifyEmail);
    }
    if (notifySms !== undefined) {
      updateData.notifySms = Boolean(notifySms);
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        bio: true,
        profileImageUrl: true,
        isPublicProfile: true,
      },
    });

    return NextResponse.json({ success: true, user }, { headers: getSecurityHeaders() });
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500, headers: getSecurityHeaders() });
  }
}

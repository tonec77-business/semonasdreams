import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface SessionUser {
  id?: string;
  role?: string;
}

// GET - Get user's VIP status
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const sessionUser = session?.user as SessionUser;
    if (!sessionUser?.id || sessionUser?.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        name: true,
        email: true,
        isVIP: true,
        vipType: true,
        vipExpiresAt: true,
        vipGrantedBy: true,
        vipReason: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error('Error fetching VIP status:', error);
    return NextResponse.json(
      { error: 'Failed to fetch VIP status' },
      { status: 500 }
    );
  }
}

// POST - Grant VIP status to a user
export async function POST(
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
    const { vipType, durationDays, reason } = body;

    // Validate vipType
    if (!vipType || !['limited', 'forever'].includes(vipType)) {
      return NextResponse.json(
        { error: 'Invalid VIP type. Must be "limited" or "forever"' },
        { status: 400 }
      );
    }

    // If limited, require duration
    let vipExpiresAt: Date | null = null;
    if (vipType === 'limited') {
      if (!durationDays || durationDays <= 0) {
        return NextResponse.json(
          { error: 'Duration in days is required for limited VIP' },
          { status: 400 }
        );
      }
      vipExpiresAt = new Date();
      vipExpiresAt.setDate(vipExpiresAt.getDate() + durationDays);
    }

    // Check user exists
    const existingUser = await prisma.user.findUnique({
      where: { id: params.id },
    });

    if (!existingUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Update user VIP status
    const user = await prisma.user.update({
      where: { id: params.id },
      data: {
        isVIP: true,
        vipType: vipType,
        vipExpiresAt: vipExpiresAt,
        vipGrantedBy: sessionUser.id,
        vipReason: reason || null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        isVIP: true,
        vipType: true,
        vipExpiresAt: true,
        vipGrantedBy: true,
        vipReason: true,
      },
    });

    return NextResponse.json({
      message: 'VIP status granted successfully',
      user,
    });
  } catch (error) {
    console.error('Error granting VIP status:', error);
    return NextResponse.json(
      { error: 'Failed to grant VIP status' },
      { status: 500 }
    );
  }
}

// DELETE - Revoke VIP status
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const sessionUser = session?.user as SessionUser;
    if (!sessionUser?.id || sessionUser?.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.update({
      where: { id: params.id },
      data: {
        isVIP: false,
        vipType: null,
        vipExpiresAt: null,
        vipGrantedBy: null,
        vipReason: null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        isVIP: true,
      },
    });

    return NextResponse.json({
      message: 'VIP status revoked',
      user,
    });
  } catch (error) {
    console.error('Error revoking VIP status:', error);
    return NextResponse.json(
      { error: 'Failed to revoke VIP status' },
      { status: 500 }
    );
  }
}

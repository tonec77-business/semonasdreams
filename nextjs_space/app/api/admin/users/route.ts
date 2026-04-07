import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface SessionUser {
  id?: string;
  role?: string;
}

// GET - List all users (admin only) with optional filters
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const sessionUser = session?.user as SessionUser;
    if (!sessionUser?.id || sessionUser?.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const vipOnly = searchParams.get('vipOnly') === 'true';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const skip = (page - 1) * limit;

    // Hide internal test/seed accounts and automated test users from admin view
    const HIDDEN_EMAILS = ['john@doe.com', 'author@semonasdreams.com'];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const andConditions: any[] = [
      { email: { notIn: HIDDEN_EMAILS } },
      { NOT: { email: { endsWith: '@example.com' } } },
      { NOT: { AND: [{ email: { contains: 'testuser' } }, { name: 'Test User' }] } },
    ];

    if (search) {
      andConditions.push({
        OR: [
          { email: { contains: search, mode: 'insensitive' } },
          { name: { contains: search, mode: 'insensitive' } },
        ],
      });
    }

    if (vipOnly) {
      andConditions.push({ isVIP: true });
    }

    // Support filtering by plan
    const planFilter = searchParams.get('plan');
    if (planFilter && planFilter !== 'all') {
      andConditions.push({ subscriptionPlan: planFilter });
    }

    // Support filtering by role
    const roleFilter = searchParams.get('role');
    if (roleFilter && roleFilter !== 'all') {
      andConditions.push({ role: roleFilter });
    }

    const where = { AND: andConditions };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isVIP: true,
          vipType: true,
          vipExpiresAt: true,
          vipReason: true,
          subscriptionPlan: true,
          subscriptionStatus: true,
          credits: true,
          createdAt: true,
          _count: {
            select: {
              books: true,
              projects: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.user.count({ where }),
    ]);

    return NextResponse.json({
      users,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { error: 'Failed to fetch users' },
      { status: 500 }
    );
  }
}

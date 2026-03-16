export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

// GET /api/admin/usage - Admin dashboard for platform-wide usage stats
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = session.user as { id?: string; role?: string };
    if (user.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '30', 10);

    const since = new Date();
    since.setDate(since.getDate() - days);

    // Platform-wide stats
    const [usageRecords, totalProjects, activeUsers, revenueData] = await Promise.all([
      // Usage records aggregation
      prisma.usageRecord.groupBy({
        by: ['operationType'],
        where: { createdAt: { gte: since }, status: 'completed' },
        _sum: { estimatedCost: true, imageCount: true },
        _count: true,
      }),

      // Total projects created
      prisma.project.count({
        where: { createdAt: { gte: since } },
      }),

      // Active users (users with projects)
      prisma.project.groupBy({
        by: ['userId'],
        where: { createdAt: { gte: since } },
      }),

      // Revenue from credit transactions
      prisma.creditTransaction.aggregate({
        where: {
          type: 'purchase',
          createdAt: { gte: since },
        },
        _sum: { pricePaid: true },
      }),
    ]);

    // Calculate totals
    let totalCostCents = 0;
    let totalImages = 0;
    const operationBreakdown: Record<string, { count: number; costCents: number; images: number }> = {};

    for (const record of usageRecords) {
      const cost = record._sum.estimatedCost || 0;
      const images = record._sum.imageCount || 0;
      totalCostCents += cost;
      totalImages += images;
      operationBreakdown[record.operationType] = {
        count: record._count,
        costCents: cost,
        images,
      };
    }

    // Daily breakdown for charts
    const dailyUsage = await prisma.$queryRaw<Array<{ date: string; cost: number; count: number }>>` 
      SELECT 
        DATE("createdAt") as date,
        SUM("estimatedCost") as cost,
        COUNT(*) as count
      FROM "UsageRecord"
      WHERE "createdAt" >= ${since}
        AND "status" = 'completed'
      GROUP BY DATE("createdAt")
      ORDER BY date DESC
      LIMIT 30
    `;

    return NextResponse.json({
      period: { days, since: since.toISOString() },
      overview: {
        totalCostCents,
        totalCostDollars: (totalCostCents / 100).toFixed(2),
        totalImages,
        totalProjects,
        activeUsers: activeUsers.length,
        revenueCents: revenueData._sum.pricePaid || 0,
        revenueDollars: ((revenueData._sum.pricePaid || 0) / 100).toFixed(2),
        profitCents: (revenueData._sum.pricePaid || 0) - totalCostCents,
        profitDollars: (((revenueData._sum.pricePaid || 0) - totalCostCents) / 100).toFixed(2),
      },
      operationBreakdown,
      dailyUsage: dailyUsage.map((d) => ({
        date: d.date,
        costDollars: (Number(d.cost) / 100).toFixed(2),
        operations: Number(d.count),
      })),
    });
  } catch (err) {
    console.error('Admin usage fetch error:', err);
    return NextResponse.json({ error: 'Failed to fetch admin usage stats' }, { status: 500 });
  }
}

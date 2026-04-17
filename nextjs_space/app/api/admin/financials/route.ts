import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { COST_RATES } from '@/lib/usage-tracking';
import { CREDIT_COSTS } from '@/lib/usage-limits';

export const dynamic = 'force-dynamic';

// Monthly subscription prices in cents
const PLAN_PRICES: Record<string, { monthly: number; annual: number }> = {
  dreamer:     { monthly: 0,     annual: 0 },
  storyteller: { monthly: 1299,  annual: 999 },   // $12.99/mo or $9.99/mo billed annually
  visionary:   { monthly: 2999,  annual: 2399 },  // $29.99/mo or $23.99/mo
  studio:      { monthly: 5999,  annual: 4799 },   // $59.99/mo or $47.99/mo
};

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user || (session.user as any).role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const months = parseInt(searchParams.get('months') || '6', 10);

  const now = new Date();
  const startDate = new Date(now.getFullYear(), now.getMonth() - months + 1, 1);

  // ─── 1. SUBSCRIBER REVENUE (Monthly Recurring Revenue) ───
  const subscribers = await prisma.user.findMany({
    where: {
      subscriptionPlan: { not: 'dreamer' },
      subscriptionStatus: 'active',
    },
    select: {
      id: true,
      subscriptionPlan: true,
      billingInterval: true,
      createdAt: true,
    },
  });

  // Calculate current MRR
  let currentMRR = 0;
  const planBreakdown: Record<string, { count: number; mrr: number }> = {};
  for (const sub of subscribers) {
    const plan = sub.subscriptionPlan.toLowerCase();
    const prices = PLAN_PRICES[plan] || PLAN_PRICES.dreamer;
    const interval = sub.billingInterval || 'monthly';
    const monthlyRevenue = interval === 'annual' ? prices.annual : prices.monthly;
    currentMRR += monthlyRevenue;
    if (!planBreakdown[plan]) planBreakdown[plan] = { count: 0, mrr: 0 };
    planBreakdown[plan].count++;
    planBreakdown[plan].mrr += monthlyRevenue;
  }

  // ─── 2. CREDIT PURCHASE REVENUE ───
  const creditPurchases = await prisma.creditTransaction.findMany({
    where: {
      type: 'purchase',
      createdAt: { gte: startDate },
      pricePaid: { not: null },
    },
    select: {
      pricePaid: true,
      amount: true,
      createdAt: true,
    },
  });

  // ─── 3. API COSTS (from UsageRecord.estimatedCost) ───
  const usageRecords = await prisma.usageRecord.findMany({
    where: {
      createdAt: { gte: startDate },
    },
    select: {
      operationType: true,
      estimatedCost: true,
      imageCount: true,
      audioDuration: true,
      createdAt: true,
      status: true,
    },
  });

  // ─── 4. PROJECT STATS ───
  const projects = await prisma.project.findMany({
    where: {
      createdAt: { gte: startDate },
    },
    select: {
      status: true,
      totalCost: true,
      videoQuality: true,
      createdAt: true,
      userId: true,
    },
  });

  // ─── 5. USER GROWTH ───
  const allUsers = await prisma.user.findMany({
    select: {
      createdAt: true,
      subscriptionPlan: true,
      subscriptionStatus: true,
    },
  });

  // ─── AGGREGATE BY MONTH ───
  const monthlyData: Record<string, {
    month: string;
    subscriptionRevenue: number;
    creditRevenue: number;
    totalRevenue: number;
    apiCosts: number;
    profit: number;
    margin: number;
    projects: number;
    completedProjects: number;
    failedProjects: number;
    newUsers: number;
    costBreakdown: Record<string, number>;
  }> = {};

  // Initialize months
  for (let i = 0; i < months; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - months + 1 + i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    monthlyData[key] = {
      month: key,
      subscriptionRevenue: 0,
      creditRevenue: 0,
      totalRevenue: 0,
      apiCosts: 0,
      profit: 0,
      margin: 0,
      projects: 0,
      completedProjects: 0,
      failedProjects: 0,
      newUsers: 0,
      costBreakdown: {},
    };
  }

  // Add estimated subscription revenue per month (for active subscribers who existed that month)
  for (const sub of subscribers) {
    const plan = sub.subscriptionPlan.toLowerCase();
    const prices = PLAN_PRICES[plan] || PLAN_PRICES.dreamer;
    const interval = sub.billingInterval || 'monthly';
    const monthlyRevenue = interval === 'annual' ? prices.annual : prices.monthly;
    
    for (const key of Object.keys(monthlyData)) {
      const [y, m] = key.split('-').map(Number);
      const monthStart = new Date(y, m - 1, 1);
      // Only count if user signed up before the end of that month
      if (sub.createdAt <= new Date(y, m, 0)) {
        monthlyData[key].subscriptionRevenue += monthlyRevenue;
      }
    }
  }

  // Credit purchases
  for (const cp of creditPurchases) {
    const key = `${cp.createdAt.getFullYear()}-${String(cp.createdAt.getMonth() + 1).padStart(2, '0')}`;
    if (monthlyData[key]) {
      monthlyData[key].creditRevenue += cp.pricePaid || 0;
    }
  }

  // Usage costs
  for (const rec of usageRecords) {
    const key = `${rec.createdAt.getFullYear()}-${String(rec.createdAt.getMonth() + 1).padStart(2, '0')}`;
    if (monthlyData[key]) {
      monthlyData[key].apiCosts += rec.estimatedCost;
      const opType = rec.operationType;
      monthlyData[key].costBreakdown[opType] = (monthlyData[key].costBreakdown[opType] || 0) + rec.estimatedCost;
    }
  }

  // Projects
  for (const proj of projects) {
    const key = `${proj.createdAt.getFullYear()}-${String(proj.createdAt.getMonth() + 1).padStart(2, '0')}`;
    if (monthlyData[key]) {
      monthlyData[key].projects++;
      if (proj.status === 'completed') monthlyData[key].completedProjects++;
      if (proj.status === 'error') monthlyData[key].failedProjects++;
    }
  }

  // User growth
  for (const u of allUsers) {
    const key = `${u.createdAt.getFullYear()}-${String(u.createdAt.getMonth() + 1).padStart(2, '0')}`;
    if (monthlyData[key]) {
      monthlyData[key].newUsers++;
    }
  }

  // Calculate totals
  const monthlyArray = Object.values(monthlyData).sort((a, b) => a.month.localeCompare(b.month));
  for (const m of monthlyArray) {
    m.totalRevenue = m.subscriptionRevenue + m.creditRevenue;
    m.profit = m.totalRevenue - m.apiCosts;
    m.margin = m.totalRevenue > 0 ? Math.round((m.profit / m.totalRevenue) * 100) : 0;
  }

  // ─── AGGREGATE TOTALS ───
  const totalRevenue = monthlyArray.reduce((s, m) => s + m.totalRevenue, 0);
  const totalCosts = monthlyArray.reduce((s, m) => s + m.apiCosts, 0);
  const totalProfit = totalRevenue - totalCosts;

  // Cost breakdown by operation type
  const totalCostBreakdown: Record<string, number> = {};
  for (const rec of usageRecords) {
    totalCostBreakdown[rec.operationType] = (totalCostBreakdown[rec.operationType] || 0) + rec.estimatedCost;
  }

  // ─── UNIT ECONOMICS ───
  const totalCompletedProjects = projects.filter(p => p.status === 'completed').length;
  const avgCostPerVideo = totalCompletedProjects > 0 ? Math.round(totalCosts / totalCompletedProjects) : 0;
  const avgRevenuePerUser = subscribers.length > 0 ? Math.round(currentMRR / subscribers.length) : 0;

  // Quality tier distribution
  const qualityDistribution: Record<string, number> = {};
  for (const proj of projects) {
    const q = proj.videoQuality || 'auto';
    qualityDistribution[q] = (qualityDistribution[q] || 0) + 1;
  }

  return NextResponse.json({
    summary: {
      currentMRR,
      totalRevenue,
      totalCosts,
      totalProfit,
      profitMargin: totalRevenue > 0 ? Math.round((totalProfit / totalRevenue) * 100) : 0,
      totalUsers: allUsers.length,
      totalSubscribers: subscribers.length,
      totalProjects: projects.length,
      totalCompletedProjects,
      avgCostPerVideo,
      avgRevenuePerUser,
    },
    planBreakdown,
    costBreakdown: totalCostBreakdown,
    costRates: COST_RATES,
    creditCosts: CREDIT_COSTS,
    qualityDistribution,
    monthly: monthlyArray,
  });
}

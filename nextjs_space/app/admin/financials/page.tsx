'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import {
  DollarSign, TrendingUp, TrendingDown, Users, Film, ArrowLeft,
  Zap, AlertTriangle, BarChart3, PieChart, Activity, CreditCard,
} from 'lucide-react';
import Link from 'next/link';

interface MonthData {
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
}

interface FinancialData {
  summary: {
    currentMRR: number;
    totalRevenue: number;
    totalCosts: number;
    totalProfit: number;
    profitMargin: number;
    totalUsers: number;
    totalSubscribers: number;
    totalProjects: number;
    totalCompletedProjects: number;
    avgCostPerVideo: number;
    avgRevenuePerUser: number;
  };
  planBreakdown: Record<string, { count: number; mrr: number }>;
  costBreakdown: Record<string, number>;
  qualityDistribution: Record<string, number>;
  monthly: MonthData[];
}

function cents(v: number) {
  return `$${(v / 100).toFixed(2)}`;
}

function centsShort(v: number) {
  if (Math.abs(v) >= 100000) return `$${(v / 100000).toFixed(1)}k`;
  return `$${(v / 100).toFixed(2)}`;
}

// Simple bar chart component
function BarChart({ data, maxVal, color, label }: { data: number[]; maxVal: number; color: string; label: string }) {
  return (
    <div className="flex items-end gap-1 h-24">
      {data.map((v, i) => (
        <div
          key={i}
          className={`${color} rounded-t min-w-[12px] flex-1 transition-all`}
          style={{ height: `${Math.max(2, (v / (maxVal || 1)) * 100)}%` }}
          title={`${label}: ${cents(v)}`}
        />
      ))}
    </div>
  );
}

export default function FinancialsPage() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [data, setData] = useState<FinancialData | null>(null);
  const [loading, setLoading] = useState(true);
  const [months, setMonths] = useState(6);

  useEffect(() => {
    if (status === 'loading') return;
    if (!session?.user || (session.user as any).role !== 'admin') {
      router.push('/dashboard');
      return;
    }
    setLoading(true);
    fetch(`/api/admin/financials?months=${months}`)
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [session, status, router, months]);

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <div className="animate-pulse text-[#D4AF37]">Loading financials...</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <div className="text-red-400">Failed to load financial data</div>
      </div>
    );
  }

  const { summary, planBreakdown, costBreakdown, qualityDistribution, monthly } = data;
  const isProfit = summary.totalProfit >= 0;

  // Find max values for charts
  const maxRevenue = Math.max(...monthly.map(m => m.totalRevenue), 1);
  const maxCosts = Math.max(...monthly.map(m => m.apiCosts), 1);
  const maxChartVal = Math.max(maxRevenue, maxCosts);

  const OP_LABELS: Record<string, string> = {
    scene_analysis: 'Scene Analysis (LLM)',
    image_generation: 'Image Generation',
    tts: 'Text-to-Speech',
    video_assembly: 'FFmpeg Assembly',
    luma_motion_video: 'AI Motion Video',
  };

  const totalCostVal = Object.values(costBreakdown).reduce((s, v) => s + v, 0);

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      {/* Header */}
      <div className="border-b border-white/10 bg-[#0a0a0f]/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/director" className="p-2 rounded-lg hover:bg-white/5 transition">
              <ArrowLeft className="w-5 h-5 text-[#E5E4E2]/60" />
            </Link>
            <div>
              <h1 className="text-xl font-bold flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-[#D4AF37]" />
                Profit & Loss Dashboard
              </h1>
              <p className="text-xs text-[#E5E4E2]/40 mt-0.5">Revenue, costs, and unit economics</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {[3, 6, 12].map(m => (
              <button
                key={m}
                onClick={() => setMonths(m)}
                className={`px-3 py-1.5 text-xs rounded-lg border transition ${
                  months === m
                    ? 'border-[#D4AF37]/50 bg-[#D4AF37]/10 text-[#D4AF37]'
                    : 'border-white/10 text-[#E5E4E2]/50 hover:border-white/20'
                }`}
              >
                {m}mo
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* ─── TOP KPI CARDS ─── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* MRR */}
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
            <div className="flex items-center gap-2 text-xs text-[#E5E4E2]/50 mb-2">
              <CreditCard className="w-3.5 h-3.5" /> Current MRR
            </div>
            <div className="text-2xl font-bold text-[#D4AF37]">{cents(summary.currentMRR)}</div>
            <div className="text-xs text-[#E5E4E2]/40 mt-1">{summary.totalSubscribers} subscribers</div>
          </div>

          {/* Total Revenue */}
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
            <div className="flex items-center gap-2 text-xs text-[#E5E4E2]/50 mb-2">
              <DollarSign className="w-3.5 h-3.5" /> Total Revenue
            </div>
            <div className="text-2xl font-bold text-emerald-400">{cents(summary.totalRevenue)}</div>
            <div className="text-xs text-[#E5E4E2]/40 mt-1">{months}-month period</div>
          </div>

          {/* Total Costs */}
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
            <div className="flex items-center gap-2 text-xs text-[#E5E4E2]/50 mb-2">
              <Zap className="w-3.5 h-3.5" /> API Costs
            </div>
            <div className="text-2xl font-bold text-red-400">{cents(summary.totalCosts)}</div>
            <div className="text-xs text-[#E5E4E2]/40 mt-1">{cents(summary.avgCostPerVideo)} avg/video</div>
          </div>

          {/* Net Profit */}
          <div className={`rounded-xl border p-5 ${
            isProfit ? 'border-emerald-500/20 bg-emerald-500/[0.03]' : 'border-red-500/20 bg-red-500/[0.03]'
          }`}>
            <div className="flex items-center gap-2 text-xs text-[#E5E4E2]/50 mb-2">
              {isProfit ? <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> : <TrendingDown className="w-3.5 h-3.5 text-red-400" />}
              Net Profit
            </div>
            <div className={`text-2xl font-bold ${isProfit ? 'text-emerald-400' : 'text-red-400'}`}>
              {cents(summary.totalProfit)}
            </div>
            <div className="text-xs text-[#E5E4E2]/40 mt-1">{summary.profitMargin}% margin</div>
          </div>
        </div>

        {/* ─── MONTHLY P&L TABLE + CHART ─── */}
        <div className="rounded-xl border border-white/10 bg-white/[0.02] overflow-hidden">
          <div className="px-5 py-4 border-b border-white/10 flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#D4AF37]" />
            <h2 className="font-semibold">Monthly P&L</h2>
          </div>

          {/* Visual bar chart */}
          <div className="px-5 pt-4 pb-2">
            <div className="flex items-end gap-1 h-28">
              {monthly.map((m, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div className="flex gap-[2px] items-end w-full h-24">
                    {/* Revenue bar */}
                    <div
                      className="bg-emerald-500/70 rounded-t flex-1 transition-all"
                      style={{ height: `${Math.max(2, (m.totalRevenue / maxChartVal) * 100)}%` }}
                      title={`Revenue: ${cents(m.totalRevenue)}`}
                    />
                    {/* Cost bar */}
                    <div
                      className="bg-red-500/60 rounded-t flex-1 transition-all"
                      style={{ height: `${Math.max(2, (m.apiCosts / maxChartVal) * 100)}%` }}
                      title={`Costs: ${cents(m.apiCosts)}`}
                    />
                  </div>
                  <span className="text-[10px] text-[#E5E4E2]/30">
                    {m.month.split('-')[1]}/{m.month.split('-')[0].slice(2)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-4 mt-2 text-[10px] text-[#E5E4E2]/40">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-emerald-500/70" /> Revenue</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-red-500/60" /> API Costs</span>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[#E5E4E2]/40 text-xs border-t border-white/5">
                  <th className="text-left px-5 py-3 font-medium">Month</th>
                  <th className="text-right px-3 py-3 font-medium">Subs Revenue</th>
                  <th className="text-right px-3 py-3 font-medium">Credit Revenue</th>
                  <th className="text-right px-3 py-3 font-medium">Total Revenue</th>
                  <th className="text-right px-3 py-3 font-medium">API Costs</th>
                  <th className="text-right px-3 py-3 font-medium">Profit</th>
                  <th className="text-right px-3 py-3 font-medium">Margin</th>
                  <th className="text-right px-3 py-3 font-medium">Projects</th>
                  <th className="text-right px-5 py-3 font-medium">New Users</th>
                </tr>
              </thead>
              <tbody>
                {monthly.map((m) => (
                  <tr key={m.month} className="border-t border-white/5 hover:bg-white/[0.02] transition">
                    <td className="px-5 py-3 text-white font-medium">{m.month}</td>
                    <td className="text-right px-3 py-3 text-[#E5E4E2]/70">{cents(m.subscriptionRevenue)}</td>
                    <td className="text-right px-3 py-3 text-[#E5E4E2]/70">{cents(m.creditRevenue)}</td>
                    <td className="text-right px-3 py-3 text-emerald-400 font-medium">{cents(m.totalRevenue)}</td>
                    <td className="text-right px-3 py-3 text-red-400">{cents(m.apiCosts)}</td>
                    <td className={`text-right px-3 py-3 font-medium ${m.profit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {cents(m.profit)}
                    </td>
                    <td className={`text-right px-3 py-3 ${m.margin >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {m.margin}%
                    </td>
                    <td className="text-right px-3 py-3 text-[#E5E4E2]/70">
                      {m.completedProjects}/{m.projects}
                      {m.failedProjects > 0 && <span className="text-red-400 text-xs ml-1">({m.failedProjects} err)</span>}
                    </td>
                    <td className="text-right px-5 py-3 text-[#E5E4E2]/70">{m.newUsers}</td>
                  </tr>
                ))}
                {/* Totals row */}
                <tr className="border-t-2 border-[#D4AF37]/30 bg-[#D4AF37]/[0.03] font-semibold">
                  <td className="px-5 py-3 text-[#D4AF37]">TOTAL</td>
                  <td className="text-right px-3 py-3 text-[#E5E4E2]/80">
                    {cents(monthly.reduce((s, m) => s + m.subscriptionRevenue, 0))}
                  </td>
                  <td className="text-right px-3 py-3 text-[#E5E4E2]/80">
                    {cents(monthly.reduce((s, m) => s + m.creditRevenue, 0))}
                  </td>
                  <td className="text-right px-3 py-3 text-emerald-400">{cents(summary.totalRevenue)}</td>
                  <td className="text-right px-3 py-3 text-red-400">{cents(summary.totalCosts)}</td>
                  <td className={`text-right px-3 py-3 ${isProfit ? 'text-emerald-400' : 'text-red-400'}`}>
                    {cents(summary.totalProfit)}
                  </td>
                  <td className={`text-right px-3 py-3 ${summary.profitMargin >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {summary.profitMargin}%
                  </td>
                  <td className="text-right px-3 py-3 text-[#E5E4E2]/80">
                    {monthly.reduce((s, m) => s + m.completedProjects, 0)}/{monthly.reduce((s, m) => s + m.projects, 0)}
                  </td>
                  <td className="text-right px-5 py-3 text-[#E5E4E2]/80">
                    {monthly.reduce((s, m) => s + m.newUsers, 0)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* ─── BOTTOM ROW: Cost Breakdown + Plan Breakdown + Unit Economics ─── */}
        <div className="grid md:grid-cols-3 gap-6">
          {/* Cost Breakdown */}
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
            <h3 className="font-semibold flex items-center gap-2 mb-4">
              <PieChart className="w-4 h-4 text-red-400" /> Cost Breakdown
            </h3>
            <div className="space-y-3">
              {Object.entries(costBreakdown)
                .sort(([, a], [, b]) => b - a)
                .map(([op, cost]) => (
                  <div key={op}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-[#E5E4E2]/60">{OP_LABELS[op] || op}</span>
                      <span className="text-white font-medium">{cents(cost)}</span>
                    </div>
                    <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-red-500/60 rounded-full"
                        style={{ width: `${totalCostVal > 0 ? (cost / totalCostVal) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              {Object.keys(costBreakdown).length === 0 && (
                <p className="text-xs text-[#E5E4E2]/30">No usage data yet</p>
              )}
            </div>
          </div>

          {/* Subscription Breakdown */}
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
            <h3 className="font-semibold flex items-center gap-2 mb-4">
              <Users className="w-4 h-4 text-[#D4AF37]" /> Subscriber Breakdown
            </h3>
            <div className="space-y-3">
              {Object.entries(planBreakdown)
                .sort(([, a], [, b]) => b.mrr - a.mrr)
                .map(([plan, info]) => {
                  const colors: Record<string, string> = {
                    storyteller: 'bg-[#D4AF37]/60',
                    visionary: 'bg-purple-500/60',
                    studio: 'bg-emerald-500/60',
                  };
                  return (
                    <div key={plan}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-[#E5E4E2]/60 capitalize">{plan}</span>
                        <span className="text-white font-medium">
                          {info.count} users · {cents(info.mrr)}/mo
                        </span>
                      </div>
                      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${colors[plan] || 'bg-blue-500/60'} rounded-full`}
                          style={{ width: `${summary.currentMRR > 0 ? (info.mrr / summary.currentMRR) * 100 : 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              {Object.keys(planBreakdown).length === 0 && (
                <p className="text-xs text-[#E5E4E2]/30">No active subscribers</p>
              )}
              <div className="pt-3 mt-3 border-t border-white/5">
                <div className="flex justify-between text-xs">
                  <span className="text-[#E5E4E2]/40">Total Users</span>
                  <span className="text-white font-medium">{summary.totalUsers}</span>
                </div>
                <div className="flex justify-between text-xs mt-1">
                  <span className="text-[#E5E4E2]/40">Conversion Rate</span>
                  <span className="text-[#D4AF37] font-medium">
                    {summary.totalUsers > 0 ? ((summary.totalSubscribers / summary.totalUsers) * 100).toFixed(1) : 0}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Unit Economics */}
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
            <h3 className="font-semibold flex items-center gap-2 mb-4">
              <Film className="w-4 h-4 text-purple-400" /> Unit Economics
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="text-xs text-[#E5E4E2]/50">Avg Cost per Video</span>
                <span className="text-sm font-medium text-white">{cents(summary.avgCostPerVideo)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-[#E5E4E2]/50">Avg Revenue per Subscriber</span>
                <span className="text-sm font-medium text-white">{cents(summary.avgRevenuePerUser)}/mo</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-[#E5E4E2]/50">Total Videos Completed</span>
                <span className="text-sm font-medium text-white">{summary.totalCompletedProjects}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-[#E5E4E2]/50">Success Rate</span>
                <span className="text-sm font-medium text-emerald-400">
                  {summary.totalProjects > 0
                    ? ((summary.totalCompletedProjects / summary.totalProjects) * 100).toFixed(0)
                    : 0}%
                </span>
              </div>

              {/* Quality Distribution */}
              <div className="pt-3 mt-2 border-t border-white/5">
                <p className="text-xs text-[#E5E4E2]/40 mb-2">Quality Tier Usage</p>
                <div className="space-y-1.5">
                  {Object.entries(qualityDistribution)
                    .sort(([, a], [, b]) => b - a)
                    .map(([tier, count]) => (
                      <div key={tier} className="flex justify-between text-xs">
                        <span className="text-[#E5E4E2]/50 capitalize">{tier}</span>
                        <span className="text-white">{count}</span>
                      </div>
                    ))}
                </div>
              </div>

              {/* Cost Rate Reference */}
              <div className="pt-3 mt-2 border-t border-white/5">
                <p className="text-xs text-[#E5E4E2]/40 mb-2">Your Cost Rates</p>
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#E5E4E2]/40">LLM (scene analysis)</span>
                    <span className="text-[#E5E4E2]/60">~$0.02/call</span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#E5E4E2]/40">Image gen (gpt-5.1)</span>
                    <span className="text-[#E5E4E2]/60">~$0.08/image</span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#E5E4E2]/40">TTS (Edge)</span>
                    <span className="text-emerald-400">FREE</span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#E5E4E2]/40">FFmpeg assembly</span>
                    <span className="text-emerald-400">FREE</span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#E5E4E2]/40">AI Motion (Luma)</span>
                    <span className="text-[#E5E4E2]/60">~$0.24/clip</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="flex items-start gap-2 px-4 py-3 rounded-lg border border-yellow-500/20 bg-yellow-500/[0.03]">
          <AlertTriangle className="w-4 h-4 text-yellow-500 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-[#E5E4E2]/50">
            Subscription revenue is <strong>estimated</strong> based on current active subscribers × plan price.
            Actual Stripe revenue may differ due to coupons, failed payments, prorations, and churn mid-month.
            API costs are tracked estimates from usage logs. For exact figures, check your{' '}
            <a href="https://dashboard.stripe.com" target="_blank" rel="noopener" className="text-[#D4AF37] hover:underline">
              Stripe Dashboard
            </a>.
          </p>
        </div>
      </div>
    </div>
  );
}

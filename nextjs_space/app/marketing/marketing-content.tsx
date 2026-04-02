"use client";
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Header } from '../components/header';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';
import Link from 'next/link';
import {
  Download, Loader2, Target, Users, MessageSquare, Calendar, DollarSign,
  ArrowRight, TrendingUp, Mail, Video, BookOpen, ArrowLeft, FileText, CheckCircle,
  Swords, BarChart3, TrendingDown, Minus, ChevronUp, Zap
} from 'lucide-react';
import { motion } from 'framer-motion';

export function MarketingContent() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login');
  }, [status, router]);

  const handleDownloadPDF = async () => {
    setDownloading(true);
    try {
      const res = await fetch('/api/marketing/pdf');
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'Semonas-Dreams-Marketing-Campaign.pdf';
        a.click();
        window.URL.revokeObjectURL(url);
      } else {
        alert('Failed to generate PDF. Please try again.');
      }
    } catch (err) {
      console.error(err);
      alert('Error downloading PDF');
    }
    setDownloading(false);
  };

  if (status === 'loading') {
    return <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-gold-400" /></div>;
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground variant="dark" />
      <HummingbirdBackground variant="dark" />
      <div className="relative z-10">
        <Header />
        <main className="max-w-6xl mx-auto px-4 py-8">
          <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-platinum-500 hover:text-gold-400 mb-6 transition-all">
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>

          {/* Hero */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <div className="w-16 h-16 rounded-2xl bg-gold-500/20 flex items-center justify-center mx-auto mb-4">
              <TrendingUp className="w-8 h-8 text-gold-400" />
            </div>
            <h1 className="text-4xl font-bold text-white mb-3 font-formal">Marketing <span className="text-gold-400">Strategy</span></h1>
            <p className="text-platinum-400 max-w-2xl mx-auto">Your complete guide to launching and growing Semona&apos;s Dreams</p>
          </motion.div>

          {/* Download CTA */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-gradient-to-r from-gold-500/20 to-gold-600/10 border border-gold-500/30 rounded-2xl p-8 mb-12 text-center"
          >
            <FileText className="w-12 h-12 text-gold-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">Download Full Marketing Campaign PDF</h2>
            <p className="text-platinum-400 mb-6">6-page comprehensive marketing plan with budgets, timelines, and action items</p>
            <button
              onClick={handleDownloadPDF}
              disabled={downloading}
              className="inline-flex items-center gap-3 px-8 py-4 rounded-xl bg-gold-500 text-black font-semibold text-lg hover:bg-gold-400 disabled:opacity-70 transition-all shadow-lg shadow-gold-500/20"
            >
              {downloading ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> Generating PDF...</>
              ) : (
                <><Download className="w-5 h-5" /> Download PDF</>
              )}
            </button>
          </motion.div>

          {/* Quick Overview */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            {[
              { icon: Target, label: 'Target Audiences', value: '4 Primary Markets', color: 'from-rose-500 to-pink-400' },
              { icon: Users, label: 'Influencer Partners', value: '50+ Micro-influencers', color: 'from-blue-500 to-cyan-400' },
              { icon: Calendar, label: 'Launch Timeline', value: '90-Day Plan', color: 'from-amber-500 to-yellow-400' },
              { icon: DollarSign, label: 'Year 1 ARR Target', value: '$1.9M', color: 'from-emerald-500 to-teal-400' },
            ].map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.1 }}
                className="bg-[#111111] border border-white/5 rounded-xl p-6"
              >
                <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center mb-3`}>
                  <stat.icon className="w-5 h-5 text-white" />
                </div>
                <p className="text-2xl font-bold text-white">{stat.value}</p>
                <p className="text-sm text-platinum-500">{stat.label}</p>
              </motion.div>
            ))}
          </div>

          {/* Target Audiences */}
          <section className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
              <Target className="w-6 h-6 text-gold-400" /> Target Audiences
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              {[
                { title: 'Self-Published Authors', desc: '4M+ active authors wanting video content for book marketing', points: ['BookTok presence', 'AuthorTube community', 'High marketing investment'] },
                { title: 'Parents & Educators', desc: '85M+ US households seeking personalized kids content', points: ['AI book creation', 'Educational value', 'Word-of-mouth potential'] },
                { title: 'Content Creators', desc: '50M+ global creators needing unique storytelling content', points: ['YouTube/TikTok focus', 'Differentiation need', 'Social proof value'] },
                { title: 'Small Publishers', desc: '15K+ indie publishers seeking innovative marketing', points: ['Studio plan fit', 'B2B opportunities', 'Batch processing'] },
              ].map((audience, i) => (
                <motion.div
                  key={audience.title}
                  initial={{ opacity: 0, x: i % 2 === 0 ? -20 : 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + i * 0.1 }}
                  className="bg-[#111111] border border-white/5 rounded-xl p-6"
                >
                  <h3 className="text-lg font-semibold text-gold-400 mb-2">{audience.title}</h3>
                  <p className="text-platinum-400 text-sm mb-4">{audience.desc}</p>
                  <ul className="space-y-2">
                    {audience.points.map(point => (
                      <li key={point} className="flex items-center gap-2 text-sm text-platinum-300">
                        <CheckCircle className="w-4 h-4 text-green-400" /> {point}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              ))}
            </div>
          </section>

          {/* Channels */}
          <section className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
              <MessageSquare className="w-6 h-6 text-gold-400" /> Marketing Channels
            </h2>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                { icon: Video, title: 'Influencer Marketing', items: ['BookTok creators', 'Mommy bloggers', 'Self-publishing coaches', 'Education YouTubers'] },
                { icon: Users, title: 'Communities', items: ['Reddit r/selfpublish', 'Facebook author groups', 'Wattpad partnership', 'NaNoWriMo community'] },
                { icon: Mail, title: 'Content & Email', items: ['Weekly newsletter', 'SEO blog articles', 'Lead magnets', 'Case studies'] },
              ].map((channel, i) => (
                <motion.div
                  key={channel.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 + i * 0.1 }}
                  className="bg-[#111111] border border-white/5 rounded-xl p-6"
                >
                  <channel.icon className="w-8 h-8 text-gold-400 mb-4" />
                  <h3 className="text-lg font-semibold text-white mb-3">{channel.title}</h3>
                  <ul className="space-y-2">
                    {channel.items.map(item => (
                      <li key={item} className="flex items-center gap-2 text-sm text-platinum-400">
                        <ArrowRight className="w-3 h-3 text-gold-400" /> {item}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              ))}
            </div>
          </section>

          {/* Immediate Actions */}
          <section className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
              <BookOpen className="w-6 h-6 text-gold-400" /> Immediate Action Items
            </h2>
            <div className="bg-[#111111] border border-white/5 rounded-xl p-6">
              <div className="grid md:grid-cols-2 gap-6">
                {[
                  { num: '01', title: 'Create Demo Content', desc: 'Generate 3-5 stunning sample book-to-video transformations showcasing platform capabilities' },
                  { num: '02', title: 'Launch Waitlist', desc: 'Build anticipation with early access incentives and Founder pricing (40% off)' },
                  { num: '03', title: 'Start Influencer Outreach', desc: 'Contact 20+ BookTok/AuthorTube creators offering free Visionary access for reviews' },
                  { num: '04', title: 'Set Up Analytics', desc: 'Implement Google Analytics 4, conversion tracking, and UTM parameters' },
                ].map(action => (
                  <div key={action.num} className="flex gap-4">
                    <div className="w-10 h-10 rounded-lg bg-gold-500/20 flex items-center justify-center flex-shrink-0">
                      <span className="text-gold-400 font-bold text-sm">{action.num}</span>
                    </div>
                    <div>
                      <h4 className="font-semibold text-white mb-1">{action.title}</h4>
                      <p className="text-sm text-platinum-500">{action.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Competitive Analysis */}
          <section className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
              <Swords className="w-6 h-6 text-gold-400" /> Competitive Analysis
            </h2>
            <p className="text-platinum-400 mb-6">How Semona&apos;s Dreams stands apart in the AI-powered content creation landscape</p>

            {/* Competitor Comparison Table */}
            <div className="bg-[#111111] border border-white/5 rounded-xl overflow-hidden mb-6">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="text-left p-4 text-platinum-400 font-medium">Feature</th>
                      <th className="p-4 text-gold-400 font-semibold">Semona&apos;s Dreams</th>
                      <th className="p-4 text-platinum-400 font-medium">Focal</th>
                      <th className="p-4 text-platinum-400 font-medium">LTX Studio</th>
                      <th className="p-4 text-platinum-400 font-medium">Runway</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { feature: 'Book-to-Video Pipeline', us: true, c1: false, c2: false, c3: false },
                      { feature: 'AI Scene Analysis & Chapter Breakdown', us: true, c1: false, c2: 'partial', c3: false },
                      { feature: 'Character Face-Casting & Avatars', us: true, c1: false, c2: 'partial', c3: false },
                      { feature: 'Animated Studio (Multi-Style)', us: true, c1: 'partial', c2: false, c3: false },
                      { feature: 'What-If Branching Narratives', us: true, c1: false, c2: false, c3: false },
                      { feature: 'Book Clubs & Community Layer', us: true, c1: false, c2: false, c3: false },
                      { feature: 'Author Challenges & Economy', us: true, c1: false, c2: false, c3: false },
                      { feature: 'Dream Posters & Visual Art', us: true, c1: false, c2: false, c3: false },
                      { feature: 'Site Library (Free Classics)', us: true, c1: false, c2: false, c3: false },
                      { feature: 'Starting Price', us: '$0/mo', c1: '$20/mo', c2: '$15/mo', c3: '$15/mo' },
                    ].map((row) => (
                      <tr key={row.feature} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                        <td className="p-4 text-white font-medium">{row.feature}</td>
                        {[row.us, row.c1, row.c2, row.c3].map((val, i) => (
                          <td key={i} className="p-4 text-center">
                            {val === true ? (
                              <CheckCircle className={`w-5 h-5 mx-auto ${i === 0 ? 'text-gold-400' : 'text-green-400/60'}`} />
                            ) : val === false ? (
                              <Minus className="w-5 h-5 mx-auto text-white/20" />
                            ) : val === 'partial' ? (
                              <span className="text-xs text-amber-400/70 font-medium">Partial</span>
                            ) : (
                              <span className={`text-sm ${i === 0 ? 'text-gold-400 font-semibold' : 'text-platinum-400'}`}>{val}</span>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Competitive Advantages */}
            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  title: 'Only Book-to-Cinema Platform',
                  desc: 'No competitor combines book intelligence, face-casting, animated studios, and What-If branching into one end-to-end pipeline. Focal and LTX start from scripts — we start from the actual book.',
                  icon: Zap,
                  color: 'from-amber-500 to-orange-400',
                },
                {
                  title: 'Creator Economy Built In',
                  desc: 'Author Challenges, Dream Posters, Chapter Drops, referral rewards, and VIP tiers — a full author monetization ecosystem that Runway, Focal, and LTX simply don\'t offer.',
                  icon: Users,
                  color: 'from-blue-500 to-indigo-400',
                },
                {
                  title: 'Community Flywheel',
                  desc: 'Book clubs, friend connections, collaborative workspaces, and a curated Site Library create organic growth loops no video tool competitor can replicate.',
                  icon: TrendingUp,
                  color: 'from-emerald-500 to-teal-400',
                },
              ].map((advantage, i) => (
                <motion.div
                  key={advantage.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 + i * 0.1 }}
                  className="bg-[#111111] border border-white/5 rounded-xl p-6"
                >
                  <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${advantage.color} flex items-center justify-center mb-3`}>
                    <advantage.icon className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">{advantage.title}</h3>
                  <p className="text-sm text-platinum-400">{advantage.desc}</p>
                </motion.div>
              ))}
            </div>
          </section>

          {/* Revenue & Growth Projections */}
          <section className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
              <BarChart3 className="w-6 h-6 text-gold-400" /> Revenue &amp; Growth Projections
            </h2>
            <p className="text-platinum-400 mb-6">Conservative estimates based on market sizing and comparable SaaS growth trajectories</p>

            {/* Projection Timeline Cards */}
            <div className="grid md:grid-cols-4 gap-4 mb-8">
              {[
                { period: 'Q1 (Launch)', users: '500', mrr: '$2,500', milestone: 'Beta launch & seed users', color: 'border-blue-500/30' },
                { period: 'Q2', users: '2,500', mrr: '$15,000', milestone: 'Influencer partnerships live', color: 'border-cyan-500/30' },
                { period: 'Q3', users: '8,000', mrr: '$52,000', milestone: 'Viral loop activated', color: 'border-emerald-500/30' },
                { period: 'Q4 (Year 1)', users: '20,000', mrr: '$140,000', milestone: 'Studio tier & B2B launch', color: 'border-gold-500/30' },
              ].map((q, i) => (
                <motion.div
                  key={q.period}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 + i * 0.1 }}
                  className={`bg-[#111111] border ${q.color} rounded-xl p-5 relative`}
                >
                  {i < 3 && (
                    <div className="hidden md:block absolute -right-3 top-1/2 -translate-y-1/2 z-10">
                      <ArrowRight className="w-5 h-5 text-white/20" />
                    </div>
                  )}
                  <p className="text-xs text-platinum-500 uppercase tracking-wider mb-3">{q.period}</p>
                  <p className="text-2xl font-bold text-white mb-1">{q.mrr}</p>
                  <p className="text-xs text-platinum-500 mb-3">MRR</p>
                  <div className="flex items-center gap-1 text-sm text-platinum-400 mb-2">
                    <Users className="w-3.5 h-3.5" /> {q.users} users
                  </div>
                  <p className="text-xs text-gold-400/80">{q.milestone}</p>
                </motion.div>
              ))}
            </div>

            {/* Revenue Breakdown */}
            <div className="grid md:grid-cols-2 gap-6 mb-8">
              <div className="bg-[#111111] border border-white/5 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Revenue Mix (Year 1 Target)</h3>
                <div className="space-y-4">
                  {[
                    { tier: 'Dreamer (Free)', pct: 60, users: '12,000', revenue: '$0', barColor: 'bg-white/10' },
                    { tier: 'Storyteller ($12.99/mo)', pct: 22, users: '4,400', revenue: '$686K ARR', barColor: 'bg-blue-500/60' },
                    { tier: 'Visionary ($29.99/mo)', pct: 13, users: '2,600', revenue: '$936K ARR', barColor: 'bg-gold-500/60' },
                    { tier: 'Studio ($59.99/mo)', pct: 5, users: '1,000', revenue: '$720K ARR', barColor: 'bg-emerald-500/60' },
                  ].map((item) => (
                    <div key={item.tier}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-platinum-300">{item.tier}</span>
                        <span className="text-white font-medium">{item.revenue}</span>
                      </div>
                      <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                        <div className={`h-full ${item.barColor} rounded-full transition-all`} style={{ width: `${item.pct}%` }} />
                      </div>
                      <div className="flex justify-between text-xs text-platinum-500 mt-1">
                        <span>{item.pct}% of users</span>
                        <span>{item.users} users</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 pt-4 border-t border-white/10 flex justify-between">
                  <span className="text-platinum-300 font-medium">Total Projected ARR</span>
                  <span className="text-gold-400 font-bold text-lg">$1.9M</span>
                </div>
              </div>

              <div className="bg-[#111111] border border-white/5 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Key Growth Metrics</h3>
                <div className="space-y-5">
                  {[
                    { metric: 'Customer Acquisition Cost (CAC)', value: '$12', trend: 'down', note: 'Decreasing with organic growth' },
                    { metric: 'Lifetime Value (LTV)', value: '$180', trend: 'up', note: 'Rising with feature stickiness' },
                    { metric: 'LTV:CAC Ratio', value: '15:1', trend: 'up', note: 'Well above 3:1 benchmark' },
                    { metric: 'Monthly Churn Rate', value: '4.2%', trend: 'down', note: 'Below SaaS avg of 5-7%' },
                    { metric: 'Free-to-Paid Conversion', value: '8.5%', trend: 'up', note: 'Above freemium avg of 2-5%' },
                    { metric: 'Net Revenue Retention', value: '115%', trend: 'up', note: 'Strong expansion revenue' },
                  ].map((item) => (
                    <div key={item.metric} className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm text-platinum-300">{item.metric}</p>
                        <p className="text-xs text-platinum-500 mt-0.5">{item.note}</p>
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        <span className="text-white font-semibold">{item.value}</span>
                        {item.trend === 'up' ? (
                          <ChevronUp className="w-4 h-4 text-green-400" />
                        ) : (
                          <TrendingDown className="w-4 h-4 text-green-400" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 3-Year Outlook */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="bg-gradient-to-br from-[#111111] to-[#1a1a0f] border border-gold-500/20 rounded-xl p-6"
            >
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-gold-400" /> 3-Year Growth Outlook
              </h3>
              <div className="grid md:grid-cols-3 gap-6">
                {[
                  { year: 'Year 1', users: '20K', arr: '$1.9M', focus: 'Product-market fit, community building, influencer partnerships' },
                  { year: 'Year 2', users: '75K', arr: '$7.2M', focus: 'International expansion, API partnerships, publisher integrations' },
                  { year: 'Year 3', users: '200K', arr: '$22M', focus: 'Enterprise tier, white-label licensing, acquisition-ready metrics' },
                ].map((yr, i) => (
                  <div key={yr.year} className="relative">
                    {i > 0 && <div className="hidden md:block absolute -left-3 top-0 bottom-0 w-px bg-gold-500/20" />}
                    <p className="text-gold-400 font-semibold text-sm uppercase tracking-wider mb-2">{yr.year}</p>
                    <p className="text-3xl font-bold text-white mb-1">{yr.arr}</p>
                    <p className="text-sm text-platinum-400 mb-3">{yr.users} active users</p>
                    <p className="text-xs text-platinum-500">{yr.focus}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </section>

          {/* Final CTA */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.6 }}
            className="bg-gradient-to-r from-gold-500 to-gold-400 rounded-2xl p-8 text-center"
          >
            <h2 className="text-2xl font-bold text-black mb-2">Ready to Launch?</h2>
            <p className="text-black/70 mb-6">Download the full marketing plan and start executing today</p>
            <button
              onClick={handleDownloadPDF}
              disabled={downloading}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-black text-white font-semibold hover:bg-gray-900 disabled:opacity-70 transition-all"
            >
              {downloading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
              Download Full PDF
            </button>
          </motion.div>
        </main>
      </div>
    </div>
  );
}

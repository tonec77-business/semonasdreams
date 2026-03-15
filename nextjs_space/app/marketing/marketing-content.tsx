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
  ArrowRight, TrendingUp, Mail, Video, BookOpen, ArrowLeft, FileText, CheckCircle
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
              { icon: DollarSign, label: 'Suggested Budget', value: '$50,000', color: 'from-emerald-500 to-teal-400' },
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

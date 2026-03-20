'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Gift, Users, Copy, Check, Award, ArrowRight, RefreshCw, DollarSign, TrendingUp, Share2 } from 'lucide-react';
import { AuthorHeader } from '../../components/author-header';
import { CloudBackground } from '../../components/cloud-background';
import { HummingbirdBackground } from '../../components/hummingbird-bg';
import Link from 'next/link';

interface ReferralStats {
  referralCode: string;
  totalReferrals: number;
  paidReferrals: number;
  pendingReferrals: number;
  freeMonthsEarned: number;
  cashEarned: number;
  ambassadorBadge: string | null;
  nextTierProgress: { current: number; needed: number; tier: string } | null;
}

const AMBASSADOR_TIERS = [
  { name: 'Bronze', min: 3, color: '#CD7F32', icon: '🥉' },
  { name: 'Silver', min: 10, color: '#C0C0C0', icon: '🥈' },
  { name: 'Gold', min: 25, color: '#D4AF37', icon: '🥇' },
];

export function ReferralDashboard() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [stats, setStats] = useState<ReferralStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch('/api/referral');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (e) {
      console.error('Failed to fetch referral stats', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login');
    if (status === 'authenticated') fetchStats();
  }, [status, router, fetchStats]);

  const referralLink = stats?.referralCode
    ? `${typeof window !== 'undefined' ? window.location.origin : 'https://semonasdreams.com'}/signup?ref=${stats.referralCode}`
    : '';

  const copyLink = async () => {
    if (!referralLink) return;
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch { /* fallback */ }
  };

  const regenerateCode = async () => {
    setRegenerating(true);
    try {
      const res = await fetch('/api/referral', { method: 'PATCH' });
      if (res.ok) {
        const data = await res.json();
        setStats(prev => prev ? { ...prev, referralCode: data.referralCode } : prev);
      }
    } catch (e) {
      console.error('Failed to regenerate code', e);
    } finally {
      setRegenerating(false);
    }
  };

  const shareOnTwitter = () => {
    const text = `I\'m using Semona\'s Dreams to turn my books into AI movies — and you can too! Sign up with my link and we both get a free month 🎬✨`;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(referralLink)}`, '_blank');
  };

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const currentBadge = AMBASSADOR_TIERS.find(t => t.name.toLowerCase() === stats?.ambassadorBadge?.toLowerCase());
  const nextTier = stats?.nextTierProgress;
  const progress = nextTier ? Math.min(100, (nextTier.current / nextTier.needed) * 100) : 100;

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground />
      <HummingbirdBackground />
      <AuthorHeader />

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-12">
          <div className="inline-flex items-center gap-2 bg-[#D4AF37]/10 text-[#D4AF37] px-4 py-2 rounded-full text-sm mb-6 border border-[#D4AF37]/20">
            <Gift className="w-4 h-4" /> Author Referral Program
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-3" style={{ fontFamily: 'Playfair Display, serif' }}>
            Invite Authors, <span className="text-[#D4AF37]">Earn Rewards</span>
          </h1>
          <p className="text-gray-400 max-w-xl mx-auto">
            Share your unique referral link. When an author signs up and subscribes, you both get
            <span className="text-[#D4AF37] font-semibold"> 1 free month</span> — plus you earn
            <span className="text-[#D4AF37] font-semibold"> $10 cash</span> per paid referral.
          </p>
        </motion.div>

        {/* Referral Link Card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mb-8">
          <div className="bg-gradient-to-br from-gray-900/80 to-gray-950/80 border border-gray-800/50 rounded-2xl p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Share2 className="w-5 h-5 text-[#D4AF37]" /> Your Referral Link
            </h2>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1 bg-black/50 border border-gray-700 rounded-xl px-4 py-3 text-sm text-gray-300 font-mono truncate">
                {referralLink || 'Generating...'}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={copyLink}
                  className="inline-flex items-center gap-2 bg-[#D4AF37] text-black font-semibold px-5 py-3 rounded-xl hover:bg-[#F4E5A3] transition-colors"
                >
                  {copied ? <><Check className="w-4 h-4" /> Copied!</> : <><Copy className="w-4 h-4" /> Copy</>}
                </button>
                <button
                  onClick={shareOnTwitter}
                  className="inline-flex items-center gap-2 border border-gray-600 text-gray-300 hover:text-white hover:border-gray-400 px-4 py-3 rounded-xl transition-colors"
                  title="Share on X"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                </button>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-4">
              <button
                onClick={regenerateCode}
                disabled={regenerating}
                className="text-xs text-gray-500 hover:text-gray-300 transition-colors flex items-center gap-1 disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${regenerating ? 'animate-spin' : ''}`} /> Regenerate code
              </button>
            </div>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Referrals', value: stats?.totalReferrals ?? 0, icon: Users, color: 'text-blue-400' },
            { label: 'Paid Referrals', value: stats?.paidReferrals ?? 0, icon: TrendingUp, color: 'text-green-400' },
            { label: 'Free Months', value: stats?.freeMonthsEarned ?? 0, icon: Gift, color: 'text-purple-400' },
            { label: 'Cash Earned', value: `$${((stats?.cashEarned ?? 0) / 100).toFixed(0)}`, icon: DollarSign, color: 'text-[#D4AF37]' },
          ].map((stat, i) => (
            <div key={i} className="bg-gradient-to-br from-gray-900/80 to-gray-950/80 border border-gray-800/50 rounded-xl p-5">
              <stat.icon className={`w-5 h-5 ${stat.color} mb-2`} />
              <p className="text-2xl font-bold text-white">{stat.value}</p>
              <p className="text-xs text-gray-500 mt-1">{stat.label}</p>
            </div>
          ))}
        </motion.div>

        {/* Ambassador Progress */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <div className="bg-gradient-to-br from-gray-900/80 to-gray-950/80 border border-gray-800/50 rounded-2xl p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
              <Award className="w-5 h-5 text-[#D4AF37]" /> Ambassador Progress
            </h2>

            {currentBadge && (
              <div className="flex items-center gap-3 mb-6 bg-black/30 rounded-xl p-4 border border-gray-700/50">
                <span className="text-3xl">{currentBadge.icon}</span>
                <div>
                  <p className="text-white font-semibold">{currentBadge.name} Ambassador</p>
                  <p className="text-xs text-gray-400">You&apos;ve earned this badge with {stats?.totalReferrals ?? 0} referrals</p>
                </div>
              </div>
            )}

            {/* Tier Progress Bar */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-400">
                  {nextTier ? `${nextTier.current} of ${nextTier.needed} referrals to ${nextTier.tier}` : 'Maximum tier reached!'}
                </span>
                <span className="text-[#D4AF37] font-medium">{Math.round(progress)}%</span>
              </div>
              <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 1, delay: 0.5 }}
                  className="h-full bg-gradient-to-r from-[#D4AF37] to-[#F4E5A3] rounded-full"
                />
              </div>
            </div>

            {/* Tier List */}
            <div className="mt-8 grid grid-cols-3 gap-3">
              {AMBASSADOR_TIERS.map((tier) => {
                const isAchieved = (stats?.totalReferrals ?? 0) >= tier.min;
                return (
                  <div
                    key={tier.name}
                    className={`text-center p-4 rounded-xl border transition-colors ${
                      isAchieved ? 'border-[#D4AF37]/30 bg-[#D4AF37]/5' : 'border-gray-800 bg-gray-900/30 opacity-60'
                    }`}
                  >
                    <span className="text-2xl">{tier.icon}</span>
                    <p className={`font-semibold text-sm mt-2 ${isAchieved ? 'text-white' : 'text-gray-500'}`}>{tier.name}</p>
                    <p className="text-xs text-gray-500 mt-1">{tier.min}+ referrals</p>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* How It Works */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="mt-8">
          <div className="bg-gradient-to-br from-gray-900/50 to-gray-950/50 border border-gray-800/30 rounded-2xl p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-white mb-6">How It Works</h2>
            <div className="grid sm:grid-cols-3 gap-6">
              {[
                { step: '1', title: 'Share Your Link', desc: 'Send your unique referral link to fellow authors via email, social media, or any channel.' },
                { step: '2', title: 'They Sign Up', desc: 'When an author creates an account using your link, they\'re tracked as your referral.' },
                { step: '3', title: 'Both Get Rewarded', desc: 'Once they subscribe, you both earn 1 free month. You also earn $10 cash per paid referral.' },
              ].map((item) => (
                <div key={item.step} className="text-center">
                  <div className="w-10 h-10 rounded-full bg-[#D4AF37]/10 border border-[#D4AF37]/30 flex items-center justify-center mx-auto mb-3">
                    <span className="text-[#D4AF37] font-bold text-sm">{item.step}</span>
                  </div>
                  <h3 className="text-white font-semibold text-sm mb-2">{item.title}</h3>
                  <p className="text-gray-400 text-xs leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Back to dashboard */}
        <div className="mt-8 text-center">
          <Link href="/author" className="inline-flex items-center gap-2 text-gray-400 hover:text-white text-sm transition-colors">
            <ArrowRight className="w-4 h-4 rotate-180" /> Back to Author Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

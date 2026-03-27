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

  const shareText = `I'm using Semona's Dreams to turn my books into AI movies — and you can too! Sign up with my link and we both get a free month 🎬✨`;

  const shareOnTwitter = () => {
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(referralLink)}`, '_blank');
  };

  const shareOnFacebook = () => {
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(referralLink)}`, '_blank');
  };

  const shareOnLinkedIn = () => {
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(referralLink)}`, '_blank');
  };

  const shareOnWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(`${shareText}\n\n${referralLink}`)}`, '_blank');
  };

  const shareViaEmail = () => {
    const subject = encodeURIComponent("Check out Semona's Dreams — AI Book-to-Movie Platform");
    const body = encodeURIComponent(`${shareText}\n\nSign up here: ${referralLink}`);
    window.open(`mailto:?subject=${subject}&body=${body}`, '_blank');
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
              <button
                onClick={copyLink}
                className="inline-flex items-center gap-2 bg-[#D4AF37] text-black font-semibold px-5 py-3 rounded-xl hover:bg-[#F4E5A3] transition-colors flex-shrink-0"
              >
                {copied ? <><Check className="w-4 h-4" /> Copied!</> : <><Copy className="w-4 h-4" /> Copy</>}
              </button>
            </div>

            {/* Social Share Buttons */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-xs text-gray-500 mr-1">Share via:</span>
              <button onClick={shareOnTwitter} className="inline-flex items-center gap-1.5 border border-gray-700 text-gray-300 hover:text-white hover:border-gray-500 px-3 py-2 rounded-lg transition-colors text-xs" title="Share on X">
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                X / Twitter
              </button>
              <button onClick={shareOnFacebook} className="inline-flex items-center gap-1.5 border border-gray-700 text-gray-300 hover:text-white hover:border-gray-500 px-3 py-2 rounded-lg transition-colors text-xs" title="Share on Facebook">
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                Facebook
              </button>
              <button onClick={shareOnLinkedIn} className="inline-flex items-center gap-1.5 border border-gray-700 text-gray-300 hover:text-white hover:border-gray-500 px-3 py-2 rounded-lg transition-colors text-xs" title="Share on LinkedIn">
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
                LinkedIn
              </button>
              <button onClick={shareOnWhatsApp} className="inline-flex items-center gap-1.5 border border-gray-700 text-gray-300 hover:text-white hover:border-gray-500 px-3 py-2 rounded-lg transition-colors text-xs" title="Share on WhatsApp">
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                WhatsApp
              </button>
              <button onClick={shareViaEmail} className="inline-flex items-center gap-1.5 border border-gray-700 text-gray-300 hover:text-white hover:border-gray-500 px-3 py-2 rounded-lg transition-colors text-xs" title="Share via Email">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                Email
              </button>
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

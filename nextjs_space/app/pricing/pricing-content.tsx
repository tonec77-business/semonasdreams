"use client";
import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Check, Sparkles, Crown, Zap, Star, Loader2, ArrowRight, CalendarCheck, Gift } from 'lucide-react';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';

type BillingInterval = 'monthly' | 'annual';

const tierData = [
  {
    id: 'storyteller',
    name: 'Storyteller',
    monthlyPrice: '$12.99',
    annualMonthlyPrice: '$9.99',
    annualTotalPrice: '$119.88',
    annualSavings: '$36',
    description: 'For passionate readers & creators',
    icon: Sparkles,
    features: [
      '5 projects per month',
      '1080p HD output',
      'Cinematic Ken Burns motion',
      'No watermark',
      'All voice styles',
      'Up to 15 scenes per project',
      'Download & share videos',
    ],
    popular: true,
    gradient: 'from-[#D4AF37]/20 to-[#D4AF37]/5',
    borderColor: 'border-[#D4AF37]/40',
    accentColor: 'text-[#D4AF37]',
    iconBg: 'bg-[#D4AF37]/20',
  },
  {
    id: 'visionary',
    name: 'Visionary',
    monthlyPrice: '$29.99',
    annualMonthlyPrice: '$23.99',
    annualTotalPrice: '$287.88',
    annualSavings: '$72',
    description: 'For serious creators & educators',
    icon: Crown,
    features: [
      '20 projects per month',
      '10 AI Motion videos per month',
      '1080p HD output',
      'All Storyteller features',
      'Up to 20 scenes per project',
      'Custom voice tones',
      'Commercial usage rights',
    ],
    popular: false,
    gradient: 'from-purple-500/15 to-purple-500/5',
    borderColor: 'border-purple-400/30',
    accentColor: 'text-purple-400',
    iconBg: 'bg-purple-500/20',
  },
  {
    id: 'studio',
    name: 'Studio',
    monthlyPrice: '$59.99',
    annualMonthlyPrice: '$47.99',
    annualTotalPrice: '$575.88',
    annualSavings: '$144',
    description: 'For professionals & publishers',
    icon: Zap,
    features: [
      'Unlimited projects',
      'Unlimited AI Motion videos',
      '4K output (when available)',
      'All Visionary features',
      'Full Movie Mode — up to 12 chapters',
      'API access & bulk processing',
      'White-label exports',
      'Dedicated support',
    ],
    popular: false,
    gradient: 'from-emerald-500/15 to-emerald-500/5',
    borderColor: 'border-emerald-400/30',
    accentColor: 'text-emerald-400',
    iconBg: 'bg-emerald-500/20',
  },
];

const creditPacks = [
  { id: 'pack_5', credits: 5, price: '$7.99', perCredit: '$1.60' },
  { id: 'pack_15', credits: 15, price: '$19.99', perCredit: '$1.33', popular: true },
  { id: 'pack_50', credits: 50, price: '$49.99', perCredit: '$1.00' },
];

export function PricingContent() {
  const { data: session } = useSession() || {};
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [loadingCredits, setLoadingCredits] = useState<string | null>(null);
  const [userPlan, setUserPlan] = useState<string | null>(null);
  const [userBillingInterval, setUserBillingInterval] = useState<string | null>(null);

  // Fetch current user subscription info
  useEffect(() => {
    if (session?.user) {
      fetch('/api/user/subscription')
        .then(res => res.json())
        .then(data => {
          if (data.plan) setUserPlan(data.plan);
          if (data.billingInterval) setUserBillingInterval(data.billingInterval);
        })
        .catch(() => {});
    }
  }, [session]);

  const isMonthlySubscriber = userPlan && userPlan !== 'dreamer' && userBillingInterval === 'monthly';

  const handleSubscribe = async (planId: string, billingInterval: BillingInterval) => {
    if (planId === 'dreamer') {
      window.location.href = '/signup';
      return;
    }

    if (!session) {
      window.location.href = '/signup';
      return;
    }

    const loadKey = `${planId}_${billingInterval}`;
    setLoadingPlan(loadKey);
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId, billingInterval }),
      });

      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        console.error('No checkout URL returned');
        alert('Failed to start checkout. Please try again.');
      }
    } catch (error) {
      console.error('Checkout error:', error);
      alert('Failed to start checkout. Please try again.');
    } finally {
      setLoadingPlan(null);
    }
  };

  const handleManageSubscription = async () => {
    try {
      const res = await fetch('/api/stripe/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (error) {
      console.error('Portal error:', error);
    }
  };

  const [loadingAddon, setLoadingAddon] = useState<string | null>(null);

  const handleBuyAddon = async (addonId: string) => {
    if (!session) {
      window.location.href = '/signup';
      return;
    }

    setLoadingAddon(addonId);
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addonId }),
      });

      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        console.error('No checkout URL returned');
        alert(data.error || 'Failed to start checkout. Please try again.');
      }
    } catch (error) {
      console.error('Addon checkout error:', error);
      alert('Failed to start checkout. Please try again.');
    } finally {
      setLoadingAddon(null);
    }
  };

  const handleBuyCredits = async (packId: string) => {
    if (!session) {
      window.location.href = '/signup';
      return;
    }

    setLoadingCredits(packId);
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creditPack: packId }),
      });

      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        console.error('No checkout URL returned');
        alert('Failed to start checkout. Please try again.');
      }
    } catch (error) {
      console.error('Checkout error:', error);
      alert('Failed to start checkout. Please try again.');
    } finally {
      setLoadingCredits(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground />
      <HummingbirdBackground variant="dark" />
      <div className="relative z-10">
        {/* Header */}
        <header className="sticky top-0 z-50 bg-[#0a0a0a]/90 backdrop-blur-xl border-b border-white/5">
          <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 relative flex-shrink-0">
                <Image src="/hummingbird-logo.png" alt="Semona's Dreams hummingbird logo" fill className="object-contain drop-shadow-[0_0_6px_rgba(212,175,55,0.4)]" sizes="36px" />
              </div>
              <span className="text-xl font-semibold text-white tracking-wide font-formal">Semona&apos;s Dreams</span>
            </Link>
            <div className="flex items-center gap-4">
              <Link href="/for-authors" className="text-sm font-formal font-medium text-[#D4AF37] hover:text-[#E8CC5A] transition-colors">For Authors</Link>
              {session ? (
                <Link href="/dashboard" className="px-5 py-2 rounded-lg text-sm font-formal font-medium border border-white/20 text-white hover:bg-white hover:text-black transition-all">Dashboard</Link>
              ) : (
                <Link href="/signup" className="px-5 py-2 rounded-lg text-sm font-formal font-medium border border-white/20 text-white hover:bg-white hover:text-black transition-all">Get Started</Link>
              )}
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="pt-20 pb-8 px-4">
          <div className="max-w-4xl mx-auto text-center">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              <span className="inline-block px-4 py-1.5 rounded-full text-xs font-medium bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/20 mb-6">
                Simple, Transparent Pricing
              </span>
              <h1 className="text-4xl md:text-5xl font-formal font-bold text-white mb-4">
                Bring Your Stories to <span className="gradient-text">Life</span>
              </h1>
              <p className="text-lg text-[#E5E4E2]/70 max-w-2xl mx-auto">
                Choose the plan that fits your creative journey. Start free, upgrade when you&apos;re ready.
              </p>
            </motion.div>
          </div>
        </section>

        {/* Switch-to-Annual Banner for existing monthly subscribers */}
        {isMonthlySubscriber && (
          <section className="pb-6 px-4">
            <div className="max-w-4xl mx-auto">
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="relative rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-r from-[#D4AF37]/10 via-[#D4AF37]/5 to-purple-500/10 p-5 backdrop-blur-sm overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-40 h-40 bg-[#D4AF37]/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
                <div className="relative flex flex-col md:flex-row items-start md:items-center gap-4">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-12 h-12 rounded-xl bg-[#D4AF37]/20 flex items-center justify-center flex-shrink-0">
                      <Gift className="w-6 h-6 text-[#D4AF37]" />
                    </div>
                    <div>
                      <h3 className="text-white font-formal font-semibold text-lg">Switch to Annual &amp; Save 20%</h3>
                      <p className="text-[#E5E4E2]/60 text-sm mt-0.5">
                        You&apos;re currently on a monthly plan. Switch to annual billing and save up to <span className="text-[#D4AF37] font-semibold">$144/year</span> on your subscription.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={handleManageSubscription}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D4AF37] text-black text-sm font-formal font-semibold hover:bg-[#E8CC5A] transition-all whitespace-nowrap"
                  >
                    <CalendarCheck className="w-4 h-4" />
                    Manage Billing
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            </div>
          </section>
        )}

        {/* Free Tier */}
        <section className="pb-6 px-4">
          <div className="max-w-6xl mx-auto flex justify-center">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="w-full max-w-sm rounded-2xl bg-gradient-to-b from-white/10 to-white/5 border border-white/10 p-6 flex flex-col backdrop-blur-sm"
            >
              <div className="flex items-center gap-2 mb-4">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-white/5">
                  <Star className="w-5 h-5 text-[#E5E4E2]" />
                </div>
                <h3 className="text-lg font-formal font-semibold text-white">Dreamer</h3>
              </div>
              <div className="mb-2">
                <span className="text-3xl font-bold text-white">Free</span>
              </div>
              <p className="text-sm text-[#E5E4E2]/50 mb-6">Perfect for exploring the magic</p>
              <ul className="space-y-3 mb-8 flex-1">
                {['1 project per month', '720p video output', 'Watermarked videos', '3 voice styles', 'Up to 10 scenes per project', 'Community support'].map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-[#E5E4E2]/80">
                    <Check className="w-4 h-4 mt-0.5 flex-shrink-0 text-[#E5E4E2]/40" />
                    {f}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => handleSubscribe('dreamer', 'monthly')}
                className="w-full py-3 rounded-xl text-center text-sm font-formal font-semibold transition-all border border-white/20 text-white hover:bg-white/10"
              >
                Start Dreaming
              </button>
            </motion.div>
          </div>
        </section>

        {/* Paid Tiers — Side by Side Monthly / Annual */}
        <section className="pb-16 px-4">
          <div className="max-w-6xl mx-auto">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }} className="text-center mb-8">
              <h2 className="text-2xl font-formal font-bold text-white mb-2">Choose Your Plan</h2>
              <p className="text-sm text-[#E5E4E2]/60">Save 20% with annual billing — all plans include the same great features</p>
            </motion.div>

            <div className="space-y-8">
              {tierData.map((tier, i) => {
                const Icon = tier.icon;
                const isLoadingMonthly = loadingPlan === `${tier.id}_monthly`;
                const isLoadingAnnual = loadingPlan === `${tier.id}_annual`;

                return (
                  <motion.div
                    key={tier.id}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 * (i + 1) }}
                    className={`relative rounded-2xl bg-gradient-to-b ${tier.gradient} border ${tier.borderColor} p-6 backdrop-blur-sm ${tier.popular ? 'ring-1 ring-[#D4AF37]/50' : ''}`}
                  >
                    {tier.popular && (
                      <div className="absolute -top-3 left-6 px-4 py-1 rounded-full bg-[#D4AF37] text-black text-xs font-bold">
                        Most Popular
                      </div>
                    )}

                    <div className="flex flex-col lg:flex-row gap-6">
                      {/* Plan Info — Left Column */}
                      <div className="lg:w-1/3 flex flex-col">
                        <div className="flex items-center gap-2 mb-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tier.iconBg}`}>
                            <Icon className={`w-5 h-5 ${tier.accentColor}`} />
                          </div>
                          <h3 className="text-xl font-formal font-semibold text-white">{tier.name}</h3>
                        </div>
                        <p className="text-sm text-[#E5E4E2]/50 mb-4">{tier.description}</p>
                        <ul className="space-y-2.5 flex-1">
                          {tier.features.map((f) => (
                            <li key={f} className="flex items-start gap-2 text-sm text-[#E5E4E2]/80">
                              <Check className={`w-4 h-4 mt-0.5 flex-shrink-0 ${tier.popular ? 'text-[#D4AF37]' : tier.accentColor}`} />
                              {f}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Pricing Columns — Right Side */}
                      <div className="lg:w-2/3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Monthly Column */}
                        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5 flex flex-col">
                          <div className="text-xs font-semibold uppercase tracking-wider text-[#E5E4E2]/40 mb-3">Monthly</div>
                          <div className="mb-1">
                            <span className="text-3xl font-bold text-white">{tier.monthlyPrice}</span>
                            <span className="text-sm text-[#E5E4E2]/60">/mo</span>
                          </div>
                          <p className="text-xs text-[#E5E4E2]/40 mb-5">Billed monthly, cancel anytime</p>
                          <div className="mt-auto">
                            <button
                              onClick={() => handleSubscribe(tier.id, 'monthly')}
                              disabled={isLoadingMonthly}
                              className="w-full py-3 rounded-xl text-center text-sm font-formal font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-70 border border-white/20 text-white hover:bg-white/10"
                            >
                              {isLoadingMonthly ? (
                                <><Loader2 className="w-4 h-4 animate-spin" /> Processing...</>
                              ) : (
                                <>Get {tier.name}</>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Annual Column */}
                        <div className="relative rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/[0.04] p-5 flex flex-col">
                          <div className="absolute -top-2.5 right-4 px-3 py-0.5 rounded-full bg-emerald-500/90 text-white text-[10px] font-bold uppercase tracking-wide">
                            Save {tier.annualSavings}/yr
                          </div>
                          <div className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]/70 mb-3">Annual</div>
                          <div className="mb-1">
                            <span className="text-3xl font-bold text-white">{tier.annualMonthlyPrice}</span>
                            <span className="text-sm text-[#E5E4E2]/60">/mo</span>
                          </div>
                          <p className="text-xs text-[#E5E4E2]/40 mb-1">
                            Billed as <span className="text-[#D4AF37]">{tier.annualTotalPrice}/year</span>
                          </p>
                          <p className="text-xs text-emerald-400/80 mb-4 flex items-center gap-1">
                            <CalendarCheck className="w-3 h-3" /> 20% off — best value
                          </p>
                          <div className="mt-auto">
                            <button
                              onClick={() => handleSubscribe(tier.id, 'annual')}
                              disabled={isLoadingAnnual}
                              className={`w-full py-3 rounded-xl text-center text-sm font-formal font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-70 ${
                                tier.popular
                                  ? 'bg-[#D4AF37] text-black hover:bg-[#E8CC5A]'
                                  : 'bg-[#D4AF37]/20 text-[#D4AF37] hover:bg-[#D4AF37]/30 border border-[#D4AF37]/40'
                              }`}
                            >
                              {isLoadingAnnual ? (
                                <><Loader2 className="w-4 h-4 animate-spin" /> Processing...</>
                              ) : (
                                <>Get {tier.name} Annual</>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Credit Packs */}
        <section className="pb-16 px-4">
          <div className="max-w-3xl mx-auto">
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-10">
              <h2 className="text-2xl font-formal font-bold text-white mb-2">Or Buy Credit Packs</h2>
              <p className="text-sm text-[#E5E4E2]/60">No subscription needed — pay for what you use</p>
            </motion.div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {creditPacks.map((pack, i) => {
                const isLoading = loadingCredits === pack.id;
                return (
                  <motion.div
                    key={pack.credits}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                    className={`rounded-xl border p-6 text-center backdrop-blur-sm ${pack.popular
                      ? 'border-[#D4AF37]/40 bg-[#D4AF37]/5'
                      : 'border-white/10 bg-white/[0.02]'
                    }`}
                  >
                    <div className="text-3xl font-bold text-white mb-1">{pack.credits}</div>
                    <div className="text-xs text-[#E5E4E2]/50 mb-3">credits</div>
                    <div className="text-xl font-bold text-[#D4AF37] mb-1">{pack.price}</div>
                    <div className="text-xs text-[#E5E4E2]/40 mb-4">{pack.perCredit} per credit</div>
                    <button
                      onClick={() => handleBuyCredits(pack.id)}
                      disabled={isLoading}
                      className={`w-full py-2.5 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-70 ${pack.popular
                        ? 'bg-[#D4AF37] text-black hover:bg-[#E8CC5A]'
                        : 'border border-white/20 text-white hover:bg-white/10'
                      }`}
                    >
                      {isLoading ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /> Processing...</>
                      ) : (
                        'Buy Credits'
                      )}
                    </button>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Premium Add-Ons */}
        <section className="pb-16 px-4">
          <div className="max-w-3xl mx-auto">
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-10">
              <h2 className="text-2xl font-formal font-bold text-white mb-2">Premium Add-Ons</h2>
              <p className="text-sm text-[#E5E4E2]/60">Enhance any project with extras</p>
            </motion.div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                { id: 'premium_voice_pack', title: 'Premium Voice Packs', desc: 'Celebrity-style or custom-trained narration voices', price: '$2.99', priceNote: 'per project', icon: '🎙️' },
                { id: 'commercial_license', title: 'Commercial License', desc: 'Full commercial usage rights for generated videos', price: '$4.99', priceNote: 'per video', icon: '📄' },
                { id: 'ai_book_trailer', title: 'AI Book Trailer', desc: 'Professional cinematic video trailer for your book', price: '$14.99', priceNote: 'per book', icon: '🎬' },
              ].map((addon, i) => {
                const isLoading = loadingAddon === addon.id;
                return (
                  <motion.div
                    key={addon.title}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                    className="rounded-xl border border-white/10 bg-white/[0.02] backdrop-blur-sm p-6 flex flex-col"
                  >
                    <div className="text-2xl mb-3">{addon.icon}</div>
                    <h3 className="text-lg font-formal font-semibold text-white mb-2">{addon.title}</h3>
                    <p className="text-sm text-[#E5E4E2]/60 mb-4 flex-1">{addon.desc}</p>
                    <div className="text-[#D4AF37] font-bold mb-4">{addon.price} <span className="text-xs font-normal text-[#E5E4E2]/40">{addon.priceNote}</span></div>
                    <button
                      onClick={() => handleBuyAddon(addon.id)}
                      disabled={isLoading}
                      className="w-full py-2.5 rounded-lg bg-white/5 border border-[#D4AF37]/30 text-[#D4AF37] text-sm font-semibold hover:bg-[#D4AF37]/10 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                      {isLoading ? 'Processing...' : 'Purchase'}
                    </button>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-white/5 py-10 px-4">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 relative">
                <Image src="/hummingbird-logo.png" alt="Semona's Dreams pricing footer logo" fill className="object-contain" sizes="32px" />
              </div>
              <span className="text-sm text-[#E5E4E2]/50 font-formal">Semona&apos;s Dreams</span>
            </div>
            <div className="flex items-center gap-4">
              <p className="text-xs text-[#E5E4E2]/30">© 2026 Semona&apos;s Dreams. All rights reserved. Patent Pending.</p>
              <a href="https://www.instagram.com/semonasdreams/" target="_blank" rel="noopener noreferrer" className="text-[#E5E4E2]/30 hover:text-[#E1306C] transition-colors" aria-label="Follow us on Instagram">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
              </a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}